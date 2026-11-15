/**
 * Lógica de cálculo de domínio — compartilhada pelas 3 telas do Mapa de
 * Matérias (`/api/areas`, `/api/areas/[id]/modulos`, `/api/modulos/[slug]/aulas`)
 * para nunca duplicar a regra em cada rota.
 *
 * Não há bloqueio por pré-requisito entre módulos — todos os módulos de
 * uma área ficam sempre acessíveis, independente do progresso nos
 * anteriores. Só existe o estado de domínio (dominado / em andamento /
 * não iniciado) de cada módulo e da área como um todo.
 */

export type EstadoDominio = "dominado" | "andamento" | "nao_iniciado";

export interface ModuloProgressoInput {
  slug: string;
  totalAulas: number;
  aulasConcluidas: number;
}

export function calcularPercentualModulo(input: Pick<ModuloProgressoInput, "totalAulas" | "aulasConcluidas">): number {
  if (input.totalAulas <= 0) return 0;
  return Math.round((input.aulasConcluidas / input.totalAulas) * 100);
}

/**
 * NOTA: a spec original define "dominado" como 100% das aulas + quiz(zes)
 * concluídos. Não há hoje, no banco, nenhum registro de "o usuário
 * completou este quiz" (só existe conclusão de AULA via ProgressoModel;
 * Exercicio não tem um equivalente) — então por ora "dominado" considera
 * só as aulas. Os quizzes aparecem normalmente na tela (dado real, vindo
 * de ExercicioModel), só não afetam o estado de domínio ainda. Ligar isso
 * de verdade exige persistir conclusão de exercício — o mesmo gap já
 * identificado antes para "retomar exercício de onde parou".
 */
export function calcularEstadoModulo(
  input: Pick<ModuloProgressoInput, "totalAulas" | "aulasConcluidas">
): EstadoDominio {
  if (input.totalAulas <= 0) return "nao_iniciado";
  if (input.aulasConcluidas >= input.totalAulas) return "dominado";
  if (input.aulasConcluidas > 0) return "andamento";
  return "nao_iniciado";
}

/** Média ponderada pelo número de aulas de cada módulo. */
export function calcularPercentualArea(modulos: Array<{ totalAulas: number; aulasConcluidas: number }>): number {
  const totalAulas = modulos.reduce((s, m) => s + m.totalAulas, 0);
  if (totalAulas === 0) return 0;
  const totalConcluidas = modulos.reduce((s, m) => s + m.aulasConcluidas, 0);
  return Math.round((totalConcluidas / totalAulas) * 100);
}

/** A área só é "dominado" quando TODOS os módulos dela estão dominados. */
export function calcularEstadoArea(estadosModulos: EstadoDominio[]): EstadoDominio {
  if (estadosModulos.length > 0 && estadosModulos.every((e) => e === "dominado")) return "dominado";
  if (estadosModulos.some((e) => e === "andamento" || e === "dominado")) return "andamento";
  return "nao_iniciado";
}

export const ESTADO_LABEL: Record<EstadoDominio, string> = {
  dominado: "dominado",
  andamento: "em andamento",
  nao_iniciado: "não iniciado",
};
