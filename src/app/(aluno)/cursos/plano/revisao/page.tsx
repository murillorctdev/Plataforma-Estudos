"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import SessaoMistaPage from "@/components/pages/SessaoMistaPage";

/** Dia de revisão (ou correção) do Plano de Estudos: /cursos/plano/revisao?key=<item.key> */
function Revisao() {
  const key = useSearchParams().get("key") || "";
  return <SessaoMistaPage areaId="plano" revisaoKey={key} voltarHref="/cursos/plano" />;
}

export default function RevisaoPlanoRoute() {
  return (
    <SiteShell>
      <Suspense fallback={<div style={{ minHeight: "60vh" }} />}>
        <Revisao />
      </Suspense>
    </SiteShell>
  );
}
