/**
 * src/data/exercicios/index.ts
 *
 * Agrega todos os exercícios por módulo e exporta:
 *  - ALL_MODULOS_EXERCICIOS: mapa slug → { moduloNome, exercicios[] }
 *  - SLUG_TO_MODULE_NOME:    mapa slug → nome do módulo (para identificação automática)
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * CONVENÇÃO DE NOMES DE ARQUIVO
 * ─────────────────────────────────────────────────────────────────────────────
 * O nome do arquivo (sem extensão) é o "slug" do módulo.
 * O slug deve ser o kebab-case do campo `nome` em CONTEUDOS_SEED.
 *
 * Exemplos:
 *   "Equações do 2º Grau"   → equacoes-2-grau.ts
 *   "Matemática Básica"     → matematica-basica.ts
 *   "Geometria Plana"       → geometria-plana.ts
 *   "Função Afim"           → funcao-afim.ts
 *
 * Quando você enviar um arquivo de exercícios (ex: "geometria-plana.docx"),
 * o script de seed usa o nome do arquivo para encontrar o módulo automaticamente.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * COMO ADICIONAR UM NOVO MÓDULO:
 *   1. Crie src/data/exercicios/<slug>.ts seguindo o template dos existentes
 *   2. Importe e adicione à lista abaixo
 *   3. Rode POST /api/admin/seed-exercicios para popular o banco
 */

import type { ExercicioSeed } from "./types";
import { modulosDeVestibulares } from "./vestibulares";

// ↑ ADICIONE IMPORTS DE NOVOS MÓDULOS AQUI

export interface ModuloExercicios {
  /** Nome exato do módulo conforme CONTEUDOS_SEED (campo `nome`) */
  moduloNome: string;
  exercicios: ExercicioSeed[];
}

/**
 * Mapa completo: slug-do-arquivo → { moduloNome, exercicios }
 * Chave = nome do arquivo sem extensão (ex: "equacoes-2-grau")
 */
export const ALL_MODULOS_EXERCICIOS: Record<string, ModuloExercicios> = {
  // Questões reais de vestibulares (ENEM, FUVEST, UNICAMP…): um módulo por conteúdo do currículo
  ...modulosDeVestibulares(),
  // ↑ ADICIONE NOVOS MÓDULOS AQUI no formato:
  // "<slug>": { moduloNome: <modulo>.MODULE_NOME, exercicios: <modulo>.exercicios },
};

/**
 * Mapa de slug → nome do módulo para identificação automática.
 * Gerado automaticamente a partir de ALL_MODULOS_EXERCICIOS.
 * Também inclui variações comuns de nomes de arquivo (com e sem acentos, espaços etc.)
 */
export const SLUG_TO_MODULE_NOME: Record<string, string> = Object.fromEntries(
  Object.entries(ALL_MODULOS_EXERCICIOS).map(([slug, mod]) => [slug, mod.moduloNome])
);

/** Lista de todos os slugs conhecidos (para matching de arquivo enviado) */
export const KNOWN_SLUGS = Object.keys(ALL_MODULOS_EXERCICIOS);

/**
 * Tenta identificar o módulo a partir de um nome de arquivo.
 * Ex: "equacoes-2-grau.docx" → "Equações do 2º Grau"
 * Retorna null se não encontrar correspondência.
 */
export function identificarModuloPorArquivo(nomeArquivo: string): string | null {
  // Remove extensão e normaliza
  const slug = nomeArquivo
    .replace(/\.[^.]+$/, "") // remove extensão
    .toLowerCase()
    .trim();

  if (ALL_MODULOS_EXERCICIOS[slug]) {
    return ALL_MODULOS_EXERCICIOS[slug].moduloNome;
  }

  // Tenta match parcial (o arquivo pode ter sufixos como "-nivel1")
  const partial = KNOWN_SLUGS.find((s) => slug.startsWith(s) || slug.includes(s));
  if (partial) {
    return ALL_MODULOS_EXERCICIOS[partial].moduloNome;
  }

  return null;
}

export type { ExercicioSeed };
export type { QuestaoSeed } from "./types";
