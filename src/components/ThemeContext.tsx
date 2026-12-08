'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { useAuth } from '@/components/AuthContext';
import {
  DARK_THEMES, DEFAULT_THEME, THEME_PAPER, THEME_STORAGE_KEY,
  normalizePreference, resolveTheme,
  type ThemeName, type ThemePreference,
} from '@/lib/theme';

interface ThemeContextType {
  /** O que o aluno escolheu (pode ser "sistema"). */
  preference: ThemePreference;
  /** O tema aplicado de fato no <html data-theme>. */
  theme: ThemeName;
  isDark: boolean;
  setPreference: (pref: ThemePreference) => void;
  /** Compatibilidade: aceita também "light"/"dark". */
  setTheme: (theme: ThemePreference | 'light' | 'dark') => void;
  /** Compatibilidade: alterna entre caderno e lousa. */
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const darkQuery = '(prefers-color-scheme: dark)';

function applyThemeToDOM(theme: ThemeName) {
  const root = document.documentElement;
  const dark = DARK_THEMES.includes(theme);
  root.setAttribute('data-theme', theme);
  root.classList.toggle('dark', dark); // CSS antigo ainda usa html.dark
  root.style.colorScheme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_PAPER[theme]);
}

function readStoredPreference(): ThemePreference | null {
  try {
    return normalizePreference(localStorage.getItem(THEME_STORAGE_KEY) ?? localStorage.getItem('theme'));
  } catch {
    return null;
  }
}

function storePreference(pref: ThemePreference) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, pref);
    localStorage.removeItem('theme');
  } catch {}
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [preference, setPreferenceState] = useState<ThemePreference>(DEFAULT_THEME);
  const [systemDark, setSystemDark] = useState(false);
  const [ready, setReady] = useState(false);
  const syncedToken = useRef<string | null>(null);

  // 1. Preferência local (o script inline do layout já aplicou o tema antes da hidratação).
  useEffect(() => {
    const stored = readStoredPreference();
    if (stored) setPreferenceState(stored);
    const mq = window.matchMedia(darkQuery);
    setSystemDark(mq.matches);
    setReady(true);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const theme = resolveTheme(preference, systemDark);

  useEffect(() => {
    if (ready) applyThemeToDOM(theme);
  }, [ready, theme]);

  // 2. Perfil do aluno: ao entrar, o tema salvo na conta vence o do aparelho.
  useEffect(() => {
    if (!token || syncedToken.current === token) return;
    syncedToken.current = token;
    const ctrl = new AbortController();
    fetch('/api/user/theme', { headers: { Authorization: `Bearer ${token}` }, signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const saved = normalizePreference(data?.theme);
        if (saved) {
          setPreferenceState(saved);
          storePreference(saved);
        } else {
          // Conta sem tema salvo: leva para o perfil o que o aluno já usa neste aparelho.
          const local = readStoredPreference();
          if (local) saveRemote(token, local);
        }
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [token]);

  const setPreference = useCallback(
    (pref: ThemePreference) => {
      setPreferenceState(pref);
      storePreference(pref);
      if (token) saveRemote(token, pref);
    },
    [token],
  );

  const setTheme = useCallback(
    (value: ThemePreference | 'light' | 'dark') => {
      const pref = normalizePreference(value);
      if (pref) setPreference(pref);
    },
    [setPreference],
  );

  const isDark = DARK_THEMES.includes(theme);
  const toggleTheme = useCallback(() => setPreference(isDark ? 'caderno' : 'lousa'), [isDark, setPreference]);

  return (
    <ThemeContext.Provider value={{ preference, theme, isDark, setPreference, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

function saveRemote(token: string, theme: ThemePreference) {
  fetch('/api/user/theme', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ theme }),
  }).catch(() => {});
}

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
