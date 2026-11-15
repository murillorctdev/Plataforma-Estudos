"use client";

import { useRouter } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import TelaDeAulasPage from "@/components/pages/TelaDeAulasPage";
import { useUI } from "@/contexts/UIContext";
import type { Page } from "@/types";
import type { ModuleMetadata } from "@/data/modules";

interface Props {
  module: ModuleMetadata;
}

export default function TelaDeAulasPageClient({ module }: Props) {
  const router = useRouter();
  const { openAuth, openUpgrade } = useUI();

  const handleNavigate = (p: Page) => {
    router.push(p === "home" ? "/" : `/${p}`);
  };

  return (
    <SiteShell>
      <TelaDeAulasPage
        module={module}
        onNavigate={handleNavigate}
        onOpenAuth={openAuth}
        onOpenUpgrade={openUpgrade}
      />
    </SiteShell>
  );
}
