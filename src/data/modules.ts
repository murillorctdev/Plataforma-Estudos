import type { Categoria } from "@/types";
import { CONTEUDOS_SEED } from "./conteudos";
import { CURRICULO } from "./curriculo";

export interface ModuleMetadata {
  categoria: Categoria;
  nome: string;
  slug: string;
  tipoAcesso: "free" | "premium";
  glyph: string;
  descricao: string;
}

/**
 * Os 18 módulos de topo exibidos em /cursos — derivados de `data/curriculo.ts`,
 * a fonte única de verdade da grade curricular (módulo -> submódulo -> aula).
 * Cada módulo aqui corresponde 1:1 a um valor do enum `categoria` do
 * `ConteudoSchema` (src/lib/models.ts) — não há mais colapso de categorias
 * granulares em módulos amplos (como havia antes, quando só existiam 6
 * módulos "guarda-chuva").
 */
export const MODULES: ModuleMetadata[] = CURRICULO.map((m) => ({
  categoria: m.nome as Categoria,
  nome: m.nome,
  slug: m.slug,
  tipoAcesso: m.tipoAcesso,
  glyph: m.glyph,
  descricao: m.descricao,
}));

/**
 * Antes, quando o site tinha só 6 módulos "guarda-chuva", era preciso
 * traduzir categorias granulares do banco (ex.: "Trigonometria") para o
 * módulo amplo correspondente (ex.: "Funções"). Agora cada categoria do
 * banco já É um módulo de topo — então essa função é só uma passagem
 * (identity), mantida para não quebrar quem já importa `getBroadModuleCategoria`.
 * @deprecated Não é mais necessária desde a reestruturação em 18 módulos —
 * compare `categoria` diretamente. Mantida como no-op por compatibilidade.
 */
export function getBroadModuleCategoria(categoria: string): string {
  return categoria;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function isModuleSlug(slug: string): boolean {
  if (!slug) return false;
  const s = slug.trim().toLowerCase();
  return MODULES.some((m) => m.slug.toLowerCase() === s);
}

export function getModuleBySlug(slug: string): ModuleMetadata | undefined {
  if (!slug) return undefined;
  const s = slug.trim().toLowerCase();
  return MODULES.find((m) => m.slug.toLowerCase() === s);
}

export function getModuleSlugByCategory(categoria: string): string {
  const mod = MODULES.find(
    (m) => m.categoria.toLowerCase() === categoria.toLowerCase() || m.nome.toLowerCase() === categoria.toLowerCase()
  );
  return mod?.slug || slugify(categoria);
}

export function getModuleSlugByConteudoId(idOrNome: string): string | null {
  if (!idOrNome) return null;
  const normalized = slugify(idOrNome);

  const found = CONTEUDOS_SEED.find((c) => {
    if (c.nome.toLowerCase() === idOrNome.toLowerCase()) return true;
    if (slugify(c.nome) === normalized) return true;
    return false;
  });

  if (found) {
    return getModuleSlugByCategory(found.categoria);
  }

  return null;
}

import { EXERCICIOS_SEED } from "./exercicios";
import { ALL_MODULOS_EXERCICIOS } from "./exercicios/index";

export function getModuleSlugByExerciseId(idOrNomeOrSlug: string): string | null {
  if (!idOrNomeOrSlug) return null;
  const normalized = slugify(idOrNomeOrSlug);
  if (!normalized) return null;

  // 1. Busca em EXERCICIOS_SEED por _id, titulo ou slug do título (comparação estritamente exata)
  const foundEx = EXERCICIOS_SEED.find((ex) => {
    return slugify(ex._id) === normalized || slugify(ex.titulo) === normalized;
  });
  if (foundEx?.conteudo_id) {
    const slug = getModuleSlugByConteudoId(foundEx.conteudo_id);
    if (slug) return slug;
  }

  // 2. Busca em ALL_MODULOS_EXERCICIOS pela chave do arquivo, pelo nome do módulo, ou por exercício interno (comparação estritamente exata)
  for (const [key, mod] of Object.entries(ALL_MODULOS_EXERCICIOS)) {
    if (slugify(key) === normalized || slugify(mod.moduloNome) === normalized) {
      const slug = getModuleSlugByConteudoId(mod.moduloNome);
      if (slug) return slug;
    }

    const inside = mod.exercicios.find((ex) => {
      const exId = (ex as any)._id || (ex as any).id || "";
      return (
        (exId && slugify(exId) === normalized) ||
        (ex.titulo && slugify(ex.titulo) === normalized)
      );
    });
    if (inside) {
      const slug = getModuleSlugByConteudoId(mod.moduloNome);
      if (slug) return slug;
    }
  }

  // 3. Fallback estritamente exato com nome de conteúdo em CONTEUDOS_SEED
  const directConteudo = CONTEUDOS_SEED.find((c) => slugify(c.nome) === normalized);
  if (directConteudo) {
    return getModuleSlugByCategory(directConteudo.categoria);
  }

  // Se os 3 níveis de busca não encontrarem nenhuma correspondência exata, retorna null explicitamente
  return null;
}

/**
 * Verifica se um exercício pertence a um módulo específico.
 * Usa correspondência primária pela categoria do conteúdo e fallback via CONTEUDOS_SEED.
 */
export function exerciseBelongsToModule(
  ex: { categoria?: string; conteudo_id: string; titulo?: string },
  module: ModuleMetadata
): boolean {
  const cat = (ex.categoria || "").trim().toLowerCase();
  const modCat = module.categoria.trim().toLowerCase();
  const modNome = module.nome.trim().toLowerCase();
  const modSlug = module.slug.trim().toLowerCase();

  // 1. Match direto pela categoria
  if (cat && (cat === modCat || cat === modNome || slugify(cat) === modSlug)) {
    return true;
  }

  // 2. Match pelo conteudo_id em CONTEUDOS_SEED (onde conteudo_id é o nome do assunto, ex: "Produtos Notáveis")
  const seed = CONTEUDOS_SEED.find(
    (c) =>
      c.nome.toLowerCase() === ex.conteudo_id.toLowerCase() ||
      slugify(c.nome) === slugify(ex.conteudo_id)
  );
  if (seed) {
    const seedCat = seed.categoria.toLowerCase();
    return seedCat === modCat || seedCat === modNome || slugify(seed.categoria) === modSlug;
  }

  // 3. Match pelo título do exercício (caso contenha o nome de um conteúdo do módulo)
  if (ex.titulo) {
    const seedByTitulo = CONTEUDOS_SEED.find((c) =>
      ex.titulo!.toLowerCase().includes(c.nome.toLowerCase())
    );
    if (seedByTitulo) {
      const seedCat = seedByTitulo.categoria.toLowerCase();
      return seedCat === modCat || seedCat === modNome || slugify(seedByTitulo.categoria) === modSlug;
    }
  }

  return false;
}


