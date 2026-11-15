import { redirect } from "next/navigation";

/** /plano (sem "s") leva para a página de planos. */
export default function PlanoRoute() {
  redirect("/planos");
}
