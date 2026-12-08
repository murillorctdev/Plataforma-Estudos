import { notFound } from "next/navigation";
import { getAreaById } from "@/data/areas";
import ModulosDaAreaPageClient from "@/components/pages/ModulosDaAreaPageClient";

interface Props {
  params: Promise<{ area: string }>;
}

export default async function AreaRoute(props: Props) {
  const { area: rawArea } = await props.params;
  const areaId = decodeURIComponent(rawArea).trim().toLowerCase();

  if (!getAreaById(areaId)) {
    notFound();
  }

  return <ModulosDaAreaPageClient areaId={areaId} />;
}
