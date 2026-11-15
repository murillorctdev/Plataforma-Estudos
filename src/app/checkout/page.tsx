import { redirect } from "next/navigation";

/** O checkout agora fica junto da escolha do plano, em /planos (links antigos continuam funcionando). */
export default async function CheckoutRoute({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string") q.set(k, v);
  redirect(`/planos${q.size ? `?${q}` : ""}`);
}
