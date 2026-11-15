export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { ConteudoModel, AulaModel, ProgressoModel } from "@/lib/models";
import { verifyToken } from "@/lib/auth";
import { getAreaById, getModulesForArea } from "@/data/areas";
import { calcularEstadoArea, calcularEstadoModulo, calcularPercentualArea, calcularPercentualModulo } from "@/lib/dominio";

/**
 * Tela "Módulos da área": lista os módulos de UMA área, na ordem definida
 * em `AreaMetadata.moduleSlugs`, cada um com seu estado de domínio — sem
 * bloqueio por pré-requisito, todos os módulos ficam sempre acessíveis.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const area = getAreaById(decodeURIComponent(id));
    if (!area) {
      return NextResponse.json({ error: "Área não encontrada." }, { status: 404 });
    }

    await connectDB();

    const modulosDaArea = getModulesForArea(area);
    const categorias = modulosDaArea.map((m) => m.nome);

    const conteudos = await ConteudoModel.find({ categoria: { $in: categorias } })
      .select("_id categoria")
      .lean();
    const conteudoIds = conteudos.map((c: any) => c._id);
    const aulas = await AulaModel.find({ conteudo_id: { $in: conteudoIds } })
      .select("_id conteudo_id")
      .lean();

    const auth = req.headers.get("authorization");
    let userId: string | null = null;
    if (auth?.startsWith("Bearer ")) {
      const payload = verifyToken(auth.slice(7));
      if (payload) userId = payload.id;
    }

    let concluidasSet = new Set<string>();
    if (userId) {
      const progressos = await ProgressoModel.find({
        user_id: userId,
        aula_id: { $in: aulas.map((a: any) => a._id.toString()) },
        concluido: true,
      })
        .select("aula_id")
        .lean();
      concluidasSet = new Set(progressos.map((p: any) => p.aula_id.toString()));
    }

    const porConteudo = new Map<string, { total: number; concluidas: number }>();
    for (const a of aulas as any[]) {
      const key = a.conteudo_id.toString();
      const entry = porConteudo.get(key) || { total: 0, concluidas: 0 };
      entry.total++;
      if (concluidasSet.has(a._id.toString())) entry.concluidas++;
      porConteudo.set(key, entry);
    }

    const porModulo = new Map<string, { total: number; concluidas: number }>();
    for (const c of conteudos as any[]) {
      const stats = porConteudo.get(c._id.toString()) || { total: 0, concluidas: 0 };
      const entry = porModulo.get(c.categoria) || { total: 0, concluidas: 0 };
      entry.total += stats.total;
      entry.concluidas += stats.concluidas;
      porModulo.set(c.categoria, entry);
    }

    const modulosComStats = modulosDaArea.map((m) => {
      const stats = porModulo.get(m.nome) || { total: 0, concluidas: 0 };
      const input = { totalAulas: stats.total, aulasConcluidas: stats.concluidas };
      return {
        slug: m.slug,
        nome: m.nome,
        glyph: m.glyph,
        totalAulas: stats.total,
        aulasConcluidas: stats.concluidas,
        percentual: calcularPercentualModulo(input),
        estado: calcularEstadoModulo(input),
      };
    });

    const percentualArea = calcularPercentualArea(modulosComStats);
    const estadoArea = calcularEstadoArea(modulosComStats.map((m) => m.estado));

    return NextResponse.json({
      area: { id: area.id, titulo: area.titulo, icone: area.icone, percentual: percentualArea, estado: estadoArea },
      modulos: modulosComStats.map((m) => ({
        slug: m.slug,
        nome: m.nome,
        glyph: m.glyph,
        totalAulas: m.totalAulas,
        aulasConcluidas: m.aulasConcluidas,
        percentual: m.percentual,
        estado: m.estado,
      })),
    });
  } catch (err) {
    console.error("[GET /api/areas/:id/modulos]", err);
    return NextResponse.json({ error: "Erro ao buscar módulos da área." }, { status: 500 });
  }
}
