export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { ExercicioModel, ExercicioRespostaModel } from "@/lib/models";
import { apiRateLimit } from "@/lib/rateLimit";
import { filtroRecuperadas, itensDoCaderno, separarLegenda, trecho, userIdDaRequisicao } from "@/lib/caderno";

const POR_PAGINA = 15;

/** Lista do Caderno de erros do aluno: resumo, áreas para filtrar e as questões (paginadas). */
export async function GET(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown-ip";
    if (!apiRateLimit(ip)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

    const userId = userIdDaRequisicao(req);
    if (!userId) return NextResponse.json({ error: "Faça login para ver seu caderno." }, { status: 401 });

    const sp = req.nextUrl.searchParams;
    const areaFiltro = sp.get("area");
    const pagina = Math.max(1, Number(sp.get("pagina")) || 1);

    const todos = await itensDoCaderno(req, userId);

    const porArea = new Map<string, { id: string; titulo: string; qtd: number }>();
    todos.forEach((i) => {
      const a = porArea.get(i.meta.area.id) || { ...i.meta.area, qtd: 0 };
      a.qtd++;
      porArea.set(a.id, a);
    });
    const areas = [...porArea.values()].sort((a, b) => b.qtd - a.qtd);

    await connectDB();
    const recuperadas = await ExercicioRespostaModel.countDocuments(filtroRecuperadas(userId));

    const filtrados = areaFiltro ? todos.filter((i) => i.meta.area.id === areaFiltro) : todos;
    const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
    const fatia = filtrados.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

    // Só agora busca o texto das questões da página (evita carregar exercícios inteiros)
    const exercicios: any[] = await ExercicioModel.find({ _id: { $in: [...new Set(fatia.map((i) => i.exercicioId))] } })
      .select("_id questoes.enunciado")
      .lean();
    const enunciados = new Map(exercicios.map((e) => [String(e._id), (e.questoes || []).map((q: any) => q.enunciado as string)]));

    return NextResponse.json({
      resumo: {
        noCaderno: todos.length,
        recuperadas,
        areaMaisErra: areas[0] ? { titulo: areas[0].titulo, qtd: areas[0].qtd } : null,
      },
      areas: areas.map(({ id, titulo, qtd }) => ({ id, titulo, qtd })),
      questoes: fatia.map((i) => {
        const { legenda, texto } = separarLegenda(enunciados.get(i.exercicioId)?.[i.questaoIndex] || "");
        return {
          exercicioId: i.exercicioId,
          questaoIndex: i.questaoIndex,
          banca: legenda,
          area: i.meta.area.titulo,
          conteudo: i.meta.conteudo,
          erros: i.erros,
          quando: i.quando,
          trecho: trecho(texto),
        };
      }),
      total: filtrados.length,
      pagina,
      paginas,
    });
  } catch (err) {
    console.error("[GET /api/exercicios/caderno]", err);
    return NextResponse.json({ error: "Erro ao carregar o caderno." }, { status: 500 });
  }
}
