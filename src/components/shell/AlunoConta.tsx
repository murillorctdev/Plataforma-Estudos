'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { IconLogout, IconSelector, IconSettings } from '@tabler/icons-react';
import { useAuth } from '@/components/AuthContext';
import { useTheme } from '@/components/ThemeContext';
import { useUI } from '@/contexts/UIContext';
import { Button } from '@/components/ui/Button';
import { ICON } from '@/components/ui/icon';
import { THEME_LABELS, THEME_PREFERENCES } from '@/lib/theme';

function iniciais(nome?: string) {
  const partes = (nome ?? '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return '';
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
}

/** Rodapé da barra lateral: o aluno, com tema, configurações e sair. Sem login, os botões de entrar. */
export function AlunoConta() {
  const { user, isLoggedIn, isPremium, isInitialized, logout } = useAuth();
  const { openAuth } = useUI();
  const { preference, setPreference } = useTheme();
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const gatilho = useRef<HTMLButtonElement>(null);
  const painelId = useId();

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAberto(false);
        gatilho.current?.focus();
      }
    };
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [aberto]);

  if (!isInitialized) return <div className="aluno-me" aria-hidden="true" />;

  if (!isLoggedIn) {
    return (
      <div className="aluno-me aluno-me-visitante">
        <Button variant="primary" width="full" onClick={() => openAuth('register')}>
          Criar conta
        </Button>
        <Button variant="ghost" width="full" onClick={() => openAuth('login')}>
          Entrar
        </Button>
      </div>
    );
  }

  return (
    <div className="aluno-me" ref={raiz}>
      <button
        ref={gatilho}
        type="button"
        className="aluno-me-gatilho"
        aria-expanded={aberto}
        aria-controls={aberto ? painelId : undefined}
        onClick={() => setAberto((v) => !v)}
      >
        <span className="aluno-avatar" aria-hidden="true">
          {iniciais(user?.nome)}
        </span>
        <span className="aluno-me-texto">
          <span className="aluno-me-nome">{user?.nome}</span>
          <span className="aluno-me-plano">{isPremium ? 'Plano Premium' : 'Plano gratuito'}</span>
        </span>
        <IconSelector {...ICON} />
        <span className="ui-sr-only">Abrir opções da conta</span>
      </button>
      {aberto && (
        <div className="aluno-me-painel" id={painelId}>
          <fieldset className="aluno-me-tema">
            <legend>Tema</legend>
            {THEME_PREFERENCES.map((p) => (
              <label key={p}>
                <input type="radio" name="aluno-tema" value={p} checked={preference === p} onChange={() => setPreference(p)} />
                {THEME_LABELS[p]}
              </label>
            ))}
          </fieldset>
          <Link href="/configuracoes" className="aluno-me-acao" onClick={() => setAberto(false)}>
            <IconSettings {...ICON} />
            Configurações
          </Link>
          <button type="button" className="aluno-me-acao" onClick={() => logout()}>
            <IconLogout {...ICON} />
            Sair
          </button>
        </div>
      )}
    </div>
  );
}
