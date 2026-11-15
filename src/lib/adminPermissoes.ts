/**
 * Cargos e permissões do painel admin. Sem imports de servidor: o mesmo arquivo
 * serve ao menu (esconde o que o cargo não vê) e às rotas da API (barram de verdade).
 */
export const CARGOS = ["dono", "financeiro", "conteudo", "suporte", "leitura"] as const;
export type Cargo = (typeof CARGOS)[number];

export const AREAS = ["visao", "alunos", "financeiro", "conteudo", "simulados", "avisos", "equipe"] as const;
export type Area = (typeof AREAS)[number];

/** t = ver e alterar · v = só ver · n = sem acesso */
export type Nivel = "t" | "v" | "n";

export const ROTULO_CARGO: Record<Cargo, string> = {
  dono: "Dono",
  financeiro: "Financeiro",
  conteudo: "Conteúdo",
  suporte: "Suporte",
  leitura: "Leitura",
};

export const ROTULO_AREA: Record<Area, string> = {
  visao: "Visão geral",
  alunos: "Alunos",
  financeiro: "Financeiro e reembolsos",
  conteudo: "Aulas e exercícios",
  simulados: "Simulados",
  avisos: "Avisos e reviews",
  equipe: "Equipe e segurança",
};

// Ordem das colunas: dono, financeiro, conteudo, suporte, leitura
const MATRIZ: Record<Area, Nivel[]> = {
  visao: ["t", "t", "t", "t", "v"],
  alunos: ["t", "v", "n", "t", "v"],
  financeiro: ["t", "t", "n", "n", "n"],
  conteudo: ["t", "n", "t", "v", "v"],
  simulados: ["t", "n", "t", "v", "v"],
  avisos: ["t", "n", "v", "t", "v"],
  equipe: ["t", "n", "n", "n", "n"],
};

export function nivelDo(cargo: string | undefined | null, area: Area): Nivel {
  const i = CARGOS.indexOf(cargo as Cargo);
  return i < 0 ? "n" : MATRIZ[area][i];
}

export const permissoesDoCargo = (cargo: string): Record<Area, Nivel> =>
  Object.fromEntries(AREAS.map((a) => [a, nivelDo(cargo, a)])) as Record<Area, Nivel>;

export const linhasDaMatriz = () => AREAS.map((a) => ({ area: a, rotulo: ROTULO_AREA[a], niveis: MATRIZ[a] }));

export const SENHA_MIN = 10;

/** Regras da senha da equipe: 10+ caracteres, com letra e número. */
export function validarSenha(senha: string): string | null {
  if (typeof senha !== "string" || senha.length < SENHA_MIN) return `A senha precisa ter pelo menos ${SENHA_MIN} caracteres.`;
  if (senha.length > 128) return "Senha longa demais.";
  if (!/[A-Za-zÀ-ÿ]/.test(senha) || !/\d/.test(senha)) return "Use letras e números na senha.";
  return null;
}
