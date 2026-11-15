export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { isValidId } from '@/lib/db/ids';
import { connectDB } from "@/lib/database";
import { ExercicioModel, ExercicioRespostaModel } from "@/lib/models";
import { apiRateLimit } from "@/lib/rateLimit";
import { exercicioEhPremium, requisicaoTemPremium } from "@/lib/acessoExercicio";
import { itensDoCaderno, separarLegenda, userIdDaRequisicao } from "@/lib/caderno";

const N_MAXIMO = 20;

/**
 * Sessão para refazer o caderno, no mesmo formato da sessão mista (a resposta continua passando
 * por /api/exercicios/[id]/responder). ?exercicioId=&q= refaz uma questão; ?area=&n= refaz várias.
 */
export async function GET(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown-ip";
    if (!apiRateLimit(ip)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

    const userId = userIdDaRequisicao(req);
    if (!userId) return NextResponse.json({ error: "Faça login para refazer seu caderno." }, { status: 401 });

    const sp = req.nextUrl.searchParams;
    await connectDB();

    let alvos: { exercicioId: string; questaoIndex: number }[];
    const exercicioId = sp.get("exercicioId");
    if (exercicioId) {
      const q = Number(sp.get("q"));
      if (!isValidId(exercicioId) || !Number.isInteger(q) || q < 0) return NextResponse.json({ error: "Questão inválida." }, { status: 400 });
      const respondeu = await ExercicioRespostaModel.exists({ user_id: userId, exercicio_id: exercicioId, questaoIndex: q });
      if (!respondeu) return NextResponse.json({ error: "Questão não está no seu caderno." }, { status: 403 });
      alvos = [{ exercicioId, questaoIndex: q }];
    } else {
      const area = sp.get("area");
      const n = Math.min(N_MAXIMO, Math.max(1, Number(sp.get("n")) || 12));
      const itens = (await itensDoCaderno(req, userId)).filter((i) => !area || i.meta.area.id === area);
      alvos = itens.slice(0, n).map((i) => ({ exercicioId: i.exercicioId, questaoIndex: i.questaoIndex }));
    }

    const exercicios: any[] = await ExercicioModel.find({ _id: { $in: [...new Set(alvos.map((a) => a.exercicioId))] } })
      .select("_id questoes tipoAcesso premium")
      .lean();
    const porId = new Map(exercicios.map((e) => [String(e._id), e]));
    const premium = await requisicaoTemPremium(req);

    const questoes = alvos.flatMap((a) => {
      const ex = porId.get(a.exercicioId);
      const q = ex?.questoes?.[a.questaoIndex];
      if (!ex || !q || (exercicioEhPremium(ex) && !premium)) return [];
      const { legenda, texto } = separarLegenda(q.enunciado);
      return [{
        exercicioId: a.exercicioId,
        questaoIndex: a.questaoIndex,
        enunciado: texto,
        alternativas: q.alternativas,
        imagem: q.imagem || undefined,
        banca: legenda || "sem banca",
      }];
    });

    return NextResponse.json({
      area: { id: "caderno", titulo: "Caderno de erros" },
      questoes,
      aviso: questoes.length ? undefined : "Seu caderno está vazio por aqui. Boa!",
    });
  } catch (err) {
    console.error("[GET /api/exercicios/caderno/sessao]", err);
    return NextResponse.json({ error: "Erro ao montar a sessão." }, { status: 500 });
  }
}
