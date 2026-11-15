import { redirect, notFound } from "next/navigation";
import { isModuleSlug, getModuleBySlug, getModuleSlugByConteudoId } from "@/data/modules";
import TelaDeAulasPageClient from "@/components/pages/TelaDeAulasPageClient";

interface Props {
  params: Promise<{ modulo: string }>;
}

export default async function ModuloRoute(props: Props) {
  const { modulo: rawModulo } = await props.params;
  const modulo = decodeURIComponent(rawModulo).trim().toLowerCase();

  if (!isModuleSlug(modulo)) {
    const moduloSlug = getModuleSlugByConteudoId(modulo);
    if (moduloSlug) {
      redirect(`/cursos/${moduloSlug}/${modulo}`);
    }
    notFound();
  }

  const moduleData = getModuleBySlug(modulo);
  if (!moduleData) {
    notFound();
  }

  return <TelaDeAulasPageClient module={moduleData} />;
}
