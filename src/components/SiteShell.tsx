"use client";

import { useRef, useEffect, ReactNode, Suspense } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthContext";
import { useUI } from "@/contexts/UIContext";
import Navbar from "./Navbar";
import Footer from "./Footer";
import AuthModal from "./AuthModal";
import UpgradeModal from "./UpgradeModal";
import AuthCallbackHandler from "./AuthCallbackHandler";
import type { Page } from "@/types";
import { useRouter } from "next/navigation";
import { getModuleSlugByConteudoId } from "@/data/modules";
import { useDentroDaCasca } from "./shell/contexto";

interface SiteShellProps {
  children: ReactNode;
}

export default function SiteShell({ children }: SiteShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isInitialized } = useAuth();
  const {
    authOpen,
    authTab,
    openAuth,
    closeAuth,
    upgradeOpen,
    closeUpgrade,
  } = useUI();

  const mainRef = useRef<HTMLElement>(null);
  // Dentro da área do aluno a casca (src/app/(aluno)/layout.tsx) já tem menu, topo e modais.
  const dentroDaCasca = useDentroDaCasca();

  // Reset scroll no mount inicial (F5, link direto)
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset scroll ao mudar de rota (navegação interna entre páginas)
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [pathname]);

  const handleNavigate = (p: Page) => {
    router.push(p === "home" ? "/" : `/${p}`);
  };

  const handleSelectConteudo = (id: string, nome: string) => {
    const slug = (nome ? getModuleSlugByConteudoId(nome) : null) || getModuleSlugByConteudoId(id) || "fundamentos";
    router.push(`/cursos/${slug}/${id}`);
  };

  if (dentroDaCasca) return <>{children}</>;

  return (
    <>
      <div className={`app-layout app-canvas${pathname === "/" ? " home-canvas" : ""}`}>
        <Navbar
          onOpenAuth={openAuth}
          onNavigate={handleNavigate}
          onSelectConteudo={handleSelectConteudo}
        />

        <div className="main-content-container">
          <main className="app-main" ref={mainRef}>
            {children}

            <Footer onNavigate={handleNavigate} />
          </main>
        </div>
      </div>

      {/* Modais Globais */}
      <AuthModal
        isOpen={authOpen}
        initialTab={authTab}
        onClose={closeAuth}
      />
      <UpgradeModal
        isOpen={upgradeOpen}
        onClose={closeUpgrade}
        onSelectPlan={(plan) => {
          closeUpgrade();
          router.push(`/planos?plano=${plan}`);
        }}
      />

      {/* Processa callbacks OAuth / pagamento — precisa de Suspense por usar useSearchParams */}
      <Suspense fallback={null}>
        <AuthCallbackHandler />
      </Suspense>
    </>
  );
}
