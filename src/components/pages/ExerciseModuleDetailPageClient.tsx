"use client";

import { useRouter } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import ExerciseModuleDetailPage from "@/components/pages/ExerciseModuleDetailPage";
import { useUI } from "@/contexts/UIContext";
import type { Page } from "@/types";
import type { ModuleMetadata } from "@/data/modules";

interface Props {
  module: ModuleMetadata;
}

export default function ExerciseModuleDetailPageClient({ module }: Props) {
  const router = useRouter();
  const { openAuth, openUpgrade } = useUI();

  const handleNavigate = (p: Page) => {
    router.push(p === "home" ? "/" : `/${p}`);
  };

  return (
    <SiteShell>
      <ExerciseModuleDetailPage
        module={module}
        onNavigate={handleNavigate}
        onOpenAuth={openAuth}
        onOpenUpgrade={openUpgrade}
      />
    </SiteShell>
  );
}
