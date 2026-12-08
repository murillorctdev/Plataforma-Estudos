"use client";

import { useRouter } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import SettingsPage from "@/components/pages/SettingsPage";
import { useAuth } from "@/components/AuthContext";
import { useUI } from "@/contexts/UIContext";
import type { Page } from "@/types";
import { IconLock } from "@tabler/icons-react";

import { Button } from '@/components/ui';
export default function ConfiguracoesRoute() {
  const router = useRouter();
  const { isLoggedIn, isInitialized } = useAuth();
  const { openAuth, openUpgrade } = useUI();

  const handleNavigate = (p: Page) => {
    router.push(p === "home" ? "/" : `/${p}`);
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
        <SettingsPage
          onNavigate={handleNavigate}
          onOpenUpgrade={openUpgrade}
        />
      )}
    </SiteShell>
  );
}
