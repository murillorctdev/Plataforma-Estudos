export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { SimuladoModel } from '@/lib/models';
import { SIMULADOS_SEED } from '@/data/simulados';
import { apiRateLimit } from '@/lib/rateLimit';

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

    // 1. Tenta buscar no Seed primeiro se for ID do seed
    const seedSimulado = SIMULADOS_SEED.find((s) => s._id === id);
    if (seedSimulado) {
      const sanitized = {
        _id: seedSimulado._id,
        titulo: seedSimulado.titulo,
        descricao: seedSimulado.descricao,
        tempoLimiteMinutos: seedSimulado.tempoLimiteMinutos,
        totalQuestoes: seedSimulado.questoes?.length || 0,
        premium: seedSimulado.premium,
        dificuldade: seedSimulado.dificuldade || 'Médio',
        tags: seedSimulado.tags || [],
        questoes: (seedSimulado.questoes || []).map((q, idx) => ({
          _id: q._id || `q_${idx}`,
          slugId: q.slugId || `slug_${idx}`,
          enunciado: q.enunciado,
          alternativas: q.alternativas,
          dificuldade: q.dificuldade || 'Médio',
          imagem: q.imagem || q.imagemEnunciado,
          imagemEnunciado: q.imagemEnunciado,
          // NUNCA retorna respostaCorreta nem explicacao
        })),
      };
      return NextResponse.json(sanitized);
    }

    // 2. Busca no banco de dados
    try {
      await connectDB();
      const simulado: any = await SimuladoModel.findById(id)
        .select('-questoes.respostaCorreta -questoes.explicacao -questoes.imagemExplicacao')
        .lean();

      if (!simulado) {
        return NextResponse.json({ error: 'Simulado não encontrado' }, { status: 404 });
      }

      const formatado = {
        _id: String(simulado._id),
        titulo: simulado.titulo,
        descricao: simulado.descricao,
        tempoLimiteMinutos: simulado.tempoLimiteMinutos || 50,
        totalQuestoes: simulado.questoes?.length || 0,
        premium: simulado.tipoAcesso === 'premium' || simulado.premium === true,
        dificuldade: simulado.dificuldade || 'Médio',
        tags: simulado.tags || [],
        questoes: (simulado.questoes || []).map((q: any, idx: number) => ({
          _id: String(q._id || `q_${idx}`),
          slugId: q.slugId || `slug_${idx}`,
          enunciado: q.enunciado,
          alternativas: q.alternativas,
          dificuldade: q.dificuldade || 'Médio',
          imagem: q.imagem || q.imagemEnunciado,
          imagemEnunciado: q.imagemEnunciado,
        })),
      };

      return NextResponse.json(formatado);
    } catch (dbErr) {
      console.error('Erro ao buscar simulado no banco:', dbErr);
      return NextResponse.json({ error: 'Simulado não encontrado' }, { status: 404 });
    }
  } catch (err) {
    return NextResponse.json({ error: 'Erro ao processar requisição' }, { status: 500 });
  }
}
