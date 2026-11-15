export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { ExercicioModel, PlanoEstudoModel } from "@/lib/models";
import { verifyToken } from "@/lib/auth";
import { exercicioEhPremium, requisicaoTemPremium } from "@/lib/acessoExercicio";
import { respostasDasRevisoes, type ItemPlano, type QuestaoRef, type SemanaPlano } from "@/lib/planoEstudo";

/**
 * Questões de um dia de revisão do plano (?key=<item.key>).
 * - revisão: as questões escolhidas na geração do plano;
 * - correção: só as da revisão geral que o aluno errou.
 * As respostas passam pelo /api/exercicios/[id]/responder de sempre.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = req.headers.get("authorization");
    const payload = auth?.startsWith("Bearer ") ? verifyToken(auth.slice(7)) : null;
    if (!payload?.id) return NextResponse.json({ error: "Faça login para ver sua revisão." }, { status: 401 });
    const key = req.nextUrl.searchParams.get("key") || "";

    await connectDB();
    const plano: any = await PlanoEstudoModel.findOne({ user_id: payload.id }).lean();
    if (!plano) return NextResponse.json({ error: "Você ainda não tem um plano." }, { status: 404 });
    const itens = (plano.semanas as SemanaPlano[]).flatMap((s) => s.itens);
    const item = itens.find((i) => i.key === key);
    if (!item || (item.tipo !== "revisao" && item.tipo !== "correcao")) {
      return NextResponse.json({ error: "Revisão não encontrada no seu plano." }, { status: 404 });
    }

    let refs: QuestaoRef[] = item.questoes || [];
    let aviso = "";
    if (item.tipo === "correcao") {
      const rev: ItemPlano | undefined = itens.find((i) => i.key === item.revisaoDe);
      const respostas = await respostasDasRevisoes(rev ? [rev] : [], String(payload.id), plano.createdAt);
      const todas = rev?.questoes || [];
      const respondidas = todas.filter((q) => respostas.has(`${q.exercicioId}:${q.questaoIndex}`));
      // A correção só abre depois da revisão geral inteira respondida
      refs = respondidas.length < todas.length ? [] : todas.filter((q) => respostas.get(`${q.exercicioId}:${q.questaoIndex}`) === false);
      if (!todas.length) aviso = "A revisão geral ainda não tem questões no site.";
      else if (respondidas.length < todas.length) aviso = `Faça primeiro a revisão geral (${respondidas.length} de ${todas.length} respondidas).`;
      else if (!refs.length) aviso = "Você não errou nenhuma questão da revisão geral. Nada para corrigir!";
    }

    // Enunciados atuais do banco; quem não é premium não recebe questões premium
    const premium = await requisicaoTemPremium(req);
    const exIds = [...new Set(refs.map((q) => q.exercicioId))];
    const exercicios: any[] = exIds.length
      ? await ExercicioModel.find({ _id: { $in: exIds } }).select("_id questoes tipoAcesso premium").lean()
      : [];
    const porId = new Map(exercicios.map((e) => [String(e._id), e]));
    let bloqueadas = 0;
    const questoes = refs.flatMap((r) => {
      const ex = porId.get(r.exercicioId);
      const q = ex?.questoes?.[r.questaoIndex];
      if (!q) return [];
      if (!premium && exercicioEhPremium(ex)) { bloqueadas++; return []; }
      return [{ exercicioId: r.exercicioId, questaoIndex: r.questaoIndex, enunciado: q.enunciado, alternativas: q.alternativas, imagem: q.imagem || undefined, banca: r.banca }];
    });

    return NextResponse.json({
      area: { id: "plano", titulo: item.tipo === "correcao" ? "Correção da revisão geral" : item.titulo },
      questoes,
      aviso,
      exerciciosPremiumBloqueados: bloqueadas,
    });
  } catch (err) {
    console.error("[GET /api/plano/revisao]", err);
    return NextResponse.json({ error: "Erro ao carregar a revisão." }, { status: 500 });
  }
}
