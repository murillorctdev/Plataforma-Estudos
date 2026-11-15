export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { AdminStaffModel } from "@/lib/models";
import { authRateLimit, getClientIp } from "@/lib/rateLimit";
import { validarSenha } from "@/lib/adminPermissoes";
import { hashSenha, sha256 } from "@/lib/adminCrypto";
import { registrarAtividade } from "@/lib/adminAuth";

async function porToken(token: unknown) {
  if (typeof token !== "string" || token.length < 32) return null;
  await connectDB();
  const s: any = await AdminStaffModel.findOne({ conviteHash: sha256(token), ativo: true });
  return s && s.conviteExpira && s.conviteExpira > new Date() ? s : null;
}

// GET ?token=... — confere se o convite ainda vale (e mostra para quem é)
export async function GET(req: NextRequest) {
  if (!authRateLimit(`admin_convite_${getClientIp(req)}`)) return NextResponse.json({ error: "Muitas tentativas." }, { status: 429 });
  const s = await porToken(new URL(req.url).searchParams.get("token"));
  if (!s) return NextResponse.json({ error: "Convite inválido ou expirado. Peça um novo ao Dono." }, { status: 404 });
  return NextResponse.json({ nome: s.nome, email: s.email });
}

// POST { token, senha } — a pessoa define a própria senha
export async function POST(req: NextRequest) {
  if (!authRateLimit(`admin_convite_${getClientIp(req)}`)) return NextResponse.json({ error: "Muitas tentativas." }, { status: 429 });
  const { token, senha } = await req.json().catch(() => ({}));
  const s = await porToken(token);
  if (!s) return NextResponse.json({ error: "Convite inválido ou expirado. Peça um novo ao Dono." }, { status: 404 });
  const erro = validarSenha(senha);
  if (erro) return NextResponse.json({ error: erro }, { status: 400 });

  s.senhaHash = await hashSenha(senha);
  s.conviteHash = null;
  s.conviteExpira = null;
  s.sv = (s.sv || 0) + 1;
  s.tentativas = 0;
  s.bloqueadoAte = null;
  await s.save();
  await registrarAtividade(req, "definiu a senha pelo convite", "", { id: String(s._id), nome: s.nome, cargo: s.cargo, email: s.email, totpAtivo: !!s.totpAtivo });
  return NextResponse.json({ ok: true });
}
