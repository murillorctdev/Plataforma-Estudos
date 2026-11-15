'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  IconBell,
  IconCheck,
  IconExternalLink,
  IconTrash,
  IconX,
  IconAlertTriangle,
  IconAlertCircle,
} from '@tabler/icons-react';
import { useAuth } from '../AuthContext';
import { useRouter } from 'next/navigation';

interface NotificationItem {
  _id: string;
  titulo: string;
  mensagem: string;
  tipo?: string;
  link?: string;
  lida: boolean;
  createdAt: string;
}

interface NotificationsDropdownProps {
  initialCount: number;
  initialNotifications: NotificationItem[];
}

export default function NotificationsDropdown({
  initialCount,
  initialNotifications,
}: NotificationsDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [count, setCount] = useState(initialCount);
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { token, isLoggedIn } = useAuth();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), 3500);
  };

  // Atualiza estado quando props mudam
  useEffect(() => {
    setCount(initialCount);
    setNotifications(initialNotifications);
  }, [initialCount, initialNotifications]);

  // Função para recarregar dados do topbar
  const refreshNotifications = useCallback(async () => {
    if (!isLoggedIn || !token) return;
    try {
      const res = await fetch('/api/user/topbar-data', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!data.error) {
        setCount(data.unreadCount ?? 0);
        setNotifications(data.notifications ?? []);
      }
    } catch (err) {
      console.error('Erro ao atualizar notificações:', err);
    }
  }, [isLoggedIn, token]);

  // Atualização em window.focus
  useEffect(() => {
    const handleFocus = () => {
      refreshNotifications();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refreshNotifications]);

  // Fecha dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowClearConfirm(false);
        setErrorMessage(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Alterna abertura
  const handleToggle = () => {
    setIsOpen(prev => !prev);
    setShowClearConfirm(false);
    setErrorMessage(null);
    if (!isOpen) {
      refreshNotifications();
    }
  };

  // Marcar uma individual como lida ao clicar no item
  const handleItemClick = async (notif: NotificationItem) => {
    if (!notif.lida && token) {
      const prevNotifs = notifications;
      const prevCount = count;

      setNotifications(prev =>
        prev.map(n => (n._id === notif._id ? { ...n, lida: true } : n))
      );
      setCount(prev => Math.max(0, prev - 1));

      try {
        const res = await fetch('/api/notifications/read', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ notificationId: notif._id }),
        });
        if (!res.ok) throw new Error('Falha ao marcar como lida');
      } catch (err) {
        console.error('Erro ao marcar notificação como lida:', err);
        setNotifications(prevNotifs);
        setCount(prevCount);
      }
    }

    if (notif.link) {
      setIsOpen(false);
      if (notif.link.startsWith('http://') || notif.link.startsWith('https://')) {
        window.open(notif.link, '_blank', 'noopener,noreferrer');
      } else {
        router.push(notif.link);
      }
    }
  };

  // Dispensar notificação individual com rollback em caso de erro
  const handleDismissSingle = async (e: React.MouseEvent, notif: NotificationItem) => {
    e.stopPropagation();
    const isUnread = !notif.lida;

    // Salva snapshot para rollback
    const prevNotifs = notifications;
    const prevCount = count;

    // Atualização otimista imediata
    setNotifications(prev => prev.filter(n => n._id !== notif._id));
    if (isUnread) {
      setCount(prev => Math.max(0, prev - 1));
    }

    if (!token) return;
    try {
      const res = await fetch('/api/notifications/dismiss', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ notificationId: notif._id }),
      });

      if (!res.ok) {
        throw new Error('Falha na resposta do servidor');
      }
    } catch (err) {
      console.error('Erro ao dispensar notificação:', err);
      // Rollback imediato
      setNotifications(prevNotifs);
      setCount(prevCount);
      showError('Não foi possível remover a notificação. Tente novamente.');
    }
  };

  // Marcar todas como lidas
  const handleMarkAllAsRead = async () => {
    if (!token || count === 0 || isMarkingAll) return;
    const prevNotifs = notifications;
    const prevCount = count;

    setIsMarkingAll(true);
    setNotifications(prev => prev.map(n => ({ ...n, lida: true })));
    setCount(0);

    try {
      const res = await fetch('/api/notifications/read', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error('Falha ao marcar todas como lidas');
    } catch (err) {
      console.error('Erro ao marcar todas como lidas:', err);
      setNotifications(prevNotifs);
      setCount(prevCount);
      showError('Não foi possível marcar como lidas. Tente novamente.');
    } finally {
      setIsMarkingAll(false);
    }
  };

  // Confirmar e limpar todas as notificações com rollback
  const handleClearAllConfirm = async () => {
    if (!token || isClearingAll) return;

    // Salva snapshot para rollback
    const prevNotifs = notifications;
    const prevCount = count;

    setIsClearingAll(true);
    setNotifications([]);
    setCount(0);
    setShowClearConfirm(false);

    try {
      const res = await fetch('/api/notifications/dismiss', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });

      if (!res.ok) {
        throw new Error('Falha na resposta do servidor');
      }
    } catch (err) {
      console.error('Erro ao limpar todas as notificações:', err);
      // Rollback imediato
      setNotifications(prevNotifs);
      setCount(prevCount);
      showError('Não foi possível limpar as notificações. Tente novamente.');
    } finally {
      setIsClearingAll(false);
    }
  };

  const formatRelativeTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'Agora';
      if (diffMins < 60) return `${diffMins}m atrás`;
      if (diffHours < 24) return `${diffHours}h atrás`;
      if (diffDays === 1) return 'Ontem';
      if (diffDays < 7) return `${diffDays}d atrás`;
      return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className="notifications-wrapper" ref={wrapperRef}>
      <button
        className={`notifications-btn ${count > 0 ? 'has-unread' : ''}`}
        onClick={handleToggle}
        title={count > 0 ? `${count} notificaç${count > 1 ? 'ões' : 'ão'} não lida${count > 1 ? 's' : ''}` : 'Notificações'}
        aria-label="Notificações"
      >
        <IconBell size={20} />
        {count > 0 && (
          <span className="notifications-badge" aria-hidden="true">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notifications-dropdown glass-panel">
          <div className="notifications-header">
            <div className="notifications-header-title">
              <h3>Notificações</h3>
              {count > 0 && (
                <span className="notifications-header-badge">{count} nova{count > 1 ? 's' : ''}</span>
              )}
            </div>
            <div className="notifications-header-actions">
              {count > 0 && (
                <button
                  type="button"
                  className="notifications-header-btn notifications-mark-all-btn"
                  onClick={handleMarkAllAsRead}
                  disabled={isMarkingAll || isClearingAll}
                  title="Marcar todas como lidas"
                >
                  <IconCheck size={13} />
                  <span>{isMarkingAll ? '...' : 'Lidas'}</span>
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  className="notifications-header-btn notifications-clear-all-btn"
                  onClick={() => setShowClearConfirm(true)}
                  disabled={isMarkingAll || isClearingAll}
                  title="Limpar todas as notificações"
                >
                  <IconTrash size={13} />
                  <span>Limpar</span>
                </button>
              )}
            </div>
          </div>

          {errorMessage && (
            <div className="notifications-error-banner">
              <IconAlertCircle size={14} className="notifications-error-icon" />
              <span>{errorMessage}</span>
            </div>
          )}

          {showClearConfirm && (
            <div className="notifications-confirm-box">
              <div className="notifications-confirm-text">
                <IconAlertTriangle size={15} className="notifications-confirm-icon" />
                <span>Isso vai remover todas as notificações da sua lista. Deseja continuar?</span>
              </div>
              <div className="notifications-confirm-buttons">
                <button
                  type="button"
                  className="notifications-confirm-btn cancel"
                  onClick={() => setShowClearConfirm(false)}
                  disabled={isClearingAll}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="notifications-confirm-btn confirm"
                  onClick={handleClearAllConfirm}
                  disabled={isClearingAll}
                >
                  {isClearingAll ? 'Limpando...' : 'Limpar todas'}
                </button>
              </div>
            </div>
          )}

          <div className="notifications-list">
            {notifications.length === 0 ? (
              <div className="notifications-empty">
                <IconBell size={32} stroke={1.3} className="notifications-empty-icon" />
                <p>Nenhuma notificação por enquanto.</p>
              </div>
            ) : (
              notifications.map((notif, idx) => {
                const isUnread = !notif.lida;
                return (
                  <div
                    key={notif._id || idx}
                    className={`notification-item ${isUnread ? 'unread' : 'read'} ${notif.link ? 'clickable' : ''}`}
                    onClick={() => handleItemClick(notif)}
                    role={notif.link ? 'button' : undefined}
                    tabIndex={notif.link ? 0 : undefined}
                  >
                    <div className="notification-item-header">
                      <div className="notification-title-row">
                        {isUnread && <span className="notification-unread-dot" />}
                        <h4 className="notification-title">{notif.titulo}</h4>
                      </div>
                      <div className="notification-meta-row">
                        <span className="notification-time">
                          {notif.createdAt ? formatRelativeTime(notif.createdAt) : ''}
                        </span>
                        <button
                          type="button"
                          className="notification-dismiss-btn"
                          onClick={(e) => handleDismissSingle(e, notif)}
                          title="Dispensar notificação"
                          aria-label="Dispensar notificação"
                        >
                          <IconX size={13} />
                        </button>
                      </div>
                    </div>
                    <p className="notification-message">{notif.mensagem}</p>
                    {notif.link && (
                      <div className="notification-action-hint">
                        <span>Acessar</span>
                        <IconExternalLink size={12} />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}


