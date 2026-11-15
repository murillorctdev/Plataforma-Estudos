export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { encerrarSessao, registrarAtividade, verifyAdmin } from "@/lib/adminAuth";
import { staffDe } from "@/lib/adminAuth";

export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req, "conta", { permitirSemMfa: true });
  if (auth === true) await registrarAtividade(req, "saiu do painel", "", staffDe(req));
  return encerrarSessao(NextResponse.json({ ok: true }));
}
