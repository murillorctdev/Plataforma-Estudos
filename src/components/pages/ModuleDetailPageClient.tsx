"use client";

import { useRouter } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import ModuleDetailPage from "@/components/pages/ModuleDetailPage";
import { useUI } from "@/contexts/UIContext";
import type { Page } from "@/types";
import type { ModuleMetadata } from "@/data/modules";

interface Props {
  module: ModuleMetadata;
}

export default function ModuleDetailPageClient({ module }: Props) {
  const router = useRouter();
  const { openAuth, openUpgrade } = useUI();

  const handleNavigate = (p: Page) => {
    router.push(p === "home" ? "/" : `/${p}`);
  };

  return (
    <SiteShell>
      <ModuleDetailPage
        module={module}
        onNavigate={handleNavigate}
        onOpenAuth={openAuth}
        onOpenUpgrade={openUpgrade}
      />
    </SiteShell>
  );
}
