export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { ConteudoModel, ExercicioModel, ExercicioRespostaModel } from "@/lib/models";
import { verifyToken } from "@/lib/auth";
import { getAreaById, getModulesForArea } from "@/data/areas";
import {
  calcularFaixa,
  calcularPercentualAcerto,
  calcularPercentualAreaDesempenho,
  calcularPercentualFeito,
} from "@/lib/desempenho";

/**
 * Tela "Questões da área": lista os tópicos (= módulos) de UMA área, cada um
 * com seu % de acerto — sem ordem obrigatória nem bloqueio, questão não tem
 * pré-requisito.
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
    const categoriaPorConteudo = new Map<string, string>(
      conteudos.map((c: any) => [c._id.toString(), c.categoria])
    );

    const exercicios = await ExercicioModel.find({ conteudo_id: { $in: conteudoIds } })
      .select("_id conteudo_id questoes")
      .lean();
    const categoriaPorExercicio = new Map<string, string>();
    const exercicioIdsDaArea: string[] = [];
    // Total de questões CADASTRADAS por categoria (independente de quem já
    // respondeu) — sem isso, um tópico com questões nunca praticadas fica
    // indistinguível de um tópico que ainda não tem nenhuma questão.
    const totalDisponivelPorModulo = new Map<string, number>();
    for (const ex of exercicios as any[]) {
      const cat = categoriaPorConteudo.get(ex.conteudo_id.toString());
      if (cat) {
        categoriaPorExercicio.set(ex._id.toString(), cat);
        exercicioIdsDaArea.push(ex._id.toString());
        totalDisponivelPorModulo.set(
          cat,
          (totalDisponivelPorModulo.get(cat) || 0) + (ex.questoes?.length || 0)
        );
      }
    }

    const auth = req.headers.get("authorization");
    let userId: string | null = null;
    if (auth?.startsWith("Bearer ")) {
      const payload = verifyToken(auth.slice(7));
      if (payload) userId = payload.id;
    }

    const porModulo = new Map<string, { questoesRespondidas: number; acertos: number }>();
    if (userId) {
      const respostas = await ExercicioRespostaModel.find({
        user_id: userId,
        exercicio_id: { $in: exercicioIdsDaArea },
      })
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

    const topicos = modulosDaArea.map((m) => {
      const stats = porModulo.get(m.nome) || { questoesRespondidas: 0, acertos: 0 };
      return {
        slug: m.slug,
        nome: m.nome,
        glyph: m.glyph,
        questoesRespondidas: stats.questoesRespondidas,
        acertos: stats.acertos,
        percentual: calcularPercentualAcerto(stats),
        faixa: calcularFaixa(stats),
        totalQuestoesDisponiveis: totalDisponivelPorModulo.get(m.nome) || 0,
        percentualFeito: calcularPercentualFeito(stats.questoesRespondidas, totalDisponivelPorModulo.get(m.nome) || 0),
      };
    });
    const totalQuestoesArea = topicos.reduce((s, t) => s + t.totalQuestoesDisponiveis, 0);

    const percentualArea = calcularPercentualAreaDesempenho(topicos);
    const questoesRespondidasArea = topicos.reduce((s, t) => s + t.questoesRespondidas, 0);
    const acertosArea = topicos.reduce((s, t) => s + t.acertos, 0);
    const faixaArea = calcularFaixa({ questoesRespondidas: questoesRespondidasArea, acertos: acertosArea });

    return NextResponse.json({
      area: {
        id: area.id,
        titulo: area.titulo,
        icone: area.icone,
        percentual: percentualArea,
        questoesRespondidas: questoesRespondidasArea,
        faixa: faixaArea,
        totalQuestoes: totalQuestoesArea,
        percentualFeito: calcularPercentualFeito(questoesRespondidasArea, totalQuestoesArea),
      },
      topicos,
    });
  } catch (err) {
    console.error("[GET /api/desempenho/areas/:id]", err);
    return NextResponse.json({ error: "Erro ao buscar tópicos da área." }, { status: 500 });
  }
}
