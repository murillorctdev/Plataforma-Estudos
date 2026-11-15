export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { apiRateLimit } from '@/lib/rateLimit';
import { AsaasError, getPixQrCode, getPayment } from '@/lib/asaas';
import { connectDB } from '@/lib/database';
import { UserModel } from '@/lib/models';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ paymentId: string }> }
) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown-ip';
    if (!apiRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const auth = req.headers.get('authorization');
    if (!auth?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }
    const payload = verifyToken(auth.slice(7));
    if (!payload || !payload.id) {
      return NextResponse.json({ error: 'Token inválido ou expirado.' }, { status: 401 });
    }

    const { paymentId } = await params;
    await connectDB();
    const user = await UserModel.findById(payload.id).select('asaasCustomerId').lean<{ asaasCustomerId?: string }>();
    if (!user?.asaasCustomerId) return NextResponse.json({ error: 'Cobrança não encontrada.' }, { status: 404 });
    const payment = await getPayment(paymentId);
    if (payment.customer !== user.asaasCustomerId) return NextResponse.json({ error: 'Cobrança não encontrada.' }, { status: 404 });
    const qr = await getPixQrCode(paymentId);

    return NextResponse.json({
      encodedImage: qr.encodedImage, // base64 do QR code
      payload: qr.payload, // código "copia e cola"
      expirationDate: qr.expirationDate,
    });
  } catch (error: any) {
    if (error instanceof AsaasError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('[GET /api/asaas/pix-qrcode/[paymentId]]', error);
    return NextResponse.json({ error: 'Erro ao gerar QR code do Pix' }, { status: 500 });
  }
}
