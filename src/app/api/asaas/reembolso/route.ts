export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { verifyToken } from '@/lib/auth';
import { rateLimit, getClientIp } from '@/lib/rateLimit';
import { reembolsarCompra, situacaoArrependimento } from '@/lib/reembolso';

function usuario(req: NextRequest): string | null {
  const auth = req.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  const payload = verifyToken(auth.slice(7));
  return payload?.id ? String(payload.id) : null;
}

/** Se o aluno ainda está no prazo de 7 dias para cancelar com reembolso. */
export async function GET(req: NextRequest) {
  const userId = usuario(req);
  if (!userId) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  await connectDB();
  return NextResponse.json(await situacaoArrependimento(userId));
}

/** Cancela com reembolso (direito de arrependimento). */
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!rateLimit(`reembolso_${ip}`, 3, 15 * 60 * 1000)) {
      return NextResponse.json({ error: 'Muitas tentativas. Aguarde alguns minutos.' }, { status: 429 });
    }
    const userId = usuario(req);
    if (!userId) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    await connectDB();
    const r = await reembolsarCompra(userId);
    if (!r.ok) return NextResponse.json({ error: r.erro }, { status: r.status });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[POST /api/asaas/reembolso]', err);
    return NextResponse.json({ error: 'Erro interno no servidor.' }, { status: 500 });
  }
}
