/**
 * Vestibulares atendidos pelo Plano de Estudos.
 *
 * Cada um usa os tópicos do cronograma mestre (data/cronogramaMestre.ts)
 * marcados com a sua letra (`banca`).
 *
 * `dataPrevista` é só um ponto de partida para o onboarding: o aluno confere
 * no edital e ajusta. ATUALIZAR A CADA ANO (idealmente migrar para uma
 * tabela editável no painel admin).
 */
import type { Banca } from "./cronogramaMestre";

export type PerfilVestibular = "ENEM" | "FUVEST" | "UNICAMP" | "UNESP" | "UFPR" | "UFRGS" | "UTFPR";

export interface Vestibular {
  id: string;
  nome: string;
  descricao: string;
  perfil: PerfilVestibular;
  /** Letra da banca no cronograma mestre. */
  banca: Banca;
  /** Data prevista da prova de matemática (YYYY-MM-DD). */
  dataPrevista: string;
}

export const VESTIBULARES: Vestibular[] = [
  { id: "enem", nome: "ENEM", descricao: "Nota usada no SISU, Prouni e Fies", perfil: "ENEM", banca: "E", dataPrevista: "2026-11-15" },
  { id: "fuvest", nome: "FUVEST", descricao: "USP · 1ª e 2ª fase", perfil: "FUVEST", banca: "F", dataPrevista: "2026-11-22" },
  { id: "unicamp", nome: "UNICAMP", descricao: "Comvest · 1ª e 2ª fase", perfil: "UNICAMP", banca: "C", dataPrevista: "2026-11-01" },
  { id: "unesp", nome: "UNESP", descricao: "Vunesp · 1ª e 2ª fase", perfil: "UNESP", banca: "N", dataPrevista: "2026-11-08" },
  { id: "ufpr", nome: "UFPR", descricao: "NC-UFPR · 1ª e 2ª fase", perfil: "UFPR", banca: "P", dataPrevista: "2026-11-29" },
  { id: "ufrgs", nome: "UFRGS", descricao: "UFRGS · prova objetiva", perfil: "UFRGS", banca: "G", dataPrevista: "2026-11-28" },
  { id: "utfpr", nome: "UTFPR", descricao: "UTFPR · vestibular próprio", perfil: "UTFPR", banca: "T", dataPrevista: "2026-11-22" },
];

export function getVestibular(id: string): Vestibular | undefined {
  return VESTIBULARES.find((v) => v.id === id);
}
