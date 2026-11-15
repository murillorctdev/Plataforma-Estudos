import { NextRequest } from "next/server";
import { connectDB } from "@/lib/database";
import { ConteudoModel, ExercicioModel, ExercicioRespostaModel } from "@/lib/models";
import { verifyToken } from "@/lib/auth";
import { AREAS } from "@/data/areas";
import { CURRICULO } from "@/data/curriculo";
import { exercicioEhPremium, requisicaoTemPremium } from "@/lib/acessoExercicio";

/**
 * Caderno de erros: questões que o aluno errou e ainda não "recuperou".
 * Uma questão entra quando a última resposta está errada, e só sai depois de dois
 * acertos seguidos. Respostas antigas (sem histórico) valem como 1 erro.
 */
export const filtroCaderno = (userId: string) => ({
  user_id: String(userId),
  $or: [{ correta: false }, { erros: { $gt: 0 }, acertosSeguidos: { $lt: 2 } }],
});

export const filtroRecuperadas = (userId: string) => ({
  user_id: String(userId),
  correta: true,
  erros: { $gt: 0 },
  acertosSeguidos: { $gte: 2 },
});

export function userIdDaRequisicao(req: NextRequest): string | null {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  const p = verifyToken(auth.slice(7));
  return p?.id ? String(p.id) : null;
}

const areaPorModulo: Record<string, { id: string; titulo: string }> = {};
AREAS.forEach((a) => a.moduleSlugs.forEach((slug) => { areaPorModulo[slug] = { id: a.id, titulo: a.titulo }; }));
const areaPorCategoria: Record<string, { id: string; titulo: string }> = {};
CURRICULO.forEach((m) => { if (areaPorModulo[m.slug]) areaPorCategoria[m.nome] = areaPorModulo[m.slug]; });

export interface MetaExercicio { conteudo: string; area: { id: string; titulo: string }; premium: boolean }

/** Conteúdo, área e se é premium, para cada exercício envolvido (sem carregar as questões). */
export async function metaDosExercicios(ids: string[]): Promise<Map<string, MetaExercicio>> {
  const mapa = new Map<string, MetaExercicio>();
  if (!ids.length) return mapa;
  const exercicios: any[] = await ExercicioModel.find({ _id: { $in: ids } }).select("_id conteudo_id tipoAcesso premium").lean();
  const conteudos: any[] = await ConteudoModel.find({ _id: { $in: exercicios.map((e) => e.conteudo_id) } }).select("_id nome categoria").lean();
  const porId = new Map(conteudos.map((c) => [String(c._id), c]));
  for (const e of exercicios) {
    const c = porId.get(String(e.conteudo_id));
    mapa.set(String(e._id), {
      conteudo: c?.nome || "Exercício",
      area: (c && areaPorCategoria[c.categoria]) || { id: "outros", titulo: "Outros" },
      premium: exercicioEhPremium(e),
    });
  }
  return mapa;
}

/** "(FUVEST 2023 · 1ª fase) texto…" → { legenda: "FUVEST 2023 · 1ª fase", texto: "texto…" } */
export function separarLegenda(enunciado: string): { legenda: string | null; texto: string } {
  const m = /^\s*\(([^)]+)\)\s*/.exec(enunciado || "");
  return m ? { legenda: m[1].trim(), texto: enunciado.slice(m[0].length) } : { legenda: null, texto: enunciado || "" };
}

/** Trecho curto sem cortar uma fórmula no meio (número de $ sempre par). */
export function trecho(texto: string, max = 170): string {
  const limpo = texto.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
  if (limpo.length <= max) return limpo;
  let corte = limpo.slice(0, max);
  const cifroes = (corte.match(/(?<!\\)\$/g) || []).length;
  if (cifroes % 2 === 1) corte = corte.slice(0, corte.lastIndexOf("$"));
  return `${corte.trimEnd()}…`;
}

export interface ItemCaderno {
  exercicioId: string;
  questaoIndex: number;
  erros: number;
  quando: Date;
  meta: MetaExercicio;
}

/** Itens do caderno do aluno (filtrando premium se ele não for), do mais recente ao mais antigo. */
export async function itensDoCaderno(req: NextRequest, userId: string): Promise<ItemCaderno[]> {
  await connectDB();
  const docs: any[] = await ExercicioRespostaModel.find(filtroCaderno(userId))
    .sort({ updatedAt: -1 })
    .limit(1000)
    .select("exercicio_id questaoIndex correta erros updatedAt")
    .lean();
  const meta = await metaDosExercicios([...new Set(docs.map((d) => String(d.exercicio_id)))]);
  const premium = await requisicaoTemPremium(req);
  return docs
    .map((d) => ({
      exercicioId: String(d.exercicio_id),
      questaoIndex: d.questaoIndex,
      erros: d.erros || (d.correta === false ? 1 : 0),
      quando: d.updatedAt,
      meta: meta.get(String(d.exercicio_id)),
    }))
    .filter((i): i is ItemCaderno => !!i.meta && (premium || !i.meta.premium));
}
