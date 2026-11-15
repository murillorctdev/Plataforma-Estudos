export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { ExercicioModel, ExercicioRespostaModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';
import { apiRateLimit } from '@/lib/rateLimit';

/**
 * Respostas já dadas pelo usuário autenticado neste exercício — usado pela
 * tela de resolução pra restaurar o progresso ao reabrir/recarregar a
 * página (sem isso, o exercício "reiniciava" visualmente a cada load, mesmo
 * a resposta já estando salva no banco via /responder).
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown-ip';
    if (!apiRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const auth = req.headers.get('authorization');
    if (!auth?.startsWith('Bearer ')) {
      // Visitante anônimo não tem progresso salvo — não é erro, só nada a restaurar.
      return NextResponse.json({ respostas: [] });
    }
    const payload = verifyToken(auth.slice(7));
    if (!payload) {
      return NextResponse.json({ respostas: [] });
    }

    const { id } = await params;
    await connectDB();

    const respostas = await ExercicioRespostaModel.find({
      user_id: payload.id,
      exercicio_id: id,
    })
      .select('questaoIndex alternativaMarcada correta')
      .lean();

    // Inclui o gabarito só das questões que o usuário JÁ respondeu — mesma
    // regra de segurança do /responder (ele só revela a resposta depois de
    // o aluno enviar a dele). Sem isso, reabrir a página mostraria a
    // pergunta "em branco" de novo mesmo já tendo o resultado salvo.
    const exercicio = await ExercicioModel.findById(id).select('questoes').lean();
    const questoes = (exercicio as any)?.questoes || [];

    return NextResponse.json({
      respostas: respostas.map((r: any) => ({
        questaoIndex: r.questaoIndex,
        alternativaMarcada: r.alternativaMarcada,
        correta: r.correta,
        respostaCorreta: questoes[r.questaoIndex]?.respostaCorreta ?? null,
        explicacao: questoes[r.questaoIndex]?.explicacao ?? null,
      })),
    });
  } catch (err) {
    console.error('[GET /api/exercicios/[id]/respostas]', err);
    return NextResponse.json({ error: 'Erro ao buscar respostas.' }, { status: 500 });
  }
}
