export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { isValidId } from '@/lib/db/ids';
import { connectDB } from "@/lib/database";
import { ExercicioModel, ExercicioRespostaModel } from "@/lib/models";
import { apiRateLimit } from "@/lib/rateLimit";
import { exercicioEhPremium, requisicaoTemPremium, respostaPremiumNecessario } from "@/lib/acessoExercicio";
import { userIdDaRequisicao } from "@/lib/caderno";

/** "Ver explicação": resposta certa, o que o aluno marcou e a explicação — só de questões que ele já respondeu. */
export async function GET(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown-ip";
    if (!apiRateLimit(ip)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

    const userId = userIdDaRequisicao(req);
    if (!userId) return NextResponse.json({ error: "Faça login." }, { status: 401 });

    const exercicioId = req.nextUrl.searchParams.get("exercicioId") || "";
    const q = Number(req.nextUrl.searchParams.get("q"));
    if (!isValidId(exercicioId) || !Number.isInteger(q) || q < 0) return NextResponse.json({ error: "Questão inválida." }, { status: 400 });

    await connectDB();
    const resposta: any = await ExercicioRespostaModel.findOne({ user_id: userId, exercicio_id: exercicioId, questaoIndex: q }).select("alternativaMarcada").lean();
    if (!resposta) return NextResponse.json({ error: "Você ainda não respondeu esta questão." }, { status: 403 });

    const ex: any = await ExercicioModel.findById(exercicioId).lean();
    const questao = ex?.questoes?.[q];
    if (!questao) return NextResponse.json({ error: "Questão não encontrada." }, { status: 404 });
    if (exercicioEhPremium(ex) && !(await requisicaoTemPremium(req))) return respostaPremiumNecessario();

    return NextResponse.json({
      alternativas: questao.alternativas,
      respostaCorreta: questao.respostaCorreta,
      alternativaMarcada: resposta.alternativaMarcada,
      explicacao: questao.explicacao || null,
    });
  } catch (err) {
    console.error("[GET /api/exercicios/caderno/detalhe]", err);
    return NextResponse.json({ error: "Erro ao carregar a explicação." }, { status: 500 });
  }
}
