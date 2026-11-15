import {
  UserModel,
  ProgressoModel,
  FeedbackModel,
  AssinaturaModel,
  PaymentModel,
  PasswordResetTokenModel,
  AppNotificationModel,
  NotificationReadModel,
  NotificationDismissedModel,
  ExercicioRespostaModel,
  PlanoEstudoModel,
  SimuladoTentativaModel,
} from "./models";
import { deleteSubscription, listActiveSubscriptions } from "./asaas";

export type ResultadoExclusao =
  | { ok: true; assinaturasCanceladas: number }
  | { ok: false; status: number; erro: string };

/**
 * Exclui a conta de um aluno por completo — usado pelo próprio aluno (Configurações) e pelo admin.
 *
 * 1. Cancela as assinaturas ativas na Asaas. Se não conseguir, NÃO apaga nada
 *    (senão o aluno sumiria do sistema e continuaria sendo cobrado).
 * 2. Apaga o usuário e todos os dados ligados a ele.
 */
export async function excluirContaCompleta(userId: string, origem: "aluno" | "admin"): Promise<ResultadoExclusao> {
  const user = await UserModel.findById(userId);
  if (!user) return { ok: false, status: 404, erro: "Usuário não encontrado." };

  // 1. Assinaturas a cancelar: as registradas aqui e, se não houver registro, as ativas na Asaas
  const assinaturasAtivas = await AssinaturaModel.find({ user_id: userId, status: "ativa" });
  const ids = new Set<string>(assinaturasAtivas.map((s: any) => s.gatewaySubscriptionId).filter(Boolean));

  try {
    if (ids.size === 0 && user.asaasCustomerId && (user.planActive || user.assinaturaStatus === "ativa")) {
      for (const id of await listActiveSubscriptions(user.asaasCustomerId)) ids.add(id);
    }
    for (const id of ids) await deleteSubscription(id); // 404 (já cancelada) conta como sucesso
  } catch (err) {
    console.error(`[excluirConta:${origem}] Falha ao cancelar assinatura na Asaas (usuário ${userId}):`, err);
    return {
      ok: false,
      status: 502,
      erro: "Não foi possível cancelar a assinatura na Asaas. A conta NÃO foi excluída, para evitar cobranças indevidas. Tente de novo em alguns minutos.",
    };
  }

  // 2. Apaga o usuário e tudo o que é dele
  await AssinaturaModel.updateMany({ user_id: userId, status: "ativa" }, { status: "cancelada", canceladaEm: new Date() });
  await UserModel.findByIdAndDelete(userId);
  await Promise.all([
    ProgressoModel.deleteMany({ user_id: userId }),
    FeedbackModel.deleteMany({ user_id: userId }),
    AssinaturaModel.deleteMany({ user_id: userId }),
    PaymentModel.deleteMany({ user_id: userId }),
    ExercicioRespostaModel.deleteMany({ user_id: userId }),
    PlanoEstudoModel.deleteMany({ user_id: userId }),
    SimuladoTentativaModel.deleteMany({ user_id: userId }),
    PasswordResetTokenModel.deleteMany({ userId }),
    NotificationReadModel.deleteMany({ userId }),
    NotificationDismissedModel.deleteMany({ userId }),
    AppNotificationModel.deleteMany({ targetUserId: userId }),
  ]);

  return { ok: true, assinaturasCanceladas: ids.size };
}
