export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { AdminStaffModel } from "@/lib/models";
import { authRateLimit, getClientIp } from "@/lib/rateLimit";
import { confereSenha } from "@/lib/adminCrypto";
import { emitirSessao, sessaoDe, staffDe, verifyAdmin } from "@/lib/adminAuth";

/** Confirmar a senha antes de uma ação perigosa (excluir aluno etc.). Vale por 5 minutos. */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req, "conta");
  if (auth !== true) return auth;
  if (!authRateLimit(`admin_reauth_${getClientIp(req)}`)) {
    return NextResponse.json({ error: "Muitas tentativas. Aguarde alguns minutos." }, { status: 429 });
  }
  const { senha } = await req.json().catch(() => ({}));
  const doc: any = await AdminStaffModel.findById(staffDe(req)!.id).select("senhaHash sv");
  if (typeof senha !== "string" || !doc?.senhaHash || !(await confereSenha(senha, doc.senhaHash))) {
    return NextResponse.json({ error: "Senha incorreta." }, { status: 401 });
  }
  const s = sessaoDe(req)!;
  return emitirSessao(NextResponse.json({ ok: true }), { _id: s.sub, sv: s.sv }, { origem: s.origem, reauth: Math.floor(Date.now() / 1000) });
}
