/**
 * src/data/exercicios/vestibulares.ts
 *
 * Questões reais de vestibulares (ENEM, FUVEST, UNICAMP, UNESP, UFPR, UFRGS, UTFPR).
 * Os dados ficam em vestibulares.json (gerado de questoes.json). Cada questão já vem
 * classificada em um conteúdo (submódulo) do currículo (`alvo`) e em um de dois modos:
 *
 *  - "texto": o normal — enunciado e alternativas de verdade (com LaTeX), mais uma
 *    imagem de figura quando a questão precisa de uma (`figura`).
 *  - "imagem": só para os poucos casos em que o enunciado/alternativas não puderam ser
 *    extraídos direito (texto cortado, alternativas que são elas mesmas imagens…) — nesse
 *    caso mostramos a imagem da prova inteira e as alternativas viram só os botões A–E.
 *
 * A resolução comentada de cada questão (com "por que as outras alternativas estão
 * erradas") vira a explicação. Ficam de fora: discursivas (sem gabarito de letra) e
 * questões anuladas.
 */

import type { ExercicioSeed, QuestaoSeed } from "./types";
import dados from "./vestibulares.json";

interface QuestaoVestBase {
  id: string;
  v: string;
  ano: number;
  fase: string;
  n: number;
  gab: "A" | "B" | "C" | "D" | "E";
  exp: string;
  alvo: string;
}
type QuestaoVest =
  | (QuestaoVestBase & { modo: "texto"; enunciado: string; alternativas: Record<string, string>; figura: string | null })
  | (QuestaoVestBase & { modo: "imagem"; img: string });

/** Legenda curta que identifica a prova: "(ENEM 2025 · 2º dia)". */
function legendaProva(q: QuestaoVestBase): string {
  // Só as fases que ajudam a localizar a prova ("2º dia", "1ª fase"…); "Prova objetiva",
  // "Vestibular de Verão 2025" e "Fase única" repetem o que o vestibular e o ano já dizem.
  const fase = /^(\dº dia|\dª fase)/.test(q.fase) ? ` · ${q.fase.replace(/\s*[–-]\s*/g, " · ")}` : "";
  return `(${q.v} ${q.ano}${fase})`;
}

function paraSeed(q: QuestaoVest): QuestaoSeed {
  if (q.modo === "imagem") {
    return {
      slugId: q.id,
      enunciado: `${legendaProva(q)} · Q${q.n}`,
      // Alternativas só com a letra: o texto verdadeiro está na imagem.
      alternativas: { A: "A", B: "B", C: "C", D: "D", E: "E" },
      respostaCorreta: q.gab,
      dificuldade: "Médio",
      explicacao: q.exp,
      imagem: q.img,
    };
  }
  return {
    slugId: q.id,
    enunciado: `${legendaProva(q)} ${q.enunciado}`,
    alternativas: q.alternativas as QuestaoSeed["alternativas"],
    respostaCorreta: q.gab,
    dificuldade: "Médio",
    explicacao: q.exp,
    imagem: q.figura ?? undefined,
  };
}

/** Ordem de exibição das bancas dentro de cada conjunto (a banca de cada questão já vem no enunciado). */
const ORDEM_BANCA = ["ENEM", "FUVEST", "UNICAMP", "UNESP", "UFPR", "UFRGS", "UTFPR"];

/**
 * Um único conjunto de exercícios por conteúdo do currículo, com as questões de TODAS as
 * bancas juntas (nunca um conjunto por banca — isso lotava a tela de conteúdo com dezenas de
 * cartões de 1 ou 2 questões). Ex.: "vest-poliedros" → { moduloNome: "Poliedros", exercicios: [1 conjunto] }.
 */
export function modulosDeVestibulares(): Record<string, { moduloNome: string; exercicios: ExercicioSeed[] }> {
  const porAlvo = new Map<string, QuestaoVest[]>();
  for (const q of dados as QuestaoVest[]) {
    if (!porAlvo.has(q.alvo)) porAlvo.set(q.alvo, []);
    porAlvo.get(q.alvo)!.push(q);
  }
  const slug = (s: string) =>
    "vest-" + s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const saida: Record<string, { moduloNome: string; exercicios: ExercicioSeed[] }> = {};
  for (const [alvo, qs] of porAlvo) {
    qs.sort((a, b) => ORDEM_BANCA.indexOf(a.v) - ORDEM_BANCA.indexOf(b.v) || b.ano - a.ano || a.n - b.n);
    saida[slug(alvo)] = {
      moduloNome: alvo,
      exercicios: [{
        titulo: `${alvo}: Questões de Vestibulares (provas anteriores)`,
        tipoAcesso: "premium" as const,
        questoes: qs.map(paraSeed),
      }],
    };
  }
  return saida;
}
