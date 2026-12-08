'use client';

import { createContext, Suspense, useContext, useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useUI } from '@/contexts/UIContext';
import AuthModal from '@/components/AuthModal';
import UpgradeModal from '@/components/UpgradeModal';
import AuthCallbackHandler from '@/components/AuthCallbackHandler';

const DentroDaCasca = createContext(false);

/** true quando a tela já está dentro da casca da área do aluno (o SiteShell some). */
export const useDentroDaCasca = () => useContext(DentroDaCasca);

/** Marca o conteúdo como já dentro da casca. */
export function CascaConteudo({ children }: { children: ReactNode }) {
  return <DentroDaCasca.Provider value={true}>{children}</DentroDaCasca.Provider>;
}

/** Modais globais (entrar, assinar) e retorno de login/pagamento. */
export function CascaModais() {
  const router = useRouter();
  const { authOpen, authTab, closeAuth, upgradeOpen, closeUpgrade } = useUI();
  return (
    <>
      <AuthModal isOpen={authOpen} initialTab={authTab} onClose={closeAuth} />
      <UpgradeModal
        isOpen={upgradeOpen}
        onClose={closeUpgrade}
        onSelectPlan={(plan) => {
          closeUpgrade();
          router.push(`/planos?plano=${plan}`);
        }}
      />
      <Suspense fallback={null}>
        <AuthCallbackHandler />
      </Suspense>
    </>
  );
}

/**
 * Modo prova: enquanto `ativo`, a casca esconde menu lateral, topo e barra
 * inferior (o simulado mostra o próprio topo, com cronômetro e entrega).
 */
export function useModoProva(ativo: boolean) {
  useEffect(() => {
    if (!ativo) return;
    const raiz = document.documentElement;
    raiz.dataset.modo = 'prova';
    return () => {
      delete raiz.dataset.modo;
    };
  }, [ativo]);
}
