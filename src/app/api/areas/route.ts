export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { ConteudoModel, AulaModel, ProgressoModel } from "@/lib/models";
import { verifyToken } from "@/lib/auth";
import { AREAS, getModulesForArea } from "@/data/areas";
import { calcularEstadoArea, calcularEstadoModulo, calcularPercentualArea } from "@/lib/dominio";

/**
 * Tela "Mapa de matérias": as áreas, cada uma com contagem de módulos,
 * estado de domínio e % de progresso (média ponderada pelos módulos dela),
 * mais o progresso geral da plataforma (aulas concluídas / total).
 */
export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const auth = req.headers.get("authorization");
    let userId: string | null = null;
    if (auth?.startsWith("Bearer ")) {
      const payload = verifyToken(auth.slice(7));
      if (payload) userId = payload.id;
    }

    const conteudos = await ConteudoModel.find({}).select("_id categoria").lean();
    const aulas = await AulaModel.find({}).select("_id conteudo_id").lean();

    let concluidasSet = new Set<string>();
    if (userId) {
      const progressos = await ProgressoModel.find({ user_id: userId, concluido: true })
        .select("aula_id")
        .lean();
      concluidasSet = new Set(progressos.map((p: any) => p.aula_id.toString()));
    }

    // conteudo_id -> {total, concluidas}
    const porConteudo = new Map<string, { total: number; concluidas: number }>();
    for (const a of aulas as any[]) {
      const key = a.conteudo_id.toString();
      const entry = porConteudo.get(key) || { total: 0, concluidas: 0 };
      entry.total++;
      if (concluidasSet.has(a._id.toString())) entry.concluidas++;
      porConteudo.set(key, entry);
    }

    // categoria (nome do módulo) -> {total, concluidas}
    const porModulo = new Map<string, { total: number; concluidas: number }>();
    for (const c of conteudos as any[]) {
      const stats = porConteudo.get(c._id.toString()) || { total: 0, concluidas: 0 };
      const entry = porModulo.get(c.categoria) || { total: 0, concluidas: 0 };
      entry.total += stats.total;
      entry.concluidas += stats.concluidas;
      porModulo.set(c.categoria, entry);
    }

    let totalAulasPlataforma = 0;
    let totalConcluidasPlataforma = 0;

    const areasResp = AREAS.map((area) => {
      const modulosDaArea = getModulesForArea(area);
      const modulosComStats = modulosDaArea.map((m) => {
        const stats = porModulo.get(m.nome) || { total: 0, concluidas: 0 };
        totalAulasPlataforma += stats.total;
        totalConcluidasPlataforma += stats.concluidas;
        return {
          slug: m.slug,
          totalAulas: stats.total,
          aulasConcluidas: stats.concluidas,
          estado: calcularEstadoModulo({ totalAulas: stats.total, aulasConcluidas: stats.concluidas }),
        };
      });

      const percentual = calcularPercentualArea(modulosComStats);
      const estado = calcularEstadoArea(modulosComStats.map((m) => m.estado));

      return {
        id: area.id,
        titulo: area.titulo,
        icone: area.icone,
        nota: area.nota,
        moduloCount: modulosDaArea.length,
        percentual,
        estado,
      };
    });

    return NextResponse.json({
      areas: areasResp,
      progresso: { aulasConcluidas: totalConcluidasPlataforma, totalAulas: totalAulasPlataforma },
    });
  } catch (err) {
    console.error("[GET /api/areas]", err);
    return NextResponse.json({ error: "Erro ao buscar áreas." }, { status: 500 });
  }
}
