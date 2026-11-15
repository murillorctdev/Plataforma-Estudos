import SessaoMistaPageClient from "@/components/pages/SessaoMistaPageClient";

interface Props {
  searchParams: Promise<{ area?: string; n?: string; exercicioId?: string; q?: string }>;
}

/** Refazer questões do caderno de erros: uma só (?exercicioId&q) ou várias (?n&area). */
export default async function CadernoSessaoRoute({ searchParams }: Props) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  (["area", "n", "exercicioId", "q"] as const).forEach((k) => { if (sp[k]) qs.set(k, String(sp[k])); });
  return <SessaoMistaPageClient areaId="caderno" cadernoQuery={qs.toString()} />;
}
