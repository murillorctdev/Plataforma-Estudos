"use client";

import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import SimuladoResolutionPage from "@/components/pages/SimuladoResolutionPage";

function SimuladoContent() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  return (
    <SimuladoResolutionPage
      simuladoId={id}
      onBack={() => router.push("/exercicios/simulados")}
    />
  );
}

export default function SimuladoRoute() {
  return (
    <SiteShell>
      <Suspense fallback={<div style={{ minHeight: "60vh" }} />}>
        <SimuladoContent />
      </Suspense>
    </SiteShell>
  );
}
