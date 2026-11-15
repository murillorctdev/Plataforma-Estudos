"use client";

import SiteShell from "@/components/SiteShell";
import SessaoMistaPage from "@/components/pages/SessaoMistaPage";

export default function SessaoMistaPageClient({
  areaId,
  voltarHref,
  cadernoQuery,
}: {
  areaId: string;
  voltarHref?: string;
  cadernoQuery?: string;
}) {
  return (
    <SiteShell>
      <SessaoMistaPage areaId={areaId} voltarHref={voltarHref} cadernoQuery={cadernoQuery} />
    </SiteShell>
  );
}
