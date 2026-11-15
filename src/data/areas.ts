import { MODULES, type ModuleMetadata } from "./modules";

/**
 * As áreas do "Mapa de Matérias" — agrupam os 18 módulos de `curriculo.ts`
 * por proximidade temática, seguindo os blocos do cronograma do plano de estudos.
 * `moduleSlugs` define apenas a ORDEM DE EXIBIÇÃO dentro da área (ordem de estudo;
 * não há bloqueio por pré-requisito — todo módulo fica sempre acessível).
 */
export type AreaIconKey =
  | "aritmetica"
  | "funcoes"
  | "matrizes"
  | "polinomios"
  | "geometria"
  | "analitica"
  | "trigonometria"
  | "estatistica"
  | "calculo"
  | "algebra";

export interface AreaMetadata {
  id: string;
  titulo: string;
  icone: AreaIconKey;
  /** Ordem de exibição dentro da área. */
  moduleSlugs: string[];
  /** Selo ao lado do nome (ex.: "além do vestibular"). */
  nota?: string;
}

// Ordem = ordem de estudo, a mesma dos blocos do cronograma do plano (data/cronogramaMestre.ts):
// base → combinatória/probabilidade/estatística → funções → geometria → trigonometria →
// analítica → matrizes → complexos/polinômios (que usam trigonometria) → cálculo.
export const AREAS: AreaMetadata[] = [
  {
    id: "aritmetica-e-fundamentos",
    titulo: "Fundamentos",
    icone: "aritmetica",
    moduleSlugs: ["fundamentos", "conjuntos-e-numeros", "algebra"],
  },
  {
    id: "estatistica-e-probabilidade",
    titulo: "Combinatória, Probabilidade e Estatística",
    icone: "estatistica",
    moduleSlugs: ["analise-combinatoria", "estatistica-e-probabilidade"],
  },
  {
    id: "funcoes",
    titulo: "Funções",
    icone: "funcoes",
    moduleSlugs: ["relacoes-e-introducao-as-funcoes", "funcoes-elementares", "funcao-exponencial-e-logaritmica", "sequencias-e-progressoes"],
  },
  {
    id: "geometria",
    titulo: "Geometria Plana e Espacial",
    icone: "geometria",
    moduleSlugs: ["geometria-plana", "geometria-espacial"],
  },
  {
    id: "trigonometria",
    titulo: "Trigonometria",
    icone: "trigonometria",
    moduleSlugs: ["trigonometria"],
  },
  {
    id: "geometria-analitica",
    titulo: "Geometria Analítica",
    icone: "analitica",
    moduleSlugs: ["geometria-analitica"],
  },
  {
    id: "matrizes-e-sistemas",
    titulo: "Matrizes e Sistemas",
    icone: "matrizes",
    moduleSlugs: ["matrizes-e-determinantes", "sistemas-lineares"],
  },
  {
    id: "complexos-e-polinomios",
    titulo: "Complexos e Polinômios",
    icone: "polinomios",
    moduleSlugs: ["numeros-complexos", "polinomios-e-equacoes"],
  },
  {
    id: "calculo",
    titulo: "Cálculo",
    icone: "calculo",
    moduleSlugs: ["calculo"],
    nota: "além do vestibular",
  },
];

/** Ids de áreas que deixaram de existir → área que ficou com o conteúdo (links antigos continuam abrindo). */
const IDS_ANTIGOS: Record<string, string> = { "conjuntos-e-algebra": "funcoes" };

export function getAreaById(id: string): AreaMetadata | undefined {
  if (!id) return undefined;
  const s = id.trim().toLowerCase();
  return AREAS.find((a) => a.id === (IDS_ANTIGOS[s] || s));
}

export function getAreaByModuleSlug(slug: string): AreaMetadata | undefined {
  if (!slug) return undefined;
  const s = slug.trim().toLowerCase();
  return AREAS.find((a) => a.moduleSlugs.includes(s));
}

/** Módulos da área, já resolvidos e na ordem de exibição. */
export function getModulesForArea(area: AreaMetadata): ModuleMetadata[] {
  return area.moduleSlugs
    .map((slug) => MODULES.find((m) => m.slug === slug))
    .filter((m): m is ModuleMetadata => !!m);
}
