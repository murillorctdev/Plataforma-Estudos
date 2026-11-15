/**
 * src/data/exercicios/types.ts
 *
 * Tipos compartilhados para o seed de exercícios.
 * Espelha o QuestaoSchema do Mongoose com campos opcionais.
 */

export interface QuestaoSeed {
  /**
   * Identificador único e estável — usado para upsert idempotente.
   * Convenção: "<modulo-slug>-q<numero>" ex: "eq2grau-q01"
   * Se omitido, gerado automaticamente no seed a partir do enunciado.
   */
  slugId?: string;
  /** Texto do enunciado. Suporta LaTeX: $inline$ e $$bloco$$ */
  enunciado: string;
  alternativas: {
    A: string;
    B: string;
    C: string;
    D: string;
    E?: string;
  };
  respostaCorreta: "A" | "B" | "C" | "D" | "E";
  dificuldade?: "Fácil" | "Médio" | "Difícil";
  /** Gabarito comentado — suporta LaTeX */
  explicacao?: string;
  /**
   * Imagem opcional exibida entre o enunciado e as alternativas.
   * Use caminhos relativos à pasta /public (ex: "/exercicios/geometria/fig01.png")
   * ou URLs externas (ex: "https://...").
   */
  imagem?: string;
  imagemEnunciado?: string;
  imagemExplicacao?: string;
}

export interface ExercicioSeed {
  /**
   * Título do conjunto de exercícios (ex: "Equações do 2º Grau: Bhaskara — Nível 1")
   * Usado como identificador de upsert no banco junto com conteudo_id.
   */
  titulo: string;
  tipoAcesso: "free" | "premium";
  questoes: QuestaoSeed[];
}
