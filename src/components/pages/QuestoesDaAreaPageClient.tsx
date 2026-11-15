"use client";

import SiteShell from "@/components/SiteShell";
import QuestoesDaAreaPage from "@/components/pages/QuestoesDaAreaPage";

export default function QuestoesDaAreaPageClient({ areaId }: { areaId: string }) {
  return (
    <SiteShell>
      <QuestoesDaAreaPage areaId={areaId} />
    </SiteShell>
  );
}
