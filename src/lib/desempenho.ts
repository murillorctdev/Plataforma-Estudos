/**
 * Lógica de cálculo de desempenho — compartilhada pelas 3 telas do "Mapa de
 * Desempenho" (Questões & Simulados: `/api/desempenho`,
 * `/api/desempenho/areas/[id]`) para nunca duplicar a regra em cada rota.
 *
 * Diferente do `lib/dominio.ts` (Aulas): aqui o sinal principal é % DE
 * ACERTO, não % concluído — e não há bloqueio por pré-requisito entre
 * tópicos/módulos. Um tópico pode ter 100% das questões respondidas e
 * continuar com acerto baixo; "concluído" não existe aqui.
 */

export type FaixaDesempenho = "forte" | "medio" | "fraco" | "sem_dados";

export interface DesempenhoInput {
  questoesRespondidas: number;
  acertos: number;
}

/** % de questões feitas: respondidas ÷ questões disponíveis (é o que o anel mostra). */
export function calcularPercentualFeito(respondidas: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((respondidas / total) * 100));
}

export function calcularPercentualAcerto(input: DesempenhoInput): number {
  if (input.questoesRespondidas <= 0) return 0;
  return Math.round((input.acertos / input.questoesRespondidas) * 100);
}

/**
 * Faixa de cor: vermelho (fraco) abaixo de 40%, amarelo/accent (médio) entre
 * 40% e 75%, verde (forte) acima de 75%. Sem nenhuma questão respondida
 * ainda, a faixa é "sem_dados" (cinza) — não é a mesma coisa que "fraco".
 */
export function calcularFaixa(input: DesempenhoInput): FaixaDesempenho {
  if (input.questoesRespondidas <= 0) return "sem_dados";
  const pct = calcularPercentualAcerto(input);
  if (pct < 40) return "fraco";
  if (pct <= 75) return "medio";
  return "forte";
}

/** Média ponderada pelo número de questões respondidas de cada tópico. */
export function calcularPercentualAreaDesempenho(
  topicos: DesempenhoInput[]
): number {
  const totalRespondidas = topicos.reduce((s, t) => s + t.questoesRespondidas, 0);
  if (totalRespondidas === 0) return 0;
  const totalAcertos = topicos.reduce((s, t) => s + t.acertos, 0);
  return Math.round((totalAcertos / totalRespondidas) * 100);
}

/** Mínimo de questões respondidas numa área para ela poder ser sugerida em "Reforce aqui". */
export const MIN_QUESTOES_REFORCO = 3;

/**
 * Área mais fraca ("Reforce aqui"): a de menor % de acerto entre as que
 * precisam de reforço de verdade — pelo menos MIN_QUESTOES_REFORCO questões
 * respondidas e faixa que não seja "forte" (acima de 75% não há o que reforçar).
 * Áreas sem questões respondidas são ignoradas ("não iniciado" não é "fraco").
 * Se nenhuma área precisar de reforço, retorna null e o aviso não aparece.
 */
export function calcularAreaMaisFraca<T extends { id: string } & DesempenhoInput>(
  areas: T[]
): T | null {
  const comDados = areas.filter((a) => a.questoesRespondidas >= MIN_QUESTOES_REFORCO && calcularFaixa(a) !== "forte");
  if (comDados.length === 0) return null;
  return comDados.reduce((pior, atual) =>
    calcularPercentualAcerto(atual) < calcularPercentualAcerto(pior) ? atual : pior
  );
}

export const FAIXA_LABEL: Record<FaixaDesempenho, string> = {
  forte: "forte",
  medio: "médio",
  fraco: "fraco",
  sem_dados: "ainda sem questões respondidas",
};

export const FAIXA_COR_VAR: Record<FaixaDesempenho, string> = {
  forte: "var(--green)",
  medio: "var(--accent)",
  fraco: "var(--fraco)",
  sem_dados: "var(--text-dim)",
};
