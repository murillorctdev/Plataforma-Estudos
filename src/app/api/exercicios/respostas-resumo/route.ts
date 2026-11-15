export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { exerciseSummary } from '@/lib/db/reports';
import { verifyToken } from '@/lib/auth';
import { apiRateLimit } from '@/lib/rateLimit';

/**
 * Resumo das respostas do usuário agrupadas por exercício:
 *   { "<exercicio_id>": { respondidas, acertos } }
 *
 * É o que permite a listagem de blocos de um módulo mostrar progresso real
 * ("3/42 questões") assim que o aluno responde — antes disso a tela lia só
 * o localStorage, que só era gravado ao CONCLUIR o bloco inteiro e ficava
 * preso a um navegador só.
 */
export async function GET(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown-ip';
    if (!apiRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const auth = req.headers.get('authorization');
    if (!auth?.startsWith('Bearer ')) {
      // Visitante anônimo não tem progresso — não é erro, só não há nada a somar.
      return NextResponse.json({ resumo: {} });
    }
    const payload = verifyToken(auth.slice(7));
    if (!payload) {
      return NextResponse.json({ resumo: {} });
    }

    await connectDB();

    const agregado = await exerciseSummary(payload.id);

    const resumo: Record<string, { respondidas: number; acertos: number }> = {};
    for (const item of agregado) {
      resumo[String(item._id)] = {
        respondidas: item.respondidas,
        acertos: item.acertos,
      };
    }

    return NextResponse.json({ resumo });
  } catch (err) {
    console.error('[GET /api/exercicios/respostas-resumo]', err);
    return NextResponse.json({ error: 'Erro ao buscar resumo de respostas.' }, { status: 500 });
  }
}
