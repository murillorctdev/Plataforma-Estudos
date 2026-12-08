"use client";

import { Suspense } from "react";
import SiteShell from "@/components/SiteShell";
import PlanoEstudo from "@/components/plano/PlanoEstudo";

export default function PlanoRoute() {
  return (
    <SiteShell>
      <Suspense fallback={<div style={{ minHeight: "60vh" }} />}>
        <PlanoEstudo />
      </Suspense>
    </SiteShell>
  );
}
