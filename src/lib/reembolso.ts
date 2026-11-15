import { UserModel, AssinaturaModel } from "./models";
import {
  AsaasError,
  deletePayment,
  deleteSubscription,
  getPayment,
  listSubscriptionPayments,
  refundInstallment,
  refundPayment,
} from "./asaas";

/**
 * Direito de arrependimento (CDC, art. 49): em compras pela internet, o aluno pode desistir
 * em até 7 dias e receber de volta o que pagou.
 *  - Anual: vale para cada compra do plano.
 *  - Mensal: vale para o início da assinatura (as renovações seguintes usam o "Cancelar assinatura").
 */
export const PRAZO_ARREPENDIMENTO_DIAS = 7;
const DIA = 24 * 60 * 60 * 1000;
const PAGO = ["CONFIRMED", "RECEIVED", "RECEIVED_IN_CASH"];

export interface SituacaoArrependimento {
  elegivel: boolean;
  plano: "mensal" | "anual" | null;
  compradoEm: string | null;
  prazoAte: string | null;
  valor: number | null;
}

async function assinaturaAtual(userId: string) {
  return AssinaturaModel.findOne({ user_id: userId, gateway: "asaas", status: "ativa" }).sort({ createdAt: -1 });
}

export async function situacaoArrependimento(userId: string, agora = new Date()): Promise<SituacaoArrependimento> {
  const a: any = await assinaturaAtual(userId);
  if (!a) return { elegivel: false, plano: null, compradoEm: null, prazoAte: null, valor: null };
  const inicio = new Date(a.inicio || a.createdAt);
  const prazo = new Date(inicio.getTime() + PRAZO_ARREPENDIMENTO_DIAS * DIA);
  return {
    elegivel: agora.getTime() <= prazo.getTime(),
    plano: a.plano,
    compradoEm: inicio.toISOString(),
    prazoAte: prazo.toISOString(),
    valor: a.valor ?? null,
  };
}

export type ResultadoReembolso = { ok: true } | { ok: false; status: number; erro: string };

/** Estorna a compra na Asaas, cancela a assinatura e encerra o premium. Se a Asaas recusar, não muda nada na conta. */
export async function reembolsarCompra(userId: string): Promise<ResultadoReembolso> {
  const sit = await situacaoArrependimento(userId);
  if (!sit.plano) return { ok: false, status: 404, erro: "Não encontramos uma assinatura ativa na sua conta." };
  if (!sit.elegivel) {
    return { ok: false, status: 400, erro: `O prazo de ${PRAZO_ARREPENDIMENTO_DIAS} dias para cancelar com reembolso já terminou.` };
  }

  const a: any = await assinaturaAtual(userId);
  const gatewayId: string | undefined = a?.gatewaySubscriptionId;
  if (!gatewayId) return { ok: false, status: 409, erro: "Esta assinatura não tem um pagamento vinculado na Asaas. Fale com o suporte." };

  try {
    if (a.plano === "anual") {
      const p = await getPayment(gatewayId);
      if (p?.installment) await refundInstallment(p.installment);
      else if (PAGO.includes(p?.status)) await refundPayment(p.id);
      else await deletePayment(p.id); // ainda não pago (boleto/Pix em aberto): só cancela a cobrança
    } else {
      for (const p of await listSubscriptionPayments(gatewayId)) {
        if (PAGO.includes(p.status)) await refundPayment(p.id);
      }
      await deleteSubscription(gatewayId); // também remove as cobranças em aberto
    }
  } catch (err) {
    const detalhe = err instanceof AsaasError ? err.message : "erro de conexão";
    console.error(`[reembolso] Falha na Asaas (usuário ${userId}):`, err);
    return {
      ok: false,
      status: 502,
      erro: `Não foi possível processar o reembolso na Asaas (${detalhe}). Nada foi alterado na sua conta. Tente de novo ou fale com o suporte.`,
    };
  }

  a.status = "cancelada";
  a.canceladaEm = new Date();
  await a.save();
  await UserModel.updateOne({ _id: userId }, { planActive: false, plan: "free", assinaturaStatus: "cancelada" });
  return { ok: true };
}
