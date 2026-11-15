export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { UserModel, AssinaturaModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';
import { rateLimit, getClientIp } from '@/lib/rateLimit';
import { AsaasError, cancelUserActiveSubscriptions } from '@/lib/asaas';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!rateLimit(`cancel_sub_${ip}`, 5, 15 * 60 * 1000)) {
      return NextResponse.json({ error: 'Muitas tentativas. Aguarde alguns minutos.' }, { status: 429 });
    }

    const auth = req.headers.get('authorization');
    if (!auth?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }
    const payload = verifyToken(auth.slice(7));
    if (!payload || !payload.id) {
      return NextResponse.json({ error: 'Token inválido ou expirado.' }, { status: 401 });
    }

    await connectDB();
    const user = await UserModel.findById(payload.id);
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    // Até quando o aluno já pagou (antes de cancelar, para ler a data da assinatura ativa)
    const atual: any = await AssinaturaModel.findOne({ user_id: user._id, gateway: 'asaas', status: 'ativa' }).sort({ createdAt: -1 }).lean();
    const pagoAte: Date | null = user.planExpiresAt || atual?.expira || null;

    const canceladas = await cancelUserActiveSubscriptions(String(user._id));

    // Sem cobranças futuras, mas o acesso continua até o fim do período já pago.
    // Depois disso a regra de vencimento (lib/acessoPremium) encerra o premium sozinha.
    if (canceladas > 0) {
      user.assinaturaStatus = 'cancelada';
      if (pagoAte && new Date(pagoAte).getTime() > Date.now()) {
        user.planExpiresAt = pagoAte;
      } else {
        user.planActive = false;
        user.plan = 'free';
      }
      await user.save();
    }

    return NextResponse.json({
      success: true,
      canceladas,
      acessoAte: user.planActive && user.planExpiresAt ? new Date(user.planExpiresAt).toISOString() : null,
    });
  } catch (error: any) {
    if (error instanceof AsaasError) {
      console.error('[POST /api/asaas/subscription/cancel] Asaas error:', error.status, error.details);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('[POST /api/asaas/subscription/cancel]', error);
    return NextResponse.json({ error: 'Erro interno no servidor' }, { status: 500 });
  }
}
