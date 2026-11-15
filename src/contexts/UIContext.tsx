'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import type { AuthTab } from '@/types';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface UICtx {
  // Auth modal
  authOpen: boolean;
  authTab: AuthTab;
  openAuth: (tab: AuthTab) => void;
  closeAuth: () => void;

  // Upgrade modal
  upgradeOpen: boolean;
  openUpgrade: () => void;
  closeUpgrade: () => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// Context
// ─────────────────────────────────────────────────────────────────────────────

const UIContext = createContext<UICtx>({
  authOpen: false,
  authTab: 'login',
  openAuth: () => {},
  closeAuth: () => {},

  upgradeOpen: false,
  openUpgrade: () => {},
  closeUpgrade: () => {},
});

// ─────────────────────────────────────────────────────────────────────────────
// Provider
// ─────────────────────────────────────────────────────────────────────────────

export function UIProvider({ children }: { children: ReactNode }) {
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<AuthTab>('login');
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  // Bloqueia scroll do body sempre que qualquer modal estiver aberto
  useEffect(() => {
    const anyOpen = authOpen || upgradeOpen;
    document.body.style.overflow = anyOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [authOpen, upgradeOpen]);

  const openAuth = useCallback((tab: AuthTab) => {
    setAuthTab(tab);
    setAuthOpen(true);
  }, []);

  const closeAuth = useCallback(() => setAuthOpen(false), []);

  const openUpgrade = useCallback(() => setUpgradeOpen(true), []);
  const closeUpgrade = useCallback(() => setUpgradeOpen(false), []);

  return (
    <UIContext.Provider
      value={{
        authOpen,
        authTab,
        openAuth,
        closeAuth,
        upgradeOpen,
        openUpgrade,
        closeUpgrade,
      }}
    >
      {children}
    </UIContext.Provider>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────────────────────────────────────

export const useUI = () => useContext(UIContext);
