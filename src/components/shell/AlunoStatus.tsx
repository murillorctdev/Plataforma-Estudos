'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthContext';
import { useUI } from '@/contexts/UIContext';
import NotificationsDropdown from '@/components/Topbar/NotificationsDropdown';
import '@/components/Topbar/topbar.css';
import { StreakPill, XPPill } from '@/components/ui/Bits';
import { Button } from '@/components/ui/Button';

type TopbarData = {
  streak: number;
  /** Calculado no servidor (src/lib/xp.ts); ausente se o cálculo falhar. */
  xp?: number;
  unreadCount: number;
  notifications: [];
};

/**
 * Lado direito do topo: ofensiva, XP e avisos. Uma única chamada a
 * /api/user/topbar-data (o id do aluno vem do token, no servidor).
 */
export function AlunoStatus() {
  const { isLoggedIn, isInitialized, token } = useAuth();
  const { openAuth } = useUI();
  const [dados, setDados] = useState<TopbarData | null>(null);

  const carregar = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/user/topbar-data', { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const json = await res.json();
      if (!json.error) setDados(json);
    } catch {
      /* topo sem números; a página continua funcionando */
    }
  }, [token]);

  useEffect(() => {
    if (!isLoggedIn) {
      setDados(null);
      return;
    }
    carregar();
    window.addEventListener('activityCompleted', carregar);
    return () => window.removeEventListener('activityCompleted', carregar);
  }, [isLoggedIn, carregar]);

  if (!isInitialized) return null;

  if (!isLoggedIn) {
    return (
      <div className="aluno-status">
        <Button size="sm" variant="secondary" className="aluno-status-entrar" onClick={() => openAuth('login')}>
          Entrar
        </Button>
      </div>
    );
  }

  return (
    <div className="aluno-status">
      <StreakPill days={dados?.streak ?? 0} className="aluno-status-streak" />
      {typeof dados?.xp === 'number' && <XPPill xp={dados.xp} className="aluno-status-xp" />}
      <div className="aluno-status-avisos">
        <NotificationsDropdown initialCount={dados?.unreadCount ?? 0} initialNotifications={dados?.notifications ?? []} />
      </div>
    </div>
  );
}
