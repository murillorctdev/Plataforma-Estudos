export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { AdminStaffModel } from "@/lib/models";
import { authRateLimit, getClientIp } from "@/lib/rateLimit";
import { cifrar, decifrar, novoSegredoTotp, urlOtpauth, verificarTotp } from "@/lib/adminCrypto";
import { registrarAtividade, staffDe, verifyAdmin } from "@/lib/adminAuth";

/** POST { acao: "iniciar" } gera o QR code · POST { acao: "confirmar", codigo } liga a 2ª etapa. */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req, "conta", { permitirSemMfa: true });
  if (auth !== true) return auth;
  if (!authRateLimit(`admin_2fa_${getClientIp(req)}`)) {
    return NextResponse.json({ error: "Muitas tentativas. Aguarde alguns minutos." }, { status: 429 });
  }

  const { acao, codigo } = await req.json().catch(() => ({}));
  const staff = staffDe(req)!;
  const doc: any = await AdminStaffModel.findById(staff.id);
  if (!doc) return NextResponse.json({ error: "Conta não encontrada." }, { status: 404 });

  if (acao === "iniciar") {
    if (doc.totpAtivo) return NextResponse.json({ error: "A verificação em 2 etapas já está ativa." }, { status: 400 });
    const segredo = novoSegredoTotp();
    doc.totpPendente = cifrar(segredo);
    await doc.save();
    const url = urlOtpauth(segredo, doc.email);
    return NextResponse.json({ segredo, qr: await QRCode.toDataURL(url, { margin: 1, width: 220 }) });
  }

  if (acao === "confirmar") {
    if (!doc.totpPendente) return NextResponse.json({ error: "Gere o QR code primeiro." }, { status: 400 });
    const passo = verificarTotp(decifrar(doc.totpPendente), String(codigo || ""));
    if (passo === null) return NextResponse.json({ error: "Código incorreto. Confira o app e tente de novo." }, { status: 400 });
    doc.totpSecret = doc.totpPendente;
    doc.totpPendente = null;
    doc.totpAtivo = true;
    doc.totpUltimoPasso = passo;
    await doc.save();
    await registrarAtividade(req, "ativou a verificação em 2 etapas");
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}
