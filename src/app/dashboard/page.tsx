"use client";

import { useRouter } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import DashboardPage from "@/components/pages/DashboardPage";
import { useAuth } from "@/components/AuthContext";
import { useUI } from "@/contexts/UIContext";
import { getModuleSlugByCategory, getModuleSlugByConteudoId } from "@/data/modules";
import type { Page } from "@/types";
import { IconLock } from "@tabler/icons-react";

import { Button } from '@/components/ui';
export default function DashboardRoute() {
  const router = useRouter();
  const { isLoggedIn, isInitialized } = useAuth();
  const { openAuth } = useUI();

  const handleNavigate = (p: Page) => {
    router.push(p === "home" ? "/" : `/${p}`);
  };

  const handleSelectConteudo = (id: string, nome?: string) => {
    const slug = (nome ? getModuleSlugByConteudoId(nome) : null) || getModuleSlugByConteudoId(id) || "fundamentos";
    router.push(`/cursos/${slug}`);
  };

  const handleSelectAula = (id: string, nome: string, ordem: number, categoria?: string) => {
    const slug = (categoria ? getModuleSlugByCategory(categoria) : null)
      || getModuleSlugByConteudoId(nome)
      || "fundamentos";
    router.push(`/cursos/${slug}/${id}?aula=${ordem}`);
  };

  if (!isInitialized) return null;

  return (
    <SiteShell>
      {!isLoggedIn ? (
        <div
          className="page"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "80vh",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          <div style={{ color: "var(--text-dim)" }}><IconLock size={40} stroke={1.5} aria-hidden="true" /></div>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.3rem",
              fontWeight: 700,
            }}
          >
            Faça login para continuar
          </div>
          <Button
            variant="primary"
            onClick={() => openAuth("login")}
          >
            Entrar
          </Button>
        </div>
      ) : (
        <DashboardPage
          onNavigate={handleNavigate}
          onSelectConteudo={handleSelectConteudo}
          onSelectAula={handleSelectAula}
        />
      )}
    </SiteShell>
  );
}
