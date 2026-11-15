export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { connectDB } from '@/lib/database';
import { AssinaturaModel, UserModel } from '@/lib/models';
import { getFirstSubscriptionPayment, getPayment } from '@/lib/asaas';
import { apiRateLimit, getClientIp } from '@/lib/rateLimit';

/** Consulta uma cobrança existente; nunca cria outra nem concede acesso pelo cliente. */
export async function GET(req: NextRequest) {
  if (!apiRateLimit(getClientIp(req))) return NextResponse.json({ error: 'Aguarde um momento para consultar novamente.' }, { status: 429 });
  const auth = req.headers.get('authorization');
  const payload = auth?.startsWith('Bearer ') ? verifyToken(auth.slice(7)) : null;
  if (!payload?.id) return NextResponse.json({ error: 'Entre novamente para consultar o pagamento.' }, { status: 401 });
  const subscriptionId = req.nextUrl.searchParams.get('subscriptionId');
  const paymentId = req.nextUrl.searchParams.get('paymentId');
  if (!subscriptionId && !paymentId) return NextResponse.json({ error: 'Informe a cobrança.' }, { status: 400 });
  try {
    await connectDB();
    const user = await UserModel.findById(payload.id).select('asaasCustomerId').lean<{ asaasCustomerId?: string }>();
    if (!user?.asaasCustomerId) return NextResponse.json({ error: 'Cobrança não encontrada.' }, { status: 404 });
    if (subscriptionId) {
      const own = await AssinaturaModel.exists({ user_id: payload.id, gateway: 'asaas', gatewaySubscriptionId: subscriptionId });
      if (!own) return NextResponse.json({ error: 'Cobrança não encontrada.' }, { status: 404 });
    }
    const payment = subscriptionId ? await getFirstSubscriptionPayment(subscriptionId) : await getPayment(paymentId!);
    if (payment && payment.customer !== user.asaasCustomerId) return NextResponse.json({ error: 'Cobrança não encontrada.' }, { status: 404 });
    return NextResponse.json({
      paymentId: payment?.id ?? null,
      status: payment?.status ?? 'PENDING',
      bankSlipUrl: payment?.bankSlipUrl ?? null,
      invoiceUrl: payment?.invoiceUrl ?? null,
    });
  } catch {
    return NextResponse.json({ error: 'Não foi possível consultar o pagamento. Tente novamente.' }, { status: 502 });
  }
}
