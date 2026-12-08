import { ExercicioRespostaModel, ProgressoModel, SimuladoTentativaModel } from '@/lib/models';

/**
 * Pontos de XP por ação (docs/redesign/prompts-redesign-v2.md, prompt 11).
 * A revisão do dia (30) e o bônus de "Certeza" (questão certa vale 10) entram
 * quando existir a tabela xp_events; aí esta função passa a ler de lá.
 */
export const XP_POR = {
  aulaConcluida: 20,
  questaoCerta: 5,
  simuladoEntregue: 100,
} as const;

export type ContagemXP = {
  aulasConcluidas: number;
  questoesCertas: number;
  simuladosEntregues: number;
};

/** Regra pura: total de XP a partir das contagens. */
export function somarXP({ aulasConcluidas, questoesCertas, simuladosEntregues }: ContagemXP): number {
  return (
    aulasConcluidas * XP_POR.aulaConcluida +
    questoesCertas * XP_POR.questaoCerta +
    simuladosEntregues * XP_POR.simuladoEntregue
  );
}

/**
 * XP do aluno, calculado no servidor a partir das tabelas que já existem:
 * - progressos com concluido = true (uma linha por aula);
 * - exerciciorespostas com correta = true (uma linha por questão; vale a última resposta);
 * - simuladotentativas (a tentativa só é criada quando o simulado é entregue).
 * `userId` deve vir sempre do token verificado, nunca do cliente.
 */
export async function calcularXP(userId: string): Promise<{ xp: number } & ContagemXP> {
  const [aulasConcluidas, questoesCertas, simuladosEntregues] = await Promise.all([
    ProgressoModel.countDocuments({ user_id: userId, concluido: true }),
    ExercicioRespostaModel.countDocuments({ user_id: userId, correta: true }),
    SimuladoTentativaModel.countDocuments({ user_id: userId }),
  ]);
  const contagem = { aulasConcluidas, questoesCertas, simuladosEntregues };
  return { xp: somarXP(contagem), ...contagem };
}
