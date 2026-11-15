"use client";

import { Suspense } from "react";
import SiteShell from "@/components/SiteShell";
import PlansPage from "@/components/pages/PlansPage";
import { useUI } from "@/contexts/UIContext";

export default function PlanosRoute() {
  const { openAuth } = useUI();

  return (
    <SiteShell>
      <Suspense fallback={<div style={{ minHeight: "60vh" }} />}>
        <PlansPage onOpenAuth={openAuth} />
      </Suspense>
    </SiteShell>
  );
}
