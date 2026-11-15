export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { isValidId } from '@/lib/db/ids';
import { connectDB } from '@/lib/database';
import { ProgressoModel, AulaModel, UserModel, ConteudoModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';
import { temAcessoPremium, type ContaPlano } from '@/lib/acessoPremium';

export async function POST(req: NextRequest) {
  try {
    const auth = req.headers.get('authorization');
    if (!auth?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }

    const payload = verifyToken(auth.slice(7));
    if (!payload) {
      return NextResponse.json({ error: 'Token inválido.' }, { status: 401 });
    }

    const { aula_id, acao } = await req.json();
    if (!aula_id) {
      return NextResponse.json({ error: 'aula_id obrigatório.' }, { status: 400 });
    }

    await connectDB();

    const userId = String(payload.id);

    if (acao === 'acesso') {
      if (typeof aula_id !== 'string' || !isValidId(aula_id)) return NextResponse.json({ error: 'Aula inválida.' }, { status: 400 });
      const aula = await AulaModel.findById(aula_id).lean<{ conteudo_id: string; tipo: string }>();
      if (!aula) return NextResponse.json({ error: 'Aula não encontrada.' }, { status: 404 });
      const [conteudo, user] = await Promise.all([
        ConteudoModel.findById(aula.conteudo_id).lean<{ tipoAcesso?: string; categoria?: string }>(), UserModel.findById(payload.id).lean<ContaPlano>(),
      ]);
      const acesso = conteudo?.tipoAcesso || (conteudo?.categoria === 'Fundamentos' ? 'free' : 'premium');
      if (!user || (!temAcessoPremium(user) && (acesso === 'premium' || aula.tipo === 'premium'))) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
      await ProgressoModel.findOneAndUpdate({ user_id: userId, aula_id }, { $set: { ultimo_acesso: new Date() } }, { upsert: true });
      return NextResponse.json({ ok: true });
    }

    // Upsert progress record
    await ProgressoModel.findOneAndUpdate(
      { user_id: userId, aula_id },
      { concluido: true, data_conclusao: new Date() },
      { upsert: true, new: true }
    );

    // Recalculate total progress for the user
    const totalAulas = await AulaModel.countDocuments();
    const totalConcluidas = await ProgressoModel.countDocuments({
      user_id: userId,
      concluido: true,
    });
    const progresso_total = totalAulas > 0
      ? Math.round((totalConcluidas / totalAulas) * 100)
      : 0;

    await UserModel.findByIdAndUpdate(payload.id, {
      progresso_total,
      ultimoAcesso: new Date(),
      emailInatividadeEnviado: false,
    });

    return NextResponse.json({ ok: true, progresso_total });
  } catch (err) {
    console.error('[POST /progresso]', err);
    return NextResponse.json({ error: 'Erro ao salvar progresso.' }, { status: 500 });
  }
}
