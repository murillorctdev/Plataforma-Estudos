export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { ExercicioModel } from '@/lib/models';
import { apiRateLimit } from '@/lib/rateLimit';
import { exercicioEhPremium, requisicaoTemPremium, respostaPremiumNecessario } from '@/lib/acessoExercicio';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown-ip';
    if (!apiRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const { id } = await params;
    await connectDB();
    const exercicio = await ExercicioModel.findById(id)
      .select('-questoes.respostaCorreta -questoes.explicacao')
      .populate('conteudo_id', 'nome categoria icone')
      .lean();

    if (!exercicio) {
      return NextResponse.json({ error: 'Exercício não encontrado' }, { status: 404 });
    }

    // Premium: só entrega as questões para quem tem acesso (a tela mostra o bloqueio com esses dados)
    if (exercicioEhPremium(exercicio as any) && !(await requisicaoTemPremium(req))) {
      const ex = exercicio as any;
      return respostaPremiumNecessario({
        titulo: ex.titulo,
        conteudo: ex.conteudo_id ? { nome: ex.conteudo_id.nome, categoria: ex.conteudo_id.categoria } : null,
        totalQuestoes: (ex.questoes || []).length,
      });
    }

    // Garante que o campo dificuldade exista para questões legadas (ignorado pelo lean())
    if ((exercicio as any).questoes && Array.isArray((exercicio as any).questoes)) {
      (exercicio as any).questoes = (exercicio as any).questoes.map((q: any) => ({
        ...q,
        dificuldade: q.dificuldade || 'Fácil'
      }));
    }

    return NextResponse.json(exercicio);
  } catch (err) {
    return NextResponse.json({ error: 'Erro ao buscar exercício' }, { status: 500 });
  }
}
