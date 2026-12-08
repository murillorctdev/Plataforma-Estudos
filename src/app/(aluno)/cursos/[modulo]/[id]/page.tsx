"use client";

import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import ConteudoPage from "@/components/pages/ConteudoPage";
import { useUI } from "@/contexts/UIContext";
import type { Page } from "@/types";

function CursoDetalhesContent() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const { openAuth, openUpgrade } = useUI();

  const handleNavigate = (p: Page) => {
    router.push(p === "home" ? "/" : `/${p}`);
  };

  return (
    <ConteudoPage
      conteudoId={id}
      onNavigate={handleNavigate}
      onOpenAuth={openAuth}
      onOpenUpgrade={openUpgrade}
    />
  );
}

export default function CursoDetalhesRoute() {
  return (
    <SiteShell>
      <Suspense fallback={<div style={{ minHeight: "60vh" }} />}>
        <CursoDetalhesContent />
      </Suspense>
    </SiteShell>
  );
}
