import type { Categoria } from "@/types";
import { CURRICULO } from "./curriculo";

export interface ConteudoSeed {
  nome: string;
  categoria: Categoria;
  descricao: string;
  icone: string;
  totalAulas: number;
  aulasGratuitas: number;
  // Se true, TODAS as aulas são gratuitas — sem login necessário
  totalmenteGratuito?: boolean;
}

/**
 * Fallback estático usado só quando a API `/api/conteudos` falha por
 * completo (ver CoursesPage.tsx) — cada submódulo do currículo
 * (`data/curriculo.ts`) vira uma entrada aqui, na ordem em que aparece.
 * Não é a fonte de verdade do currículo — isso é `data/curriculo.ts`.
 */
export const CONTEUDOS_SEED: ConteudoSeed[] = CURRICULO.flatMap((modulo) =>
  modulo.submodulos.map((sub) => ({
    nome: sub.nome,
    categoria: modulo.nome as Categoria,
    descricao: sub.descricao || modulo.descricao,
    icone: modulo.glyph,
    totalAulas: sub.aulas.length,
    aulasGratuitas: modulo.tipoAcesso === "free" ? sub.aulas.length : 2,
    totalmenteGratuito: modulo.tipoAcesso === "free",
  }))
);

export const CATEGORIAS_ORDER: Categoria[] = CURRICULO.map((m) => m.nome as Categoria);

export const CATEGORIA_CORES: Record<Categoria, string> = {
  "Fundamentos": "#378ADD",
  "Conjuntos e Números": "#5B8DEF",
  "Relações e Introdução às Funções": "#4FA8D8",
  "Funções Elementares": "#3fcf8e",
  "Função Exponencial e Logarítmica": "#2eb87e",
  "Trigonometria": "#f7934f",
  "Sequências e Progressões": "#f7c94f",
  "Matrizes e Determinantes": "#185FA5",
  "Sistemas Lineares": "#0F4C81",
  "Análise Combinatória": "#f74f4f",
  "Estatística e Probabilidade": "#f7c94f",
  "Números Complexos": "#ec4899",
  "Polinômios e Equações": "#a855f7",
  "Geometria Plana": "#f7934f",
  "Geometria Espacial": "#e0763a",
  "Geometria Analítica": "#c9962b",
  "Cálculo": "#a855f7",
  "Álgebra": "#185FA5",
};

export const CATEGORIA_ICONES: Record<Categoria, string> = {
  "Fundamentos": "±",
  "Conjuntos e Números": "∈",
  "Relações e Introdução às Funções": "f→",
  "Funções Elementares": "f(x)",
  "Função Exponencial e Logarítmica": "log",
  "Trigonometria": "sin",
  "Sequências e Progressões": "Σ",
  "Matrizes e Determinantes": "[M]",
  "Sistemas Lineares": "⋮=",
  "Análise Combinatória": "n!",
  "Estatística e Probabilidade": "%",
  "Números Complexos": "ℂ",
  "Polinômios e Equações": "P(x)",
  "Geometria Plana": "△",
  "Geometria Espacial": "◆",
  "Geometria Analítica": "xy",
  "Cálculo": "∫",
  "Álgebra": "x²",
};
