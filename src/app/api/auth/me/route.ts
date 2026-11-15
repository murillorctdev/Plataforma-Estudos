export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { expirarSeVencido } from '@/lib/expirarAssinaturas';
import { connectDB } from '@/lib/database';
import { UserModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';
import { rateLimit, getClientIp } from '@/lib/rateLimit';

export async function GET(req: NextRequest) {
  try {
    // 120 req / min per IP – covers the 60s polling interval with headroom
    const ip = getClientIp(req);
    if (!rateLimit(`me_${ip}`, 120, 60_000)) {
      return NextResponse.json({ error: 'Muitas requisições.' }, { status: 429 });
    }

    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    await connectDB();
    const user = await UserModel.findById(decoded.id).select('-senha');

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
    }

    // Pagamento passou da validade (ex.: anual depois de 1 ano) → encerra o acesso agora
    await expirarSeVencido(user);

    return NextResponse.json({ user });
  } catch (err) {
    console.error('[auth/me]', err);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
