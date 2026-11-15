export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { AdminStaffModel } from "@/lib/models";
import { validarSenha } from "@/lib/adminPermissoes";
import { confereSenha, hashSenha } from "@/lib/adminCrypto";
import { emitirSessao, registrarAtividade, sessaoDe, staffDe, verifyAdmin } from "@/lib/adminAuth";

/** Trocar a própria senha. Derruba as outras sessões abertas (sobe o `sv`) e mantém esta. */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req, "conta", { permitirSemMfa: true });
  if (auth !== true) return auth;

  const { atual, nova } = await req.json().catch(() => ({}));
  const erro = validarSenha(nova);
  if (erro) return NextResponse.json({ error: erro }, { status: 400 });

  const doc: any = await AdminStaffModel.findById(staffDe(req)!.id);
  if (!doc?.senhaHash || typeof atual !== "string" || !(await confereSenha(atual, doc.senhaHash))) {
    return NextResponse.json({ error: "A senha atual está incorreta." }, { status: 401 });
  }
  if (await confereSenha(nova, doc.senhaHash)) {
    return NextResponse.json({ error: "A nova senha precisa ser diferente da atual." }, { status: 400 });
  }

  doc.senhaHash = await hashSenha(nova);
  doc.sv = (doc.sv || 0) + 1;
  await doc.save();
  await registrarAtividade(req, "trocou a própria senha");
  const s = sessaoDe(req)!;
  return emitirSessao(NextResponse.json({ ok: true }), doc, { origem: s.origem });
}
