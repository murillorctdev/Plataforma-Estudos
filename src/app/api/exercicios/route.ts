export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { ExercicioModel } from '@/lib/models';
import { apiRateLimit } from '@/lib/rateLimit';
import { exercicioEhPremium, requisicaoTemPremium } from '@/lib/acessoExercicio';

export async function GET(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown-ip';
    if (!apiRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    await connectDB();
    // Busca todos os exercícios para exibir na aba do aluno
    const exercicios = await ExercicioModel.find()
      .select('-questoes.respostaCorreta -questoes.explicacao')
      .populate('conteudo_id', 'nome categoria icone')
      .sort({ createdAt: -1 })
      .lean();
    const premium = await requisicaoTemPremium(req);
    // Garante fallback de dificuldade nas questões legadas (pois o lean ignora schema defaults).
    // Exercício premium para quem não é premium: as listas só precisam da quantidade e da
    // dificuldade, então o enunciado e as alternativas não saem do servidor.
    const exerciciosFormatados = exercicios.map((ex: any) => {
      if (ex.questoes && Array.isArray(ex.questoes)) {
        const bloqueado = !premium && exercicioEhPremium(ex);
        ex.questoes = ex.questoes.map((q: any) =>
          bloqueado
            ? { dificuldade: q.dificuldade || 'Fácil' }
            : { ...q, dificuldade: q.dificuldade || 'Fácil' }
        );
      }
      return ex;
    });
    
    return NextResponse.json(exerciciosFormatados);
  } catch (err) {
    return NextResponse.json({ error: 'Erro ao buscar exercícios' }, { status: 500 });
  }
}
