/**
 * Regra única de "tem acesso premium" — usada no servidor (aulas, plano de estudos)
 * e no cliente (AuthContext). Sem imports de servidor: pode rodar nos dois lados.
 *
 * Premium quando:
 *  - o admin liberou manualmente (plano === "premium"), sem vencimento; ou
 *  - há um pagamento ativo (planActive) dentro da validade (planExpiresAt + carência).
 */
const DIA = 24 * 60 * 60 * 1000;

/** Tolerância depois do vencimento: a renovação mensal por boleto/Pix pode compensar alguns dias depois. */
export const CARENCIA_DIAS: Record<string, number> = { mensal: 5, anual: 0 };

export interface ContaPlano {
  plano?: string | null;
  plan?: string | null;
  planActive?: boolean | null;
  planExpiresAt?: string | Date | null;
  assinaturaStatus?: string | null;
}

/**
 * Data a partir da qual o pagamento deixa de valer (vencimento + carência), ou null se não há vencimento.
 * Assinatura cancelada pelo aluno não tem renovação a esperar: vale até o vencimento, sem carência.
 */
export function fimDoAcessoPago(u: ContaPlano | null | undefined): Date | null {
  if (!u?.planExpiresAt) return null;
  const carencia = u.assinaturaStatus === "cancelada" ? 0 : CARENCIA_DIAS[u.plan ?? ""] ?? 0;
  return new Date(new Date(u.planExpiresAt).getTime() + carencia * DIA);
}

/** O pagamento ativo já passou da validade (e precisa ser encerrado). */
export function pagamentoVencido(u: ContaPlano | null | undefined, agora = new Date()): boolean {
  if (!u?.planActive) return false;
  const fim = fimDoAcessoPago(u);
  return !!fim && agora.getTime() > fim.getTime();
}

export function temAcessoPremium(u: ContaPlano | null | undefined, agora = new Date()): boolean {
  if (!u) return false;
  if (u.plano === "premium") return true;
  if (!u.planActive) return false;
  return !pagamentoVencido(u, agora);
}
