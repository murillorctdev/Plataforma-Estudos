export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { ConteudoModel, ExercicioModel, ExercicioRespostaModel } from "@/lib/models";
import { verifyToken } from "@/lib/auth";
import { AREAS, getModulesForArea } from "@/data/areas";
import {
  calcularAreaMaisFraca,
  calcularFaixa,
  calcularPercentualAcerto,
  calcularPercentualAreaDesempenho,
  calcularPercentualFeito,
} from "@/lib/desempenho";

/**
 * Tela "Mapa de desempenho" (Questões & Simulados): as áreas (mesmas do
 * Mapa de Matérias), cada uma com contagem de tópicos (= módulos), % de
 * acerto (média ponderada pelas questões respondidas) e faixa de cor, mais
 * o % de acerto geral da plataforma e a área mais fraca ("Reforce aqui").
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

    // exercicio_id -> categoria (nome do módulo), via Exercicio.conteudo_id -> Conteudo.categoria
    const exercicios = await ExercicioModel.find({}).select("_id conteudo_id questoes._id").lean();
    const conteudoIds = [...new Set(exercicios.map((e: any) => e.conteudo_id.toString()))];
    const conteudos = await ConteudoModel.find({ _id: { $in: conteudoIds } })
      .select("_id categoria")
      .lean();
    const categoriaPorConteudo = new Map<string, string>(
      conteudos.map((c: any) => [c._id.toString(), c.categoria])
    );
    const categoriaPorExercicio = new Map<string, string>();
    // Questões disponíveis por módulo (para o anel de % feito)
    const totalPorModulo = new Map<string, number>();
    for (const ex of exercicios as any[]) {
      const cat = categoriaPorConteudo.get(ex.conteudo_id.toString());
      if (!cat) continue;
      categoriaPorExercicio.set(ex._id.toString(), cat);
      totalPorModulo.set(cat, (totalPorModulo.get(cat) || 0) + (ex.questoes?.length || 0));
    }

    // categoria (módulo) -> {questoesRespondidas, acertos}, só do usuário logado
    const porModulo = new Map<string, { questoesRespondidas: number; acertos: number }>();
    if (userId) {
      const respostas = await ExercicioRespostaModel.find({ user_id: userId })
        .select("exercicio_id correta")
        .lean();
      for (const r of respostas as any[]) {
        const cat = categoriaPorExercicio.get(r.exercicio_id.toString());
        if (!cat) continue;
        const entry = porModulo.get(cat) || { questoesRespondidas: 0, acertos: 0 };
        entry.questoesRespondidas++;
        if (r.correta) entry.acertos++;
        porModulo.set(cat, entry);
      }
    }

    let totalRespondidasPlataforma = 0;
    let totalAcertosPlataforma = 0;
    let totalQuestoesPlataforma = 0;

    const areasResp = AREAS.map((area) => {
      const modulosDaArea = getModulesForArea(area);
      const topicosComStats = modulosDaArea.map((m) => {
        const stats = porModulo.get(m.nome) || { questoesRespondidas: 0, acertos: 0 };
        totalRespondidasPlataforma += stats.questoesRespondidas;
        totalAcertosPlataforma += stats.acertos;
        return stats;
      });

      const percentual = calcularPercentualAreaDesempenho(topicosComStats);
      const questoesRespondidas = topicosComStats.reduce((s, t) => s + t.questoesRespondidas, 0);
      const acertos = topicosComStats.reduce((s, t) => s + t.acertos, 0);
      const faixa = calcularFaixa({ questoesRespondidas, acertos });
      const totalQuestoes = modulosDaArea.reduce((s, m) => s + (totalPorModulo.get(m.nome) || 0), 0);
      totalQuestoesPlataforma += totalQuestoes;

      return {
        id: area.id,
        titulo: area.titulo,
        icone: area.icone,
        topicoCount: modulosDaArea.length,
        questoesRespondidas,
        acertos,
        percentual,
        faixa,
        totalQuestoes,
        percentualFeito: calcularPercentualFeito(questoesRespondidas, totalQuestoes),
      };
    });

    const areaMaisFraca = calcularAreaMaisFraca(areasResp);

    return NextResponse.json({
      areas: areasResp.map(({ acertos, ...resto }) => resto),
      areaMaisFracaId: areaMaisFraca?.id ?? null,
      geral: {
        questoesRespondidas: totalRespondidasPlataforma,
        totalQuestoes: totalQuestoesPlataforma,
        percentualFeito: calcularPercentualFeito(totalRespondidasPlataforma, totalQuestoesPlataforma),
        percentual: calcularPercentualAcerto({
          questoesRespondidas: totalRespondidasPlataforma,
          acertos: totalAcertosPlataforma,
        }),
      },
    });
  } catch (err) {
    console.error("[GET /api/desempenho]", err);
    return NextResponse.json({ error: "Erro ao buscar desempenho." }, { status: 500 });
  }
}
