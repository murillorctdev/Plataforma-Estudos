export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { UserModel } from '@/lib/models';
import { verifyAdmin } from '@/lib/adminAuth';
import { escapeRegex } from '@/lib/rateLimit';
import { excluirContaCompleta } from '@/lib/excluirConta';
import { isValidId } from '@/lib/db/ids';
import { adminStudentFilters } from '@/lib/adminStudentFilters';

// GET — lista todos os usuários com paginação
export async function GET(req: NextRequest) {
  const auth = await verifyAdmin(req, 'alunos');
  if (auth !== true) return auth;

  await connectDB();

  const { searchParams } = new URL(req.url);
  const page  = Math.max(1, Number(searchParams.get('page')  || 1));
  const limit = Math.min(50, Number(searchParams.get('limit') || 20));
  const q     = (searchParams.get('q') || '').trim();
  const filtro = searchParams.get('filtro');
  const filtros = adminStudentFilters();

  const sanitizedQ = q ? escapeRegex(q) : '';
  const searchFilter = sanitizedQ
    ? { $or: [
        { nome:  { $regex: sanitizedQ, $options: 'i' } },
        { email: { $regex: sanitizedQ, $options: 'i' } },
      ] }
    : {};
  const filter = {
    ...searchFilter,
    ...(filtro === 'inativos' || filtro === 'vencendo' ? filtros[filtro] : {}),
  };


  const [users, total] = await Promise.all([
    UserModel
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('nome email plano progresso_total provider createdAt assinaturaStatus')
      .lean(),
    UserModel.countDocuments(filter),
  ]);

  return NextResponse.json({ users, total, page, pages: Math.ceil(total / limit) });
}

// PATCH — altera plano de um usuário
export async function PATCH(req: NextRequest) {
  const auth = await verifyAdmin(req, 'alunos', { acao: 'mudou o plano de um aluno' });
  if (auth !== true) return auth;

  await connectDB();

  const { userId, plano } = await req.json();
  if (!userId || !['free', 'premium'].includes(plano)) {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const user = await UserModel.findByIdAndUpdate(
    userId,
    { plano, assinaturaStatus: plano === 'premium' ? 'ativa' : null },
    { new: true },
  ).select('nome email plano');

  if (!user) return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 });

  return NextResponse.json({ ok: true, user });
}

// DELETE — exclui o aluno por completo: cancela a assinatura na Asaas e apaga todos os dados dele
export async function DELETE(req: NextRequest) {
  const auth = await verifyAdmin(req, 'alunos', { sensivel: true, acao: 'excluiu um aluno' });
  if (auth !== true) return auth;

  await connectDB();

  const { userId } = await req.json().catch(() => ({}));
  if (!userId || !isValidId(userId)) return NextResponse.json({ error: 'userId inválido.' }, { status: 400 });

  const r = await excluirContaCompleta(String(userId), 'admin');
  if (!r.ok) return NextResponse.json({ error: r.erro }, { status: r.status });

  return NextResponse.json({ ok: true, assinaturasCanceladas: r.assinaturasCanceladas });
}
