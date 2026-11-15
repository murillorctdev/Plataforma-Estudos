export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { SimuladoModel, SimuladoTentativaModel, UserModel } from '@/lib/models';
import { SIMULADOS_SEED } from '@/data/simulados';
import { verifyToken } from '@/lib/auth';
import { apiRateLimit } from '@/lib/rateLimit';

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
    const { respostas = {}, tempoGastoSegundos = 0 } = body;

    // Busca o simulado no seed ou no banco de dados
    let simulado: any = SIMULADOS_SEED.find((s) => s._id === id);

    if (!simulado) {
      try {
        await connectDB();
        simulado = await SimuladoModel.findById(id).lean();
      } catch (e) {
        console.error('Erro ao buscar simulado no banco:', e);
      }
    }

    if (!simulado || !simulado.questoes || simulado.questoes.length === 0) {
      return NextResponse.json({ error: 'Simulado não encontrado ou sem questões' }, { status: 404 });
    }

    const totalQuestoes = simulado.questoes.length;
    let acertos = 0;

    const detalhamentoRespostas = simulado.questoes.map((q: any, idx: number) => {
      const marcada = (respostas[idx] || '').trim().toUpperCase();
      const correta = q.respostaCorreta ? q.respostaCorreta.trim().toUpperCase() : '';
      const isCorreta = marcada.length > 0 && marcada === correta;

      if (isCorreta) {
        acertos += 1;
      }

      return {
        questaoIndex: idx,
        alternativaMarcada: marcada,
        correta: isCorreta,
        respostaCorreta: correta,
        explicacao: q.explicacao || '',
        imagemExplicacao: q.imagemExplicacao || '',
      };
    });

    const percentual = totalQuestoes > 0 ? Math.round((acertos / totalQuestoes) * 100) : 0;
    const concluidoEm = new Date();

    // Persiste no banco de dados se usuário estiver autenticado
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = verifyToken(token);

      if (decoded && (decoded.id || decoded.userId)) {
        const userId = decoded.id || decoded.userId;
        try {
          await connectDB();
          // Registra a tentativa
          await SimuladoTentativaModel.create({
            simulado_id: simulado._id,
            user_id: userId,
            acertos,
            totalQuestoes,
            percentual,
            tempoGastoSegundos,
            respostas: detalhamentoRespostas.map((r: any) => ({
              questaoIndex: r.questaoIndex,
              alternativaMarcada: r.alternativaMarcada,
              correta: r.correta,
            })),
            concluidoEm,
          });

          // Atualiza última atividade do aluno
          await UserModel.findByIdAndUpdate(userId, {
            ultimaAtividade: concluidoEm,
          });
        } catch (dbErr) {
          console.error('Erro ao salvar tentativa no banco de dados:', dbErr);
        }
      }
    }

    return NextResponse.json({
      simuladoId: id,
      titulo: simulado.titulo,
      acertos,
      totalQuestoes,
      percentual,
      tempoGastoSegundos,
      concluidoEm: concluidoEm.toISOString(),
      respostas: detalhamentoRespostas,
    });
  } catch (err) {
    console.error('Erro ao finalizar simulado:', err);
    return NextResponse.json({ error: 'Erro interno ao processar simulado' }, { status: 500 });
  }
}
