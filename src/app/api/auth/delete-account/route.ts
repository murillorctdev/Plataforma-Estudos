export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { verifyToken } from "@/lib/auth";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { excluirContaCompleta } from "@/lib/excluirConta";

/** O próprio aluno exclui a conta: cancela a assinatura na Asaas e apaga todos os dados. */
export async function POST(req: NextRequest) {
  try {
    // Max 3 deletion attempts per 15 min per IP
    const ip = getClientIp(req);
    if (!rateLimit(`delete_acct_${ip}`, 3, 15 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Muitas tentativas. Aguarde alguns minutos." },
        { status: 429 }
      );
    }

    const auth = req.headers.get("authorization");
    if (!auth?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    const payload = verifyToken(auth.slice(7));
    if (!payload || !payload.id) {
      return NextResponse.json({ error: "Token inválido ou expirado." }, { status: 401 });
    }

    await connectDB();
    const r = await excluirContaCompleta(String(payload.id), "aluno");
    if (!r.ok) return NextResponse.json({ error: r.erro }, { status: r.status });

    return NextResponse.json({
      success: true,
      message: "Conta e assinaturas canceladas e excluídas com sucesso.",
    });
  } catch (err) {
    console.error("[POST /auth/delete-account]", err);
    return NextResponse.json({ error: "Erro interno no servidor." }, { status: 500 });
  }
}
