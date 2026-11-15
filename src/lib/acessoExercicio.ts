import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "./auth";
import { UserModel } from "./models";
import { temAcessoPremium } from "./acessoPremium";

/**
 * Controle de acesso aos exercícios no servidor.
 * O cadeado da tela é só aviso: quem decide se a questão é entregue é o servidor.
 */

/** Mesma regra usada nas telas: exercício premium se tipoAcesso === "premium" (ou o campo legado `premium`). */
export function exercicioEhPremium(ex: { tipoAcesso?: string | null; premium?: boolean | null } | null | undefined): boolean {
  return ex?.tipoAcesso === "premium" || ex?.premium === true;
}

/** Se quem fez a requisição (token no header Authorization) tem acesso premium válido. */
export async function requisicaoTemPremium(req: NextRequest): Promise<boolean> {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return false;
  const payload = verifyToken(auth.slice(7));
  if (!payload?.id) return false;
  const user = await UserModel.findById(payload.id).select("plano plan planActive planExpiresAt assinaturaStatus").lean();
  return temAcessoPremium(user as any);
}

/** Resposta padrão quando um aluno sem premium tenta abrir/responder um exercício premium. */
export function respostaPremiumNecessario(extra: Record<string, unknown> = {}) {
  return NextResponse.json(
    { error: "Este exercício é exclusivo do Premium.", code: "premium_required", ...extra },
    { status: 403 }
  );
}
