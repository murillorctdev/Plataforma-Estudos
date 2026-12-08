
import { siteConfig } from '@/config/site';
import type { Metadata } from "next";
import CadernoDeErrosPage from "@/components/pages/CadernoDeErrosPage";

export const metadata: Metadata = { title: `Caderno de erros — ${siteConfig.name}` };

export default function CadernoRoute() {
  return <CadernoDeErrosPage />;
}
