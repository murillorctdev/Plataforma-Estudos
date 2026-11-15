export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { SimuladoModel, SimuladoTentativaModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';
import { SIMULADOS_SEED } from '@/data/simulados';
import { apiRateLimit } from '@/lib/rateLimit';

export async function GET(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown-ip';
    if (!apiRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    try {
      await connectDB();

      // Última tentativa de cada simulado — só quando autenticado. Campo
      // puramente aditivo (undefined pra quem não usa), então não quebra
      // nenhum consumidor existente desta rota.
      const auth = req.headers.get('authorization');
      let ultimaTentativaPorSimulado = new Map<string, any>();
      if (auth?.startsWith('Bearer ')) {
        const payload = verifyToken(auth.slice(7));
        if (payload) {
          const tentativas = await SimuladoTentativaModel.find({ user_id: payload.id })
            .sort({ concluidoEm: -1 })
            .select('simulado_id acertos totalQuestoes percentual concluidoEm')
            .lean();
          for (const t of tentativas as any[]) {
            const key = t.simulado_id.toString();
            if (!ultimaTentativaPorSimulado.has(key)) {
              ultimaTentativaPorSimulado.set(key, {
                acertos: t.acertos,
                totalQuestoes: t.totalQuestoes,
                percentual: t.percentual,
                concluidoEm: t.concluidoEm,
              });
            }
          }
        }
      }

      // Tenta buscar no banco de dados
      let simulados = await SimuladoModel.find()
        .select('-questoes.respostaCorreta -questoes.explicacao')
        .sort({ createdAt: -1 })
        .lean();

      // Se o banco estiver vazio, retorna o seed
      if (!simulados || simulados.length === 0) {
        return NextResponse.json(
          SIMULADOS_SEED.map((s) => ({
            _id: s._id,
            titulo: s.titulo,
            descricao: s.descricao,
            tempoLimiteMinutos: s.tempoLimiteMinutos,
            totalQuestoes: s.questoes?.length || s.totalQuestoes || 0,
            premium: s.premium,
            dificuldade: s.dificuldade || 'Médio',
            tags: s.tags || [],
            ultimaTentativa: ultimaTentativaPorSimulado.get(s._id) ?? null,
          }))
        );
      }

      const formatados = simulados.map((s: any) => ({
        _id: String(s._id),
        titulo: s.titulo,
        descricao: s.descricao,
        tempoLimiteMinutos: s.tempoLimiteMinutos || 50,
        totalQuestoes: s.questoes?.length || s.totalQuestoes || 0,
        premium: s.tipoAcesso === 'premium' || s.premium === true,
        dificuldade: s.dificuldade || 'Médio',
        tags: s.tags || [],
        ultimaTentativa: ultimaTentativaPorSimulado.get(String(s._id)) ?? null,
      }));

      return NextResponse.json(formatados);
    } catch (dbErr) {
      console.warn('Banco indisponível, usando seed de simulados:', dbErr);
      return NextResponse.json(
        SIMULADOS_SEED.map((s) => ({
          _id: s._id,
          titulo: s.titulo,
          descricao: s.descricao,
          tempoLimiteMinutos: s.tempoLimiteMinutos,
          totalQuestoes: s.questoes?.length || s.totalQuestoes || 0,
          premium: s.premium,
          dificuldade: s.dificuldade || 'Médio',
          tags: s.tags || [],
        }))
      );
    }
  } catch (err) {
    return NextResponse.json({ error: 'Erro ao buscar simulados' }, { status: 500 });
  }
}
