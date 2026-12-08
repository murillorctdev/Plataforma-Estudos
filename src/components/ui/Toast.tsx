'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { IconX } from '@tabler/icons-react';
import { IconButton } from './Button';
import { ICON } from './icon';

export type ToastTone = 'neutral' | 'ok' | 'error';
type ToastItem = { id: number; text: string; tone: ToastTone };

interface ToastContextValue {
  show: (text: string, tone?: ToastTone) => void;
}
const ToastContext = createContext<ToastContextValue | null>(null);

/** Use dentro de <ToastProvider>: const { show } = useToast(); show('Salvo', 'ok'). */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast precisa de <ToastProvider>');
  return ctx;
}

const DURATION = 5000;

/** Avisos curtos e não bloqueantes, anunciados ao leitor de tela (aria-live). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setItems((list) => list.filter((t) => t.id !== id)), []);
  const show = useCallback((text: string, tone: ToastTone = 'neutral') => {
    const id = nextId.current++;
    setItems((list) => [...list.slice(-2), { id, text, tone }]);
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <ol className="ui-toast-viewport" aria-live="polite" aria-relevant="additions" aria-label="Avisos">
        {items.map((t) => (
          <ToastRow key={t.id} item={t} onDismiss={dismiss} />
        ))}
      </ol>
    </ToastContext.Provider>
  );
}

function ToastRow({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => onDismiss(item.id), DURATION);
    return () => clearTimeout(t);
  }, [item.id, onDismiss, paused]);

  return (
    <li
      className="ui-toast"
      data-tone={item.tone}
      role={item.tone === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="ui-toast-text">{item.text}</span>
      <IconButton aria-label="Fechar aviso" size="sm" icon={<IconX {...ICON} />} onClick={() => onDismiss(item.id)} />
    </li>
  );
}
