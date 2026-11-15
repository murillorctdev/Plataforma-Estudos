import { AREAS } from "@/data/areas";

export type TipoItem = "aula" | "exercicio" | "simulado" | "revisao" | "correcao" | "producao";

export interface ItemPlanoUI {
  key: string;
  tipo: TipoItem;
  refId: string;
  titulo: string;
  subtitulo: string;
  area: string | null;
  moduloSlug: string | null;
  conteudoId?: string;
  ordem?: number;
  minutos: number;
  quantidade?: number;
  dia: string;
  feito: boolean;
  /** Número do dia no cronograma (1, 2, 3…) e o tópico do cronograma mestre. */
  diaNumero?: number;
  topico?: number;
  topicoTitulo?: string;
  opcional?: boolean;
  aprofundamento?: boolean;
  emProducao?: boolean;
}

/** Conta no progresso (e como pendente): só o obrigatório que já existe no site. */
export const contaNoProgresso = (i: ItemPlanoUI) => !i.opcional && !i.aprofundamento && !i.emProducao;

export interface SemanaPlanoUI {
  numero: number;
  inicio: string;
  fim: string;
  final: boolean;
  itens: ItemPlanoUI[];
}

export interface PlanoUI {
  vestibulares: string[];
  nomes: string[];
  perfis: string[];
  dataProva: string;
  horasSemana: number;
  diasSemana: number[];
  aulasNoPlano: number;
  aulasTotal: number;
  foraDoPlano: { conteudo: string; area: string; aulas: number }[];
  semanas: SemanaPlanoUI[];
}

export interface RespostaPlano {
  plano: PlanoUI | null;
  hoje: string;
  semanaAtual: number;
}

export async function buscarPlano(token: string): Promise<RespostaPlano | null> {
  const res = await fetch("/api/plano", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) return null;
  return res.json();
}

export interface ExercicioDoConteudo { exercicioId: string; total: number }

/** Exercício (id + nº de questões) de cada conteúdo do currículo — para o botão "Praticar" de cada tema do plano. */
export async function buscarExerciciosPorConteudo(token: string | null): Promise<Map<string, ExercicioDoConteudo>> {
  const mapa = new Map<string, ExercicioDoConteudo>();
  try {
    const res = await fetch("/api/exercicios", token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
    if (!res.ok) return mapa;
    const lista = await res.json();
    if (!Array.isArray(lista)) return mapa;
    for (const ex of lista) {
      const conteudoId = typeof ex.conteudo_id === "object" ? ex.conteudo_id?._id : ex.conteudo_id;
      if (!conteudoId) continue;
      const total = Array.isArray(ex.questoes) ? ex.questoes.length : 0;
      const atual = mapa.get(conteudoId);
      // Se o conteúdo tiver mais de um exercício, soma as questões e fica com o primeiro id
      mapa.set(conteudoId, atual ? { exercicioId: atual.exercicioId, total: atual.total + total } : { exercicioId: String(ex._id), total });
    }
  } catch {
    // Sem a lista, os botões de "Praticar" simplesmente não aparecem
  }
  return mapa;
}

const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const DIA_CURTO = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const DIA_LONGO = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const DIA_TITULO = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
/** Ordem de exibição dos dias (segunda primeiro), em valores de getDay(). */
export const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];
/** Dias de estudo quando o aluno não escolhe: segunda a sexta. */
export const DIAS_PADRAO = [1, 2, 3, 4, 5];

const partes = (iso: string) => iso.split("-").map(Number);
export const fmtDia = (iso: string) => { const [, m, d] = partes(iso); return `${d} ${MES[m - 1]}`; };
export const diaDaSemana = (iso: string) => { const [y, m, d] = partes(iso); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
export const somarDias = (iso: string, n: number) => { const [y, m, d] = partes(iso); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
export const diasEntre = (a: string, b: string) => {
  const [y1, m1, d1] = partes(a), [y2, m2, d2] = partes(b);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
};

/** Move itens do plano para outro dia (pular dia / desfazer). */
export async function moverItens(token: string, movimentos: { keys: string[]; para: string }[]): Promise<string | null> {
  const res = await fetch("/api/plano", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ movimentos }),
  });
  if (res.ok) return null;
  const data = await res.json().catch(() => ({}));
  return data.error || "Não foi possível mover os itens.";
}

export function duracao(min: number): string {
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return h ? (m ? `${h}h ${m} min` : `${h}h`) : `${m} min`;
}

/** Link do item (null para o que ainda está em produção). */
export function hrefDoItem(it: ItemPlanoUI): string | null {
  if (it.tipo === "aula") return `/cursos/${it.moduloSlug}/${it.conteudoId}?aula=${it.ordem}`;
  if (it.tipo === "exercicio") return `/exercicios/${it.moduloSlug}/${it.refId}`;
  if (it.tipo === "simulado") return `/exercicios/simulados/${it.refId}`;
  if ((it.tipo === "revisao" || it.tipo === "correcao") && !it.emProducao) return `/cursos/plano/revisao?key=${encodeURIComponent(it.key)}`;
  return null;
}

export const AREA_INFO: Record<string, { nome: string; curto: string; cor: string; icone: (typeof AREAS)[number]["icone"] }> = {
  "aritmetica-e-fundamentos": { nome: "Fundamentos", curto: "Fundamentos", cor: "var(--pl-a)", icone: "aritmetica" },
  funcoes: { nome: "Funções", curto: "Funções", cor: "var(--pl-b)", icone: "funcoes" },
  "matrizes-e-sistemas": { nome: "Matrizes e Sistemas", curto: "Matrizes", cor: "var(--pl-f)", icone: "matrizes" },
  "complexos-e-polinomios": { nome: "Complexos e Polinômios", curto: "Complexos", cor: "var(--pl-g)", icone: "polinomios" },
  geometria: { nome: "Geometria Plana e Espacial", curto: "Geometria", cor: "var(--pl-c)", icone: "geometria" },
  "geometria-analitica": { nome: "Geometria Analítica", curto: "Analítica", cor: "var(--pl-i)", icone: "analitica" },
  trigonometria: { nome: "Trigonometria", curto: "Trigonometria", cor: "var(--pl-e)", icone: "trigonometria" },
  "estatistica-e-probabilidade": { nome: "Combinatória, Probabilidade e Estatística", curto: "Probabilidade", cor: "var(--pl-d)", icone: "estatistica" },
  calculo: { nome: "Cálculo", curto: "Cálculo", cor: "var(--pl-h)", icone: "calculo" },
};

/** Rótulo "FUVEST e UNICAMP" a partir dos nomes. */
export const juntarNomes = (nomes: string[]) =>
  nomes.length <= 1 ? nomes[0] || "" : `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
