export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { ExercicioModel, ExercicioRespostaModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';
import { apiRateLimit } from '@/lib/rateLimit';
import { exercicioEhPremium, requisicaoTemPremium, respostaPremiumNecessario } from '@/lib/acessoExercicio';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown-ip';
    if (!apiRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const { id } = await params;
    const body = await req.json();
    const { questaoIndex, alternativa } = body;

    if (typeof questaoIndex !== 'number' || typeof alternativa !== 'string') {
      return NextResponse.json({ error: 'Parâmetros inválidos.' }, { status: 400 });
    }

    await connectDB();
    const exercicio = await ExercicioModel.findById(id).lean() as any;

    if (!exercicio) {
      return NextResponse.json({ error: 'Exercício não encontrado' }, { status: 404 });
    }

    if (exercicioEhPremium(exercicio) && !(await requisicaoTemPremium(req))) {
      return respostaPremiumNecessario();
    }

    const questoes = exercicio.questoes || [];
    const questao = questoes[questaoIndex];

    if (!questao) {
      return NextResponse.json({ error: 'Questão não encontrada' }, { status: 404 });
    }

    const acerto = alternativa === questao.respostaCorreta;

    // Persiste a resposta para o "Mapa de desempenho" — só quando o aluno
    // está autenticado (visitante anônimo continua podendo praticar, só não
    // alimenta estatística nenhuma). Upsert por (user, exercício, questão):
    // refazer atualiza o resultado em vez de duplicar linha.
    const auth = req.headers.get('authorization');
    if (auth?.startsWith('Bearer ')) {
      const payload = verifyToken(auth.slice(7));
      if (payload) {
        try {
          // Caderno de erros: conta os erros e os acertos seguidos depois de errar
          const anterior: any = await ExercicioRespostaModel.findOne({ user_id: payload.id, exercicio_id: id, questaoIndex })
            .select('correta erros acertosSeguidos')
            .lean();
          const errosAntes = anterior ? anterior.erros || (anterior.correta === false ? 1 : 0) : 0;
          const seguidosAntes = anterior?.correta ? anterior.acertosSeguidos || 0 : 0;
          await ExercicioRespostaModel.findOneAndUpdate(
            { user_id: payload.id, exercicio_id: id, questaoIndex },
            {
              alternativaMarcada: alternativa,
              correta: acerto,
              erros: acerto ? errosAntes : errosAntes + 1,
              acertosSeguidos: acerto ? seguidosAntes + 1 : 0,
            },
            { upsert: true }
          );
        } catch (persistErr) {
          // Nunca deixa uma falha ao persistir estatística quebrar a
          // verificação da resposta em si — o aluno já viu se acertou.
          console.error('[POST /api/exercicios/[id]/responder] falha ao persistir resposta', persistErr);
        }
      }
    }

    return NextResponse.json({
      acerto,
      respostaCorreta: questao.respostaCorreta,
      explicacao: questao.explicacao || null,
    });
  } catch (err) {
    console.error('[POST /api/exercicios/[id]/responder]', err);
    return NextResponse.json({ error: 'Erro ao processar resposta' }, { status: 500 });
  }
}
