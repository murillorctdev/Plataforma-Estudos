"use client";

import SiteShell from "@/components/SiteShell";
import ModulosDaAreaPage from "@/components/pages/ModulosDaAreaPage";

interface Props {
  areaId: string;
}

export default function ModulosDaAreaPageClient({ areaId }: Props) {
  return (
    <SiteShell>
      <ModulosDaAreaPage areaId={areaId} />
    </SiteShell>
  );
}
