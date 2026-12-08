import { redirect, notFound } from "next/navigation";
import { isModuleSlug, getModuleBySlug, getModuleSlugByExerciseId } from "@/data/modules";
import ExerciseModuleDetailPageClient from "@/components/pages/ExerciseModuleDetailPageClient";

interface Props {
  params: Promise<{ modulo: string }>;
}

export default async function ModuloExerciciosRoute(props: Props) {
  const { modulo: rawModulo } = await props.params;
  const modulo = decodeURIComponent(rawModulo).trim().toLowerCase();

  if (!isModuleSlug(modulo)) {
    const moduloSlug = getModuleSlugByExerciseId(modulo);
    if (moduloSlug) {
      redirect(`/exercicios/${moduloSlug}/${modulo}`);
    }
    notFound();
  }

  const moduleData = getModuleBySlug(modulo);
  if (!moduleData) {
    notFound();
  }

  return <ExerciseModuleDetailPageClient module={moduleData} />;
}
