"use client";

import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import ExerciseResolutionPage from "@/components/pages/ExerciseResolutionPage";

function ResolutionContent() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  return (
    <ExerciseResolutionPage
      exerciseId={id}
      onBack={() => router.push("/exercicios")}
    />
  );
}

export default function ExercicioResolucaoRoute() {
  return (
    <SiteShell>
      <Suspense fallback={<div style={{ minHeight: "60vh" }} />}>
        <ResolutionContent />
      </Suspense>
    </SiteShell>
  );
}
