import { UserModel, AssinaturaModel } from "./models";
import { pagamentoVencido } from "./acessoPremium";

/**
 * Encerra o acesso pago de quem passou da validade (anual depois de 1 ano, mensal sem renovação).
 * Se a renovação for paga depois, o webhook do Asaas (PAYMENT_CONFIRMED) libera o acesso de novo.
 */
async function encerrar(user: any) {
  user.planActive = false;
  user.plan = "free";
  user.assinaturaStatus = "expirada";
  await user.save();
  await AssinaturaModel.updateMany({ user_id: user._id, status: "ativa" }, { status: "expirada" });
}

/** Confere um usuário já carregado (documento Mongoose). Retorna true se o acesso foi encerrado agora. */
export async function expirarSeVencido(user: any): Promise<boolean> {
  if (!user || !pagamentoVencido(user)) return false;
  await encerrar(user);
  return true;
}

/** Varre todos os pagamentos ativos e encerra os vencidos. Usado pelo cron diário. */
export async function expirarVencidas(): Promise<number> {
  const candidatos = await UserModel.find({ planActive: true, planExpiresAt: { $ne: null, $lt: new Date() } });
  let encerrados = 0;
  for (const user of candidatos) {
    if (pagamentoVencido(user)) {
      await encerrar(user);
      encerrados++;
    }
  }
  return encerrados;
}
