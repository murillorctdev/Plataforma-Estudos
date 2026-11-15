export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { AdminStaffModel } from "@/lib/models";
import { authRateLimit, getClientIp } from "@/lib/rateLimit";
import { validarSenha } from "@/lib/adminPermissoes";
import { hashSenha, iguais } from "@/lib/adminCrypto";
import { emitirSessao, registrarAtividade } from "@/lib/adminAuth";

/** Primeiro acesso: enquanto não existe nenhuma conta da equipe, o painel pede para criar a do Dono. */
export async function GET() {
  await connectDB();
  return NextResponse.json({ precisa: (await AdminStaffModel.countDocuments()) === 0 });
}

/**
 * Cria a conta do Dono. Só funciona com ZERO contas e exige o usuário/senha antigos
 * (ADMIN_USER/ADMIN_PASS) uma última vez, para provar que quem pede é o dono do sistema.
 * Depois disso essas duas variáveis deixam de ter qualquer uso e podem ser apagadas.
 */
export async function POST(req: NextRequest) {
  try {
    if (!authRateLimit(`admin_setup_${getClientIp(req)}`)) {
      return NextResponse.json({ error: "Muitas tentativas. Aguarde alguns minutos." }, { status: 429 });
    }
    await connectDB();
    if ((await AdminStaffModel.countDocuments()) > 0) {
      return NextResponse.json({ error: "O painel já foi configurado." }, { status: 409 });
    }

    const { usuarioAntigo, senhaAntiga, nome, email, senha } = await req.json().catch(() => ({}));
    const U = process.env.ADMIN_USER, P = process.env.ADMIN_PASS;
    if (!U || !P) return NextResponse.json({ error: "ADMIN_USER e ADMIN_PASS não estão definidos no servidor." }, { status: 500 });
    if (typeof usuarioAntigo !== "string" || typeof senhaAntiga !== "string" || !iguais(usuarioAntigo, U) || !iguais(senhaAntiga, P)) {
      await new Promise((r) => setTimeout(r, 800));
      return NextResponse.json({ error: "Usuário ou senha antigos incorretos." }, { status: 401 });
    }

    const emailLimpo = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
    if (typeof nome !== "string" || nome.trim().length < 2) return NextResponse.json({ error: "Informe seu nome." }, { status: 400 });
    const erroSenha = validarSenha(senha);
    if (erroSenha) return NextResponse.json({ error: erroSenha }, { status: 400 });

    const dono = await AdminStaffModel.create({ nome: nome.trim(), email: emailLimpo, cargo: "dono", senhaHash: await hashSenha(senha) });
    const quem = { id: String(dono._id), nome: dono.nome, cargo: dono.cargo, email: dono.email, totpAtivo: false } as const;
    await registrarAtividade(req, "criou a conta do Dono (primeiro acesso)", "", quem);
    return emitirSessao(NextResponse.json({ ok: true, precisaConfigurar2fa: true }), dono);
  } catch (e) {
    console.error("[admin/setup]", e);
    return NextResponse.json({ error: "Erro interno." }, { status: 500 });
  }
}
