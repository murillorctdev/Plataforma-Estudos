export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { emitirSessao, sessaoDe, verifyAdmin } from "@/lib/adminAuth";

/** O painel chama de tempos em tempos enquanto a pessoa está usando: renova os 30 min de sessão. */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req, "conta", { permitirSemMfa: true });
  if (auth !== true) return auth;
  const s = sessaoDe(req)!;
  return emitirSessao(NextResponse.json({ ok: true }), { _id: s.sub, sv: s.sv }, { origem: s.origem, reauth: s.reauth });
}
