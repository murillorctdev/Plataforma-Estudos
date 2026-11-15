"use client";

import { useRouter } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import AboutPage from "@/components/pages/AboutPage";
import type { Page } from "@/types";

export default function SobreRoute() {
  const router = useRouter();

  const handleNavigate = (p: Page) => {
    router.push(p === "home" ? "/" : `/${p}`);
  };

  return (
    <SiteShell>
      <AboutPage onNavigate={handleNavigate} />
    </SiteShell>
  );
}
