import { notFound } from "next/navigation";
import { getAreaById } from "@/data/areas";
import QuestoesDaAreaPageClient from "@/components/pages/QuestoesDaAreaPageClient";

interface Props {
  params: Promise<{ area: string }>;
}

export default async function ExerciciosAreaRoute(props: Props) {
  const { area: rawArea } = await props.params;
  const areaId = decodeURIComponent(rawArea).trim().toLowerCase();

  if (!getAreaById(areaId)) {
    notFound();
  }

  return <QuestoesDaAreaPageClient areaId={areaId} />;
}
