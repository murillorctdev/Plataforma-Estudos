import { notFound } from "next/navigation";
import { getAreaById } from "@/data/areas";
import SessaoMistaPageClient from "@/components/pages/SessaoMistaPageClient";

interface Props {
  params: Promise<{ area: string }>;
}

export default async function SessaoMistaRoute(props: Props) {
  const { area: rawArea } = await props.params;
  const areaId = decodeURIComponent(rawArea).trim().toLowerCase();

  if (!getAreaById(areaId)) {
    notFound();
  }

  return <SessaoMistaPageClient areaId={areaId} />;
}
