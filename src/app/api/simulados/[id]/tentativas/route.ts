export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { SimuladoTentativaModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';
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
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    if (!decoded || (!decoded.id && !decoded.userId)) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    const userId = decoded.id || decoded.userId;
    await connectDB();

    const tentativas = await SimuladoTentativaModel.find({
      user_id: userId,
      simulado_id: id,
    })
      .sort({ concluidoEm: -1 })
      .lean();

    return NextResponse.json(tentativas);
  } catch (err) {
    console.error('Erro ao buscar tentativas:', err);
    return NextResponse.json({ error: 'Erro ao buscar tentativas' }, { status: 500 });
  }
}
