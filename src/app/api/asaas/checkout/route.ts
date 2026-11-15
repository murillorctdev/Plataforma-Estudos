
import { siteConfig } from '@/config/site';
export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { UserModel, AssinaturaModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';
import { checkoutRateLimit, getClientIp } from '@/lib/rateLimit';
import {
  AsaasError,
  ensureAsaasCustomer,
  isValidCpf,
  onlyDigits,
  createPayment,
  createSubscription,
  getFirstSubscriptionPayment,
} from '@/lib/asaas';

// Preços praticados: fonte única em @/lib/precos (a mesma que a página de planos mostra).
import { PRECOS } from '@/lib/precos';

export async function POST(req: NextRequest) {
  if (siteConfig.demo) {
    return NextResponse.json({ error: 'Demonstração comercial: pagamentos desativados.' }, { status: 403 });
  }
  try {
    const ip = getClientIp(req);
    if (!checkoutRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Muitas tentativas de pagamento. Aguarde alguns minutos.' },
        { status: 429 }
      );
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
    const body = await req.json();
    const {
      plano,
      billingType,
      cpf,
      installmentCount,
      creditCard,
      creditCardHolderInfo,
    } = body;

    if (!['mensal', 'anual'].includes(plano)) {
      return NextResponse.json({ error: 'Plano inválido.' }, { status: 400 });
    }
    if (!['PIX', 'BOLETO', 'CREDIT_CARD'].includes(billingType)) {
      return NextResponse.json({ error: 'Forma de pagamento inválida.' }, { status: 400 });
    }
    if (!cpf || !isValidCpf(cpf)) {
      return NextResponse.json({ error: 'CPF inválido.' }, { status: 400 });
    }
    if (billingType === 'CREDIT_CARD' && (!creditCard || !creditCardHolderInfo)) {
      return NextResponse.json({ error: 'Dados do cartão incompletos.' }, { status: 400 });
    }

    let parcelas: number | undefined;
    if (plano === 'anual' && billingType === 'CREDIT_CARD') {
      parcelas = Number(installmentCount) || 1;
      if (parcelas < 1 || parcelas > 12) {
        return NextResponse.json({ error: 'Número de parcelas inválido (1 a 12x).' }, { status: 400 });
      }
    }

    const user = await UserModel.findById(payload.id);
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const customerId = await ensureAsaasCustomer(user, {
      cpfCnpj: cpf,
      phone: creditCardHolderInfo?.phone,
      postalCode: creditCardHolderInfo?.postalCode,
      addressNumber: creditCardHolderInfo?.addressNumber,
    });

    const externalReference = `${user._id}|${plano}`;
    const cardPayload = billingType === 'CREDIT_CARD'
      ? {
          creditCard: {
            holderName: creditCard.holderName,
            number: onlyDigits(creditCard.number),
            expiryMonth: creditCard.expiryMonth,
            expiryYear: creditCard.expiryYear,
            ccv: creditCard.ccv,
          },
          creditCardHolderInfo: {
            name: creditCardHolderInfo.name || user.nome,
            email: creditCardHolderInfo.email || user.email,
            cpfCnpj: onlyDigits(cpf),
            postalCode: onlyDigits(creditCardHolderInfo.postalCode),
            addressNumber: creditCardHolderInfo.addressNumber,
            phone: onlyDigits(creditCardHolderInfo.phone),
          },
        }
      : {};

    if (plano === 'mensal') {
      // Assinatura recorrente — cobra automaticamente todo mês até o aluno cancelar.
      const subscription = await createSubscription({
        customer: customerId,
        billingType,
        value: PRECOS.mensal,
        cycle: 'MONTHLY',
        description: `Assinatura mensal — ${siteConfig.name}`,
        externalReference,
        ...cardPayload,
      });

      await AssinaturaModel.create({
        user_id: user._id,
        plano: 'mensal',
        status: subscription.status === 'ACTIVE' && billingType === 'CREDIT_CARD' ? 'ativa' : 'cancelada',
        gateway: 'asaas',
        gatewaySubscriptionId: subscription.id,
        valor: PRECOS.mensal,
        expira: new Date(Date.now() + 31 * 24 * 60 * 60 * 1000),
      });

      // Para Pix/Boleto precisamos da primeira cobrança gerada para mostrar QR/linha digitável
      let firstPayment: any = null;
      if (billingType !== 'CREDIT_CARD') {
        // A cobrança pode levar um instante para ser gerada — poucas tentativas com pequeno atraso
        for (let i = 0; i < 3 && !firstPayment; i++) {
          firstPayment = await getFirstSubscriptionPayment(subscription.id);
          if (!firstPayment) await new Promise((r) => setTimeout(r, 700));
        }
      }

      return NextResponse.json({
        success: true,
        type: 'subscription',
        subscriptionId: subscription.id,
        paymentId: firstPayment?.id || null,
        status: firstPayment?.status || subscription.status,
        bankSlipUrl: firstPayment?.bankSlipUrl || null,
        invoiceUrl: firstPayment?.invoiceUrl || subscription.invoiceUrl || null,
        value: PRECOS.mensal,
      });
    }

    // ── Plano anual: cobrança única, à vista ou parcelada no cartão ──
    const payment = await createPayment({
      customer: customerId,
      billingType,
      value: parcelas && parcelas > 1 ? undefined : PRECOS.anual,
      totalValue: parcelas && parcelas > 1 ? PRECOS.anual : undefined,
      installmentCount: parcelas && parcelas > 1 ? parcelas : undefined,
      description: `Assinatura anual — ${siteConfig.name}${parcelas && parcelas > 1 ? ` (${parcelas}x)` : ''}`,
      externalReference,
      ...cardPayload,
    });

    await AssinaturaModel.create({
      user_id: user._id,
      plano: 'anual',
      status: ['CONFIRMED', 'RECEIVED'].includes(payment.status) ? 'ativa' : 'cancelada',
      gateway: 'asaas',
      gatewaySubscriptionId: payment.id,
      valor: PRECOS.anual,
      expira: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    });

    return NextResponse.json({
      success: true,
      type: 'payment',
      paymentId: payment.id,
      status: payment.status,
      bankSlipUrl: payment.bankSlipUrl || null,
      invoiceUrl: payment.invoiceUrl || null,
      value: PRECOS.anual,
      installmentCount: parcelas,
    });
  } catch (error: any) {
    if (error instanceof AsaasError) {
      console.error('[POST /api/asaas/checkout] Asaas error:', error.status, error.details);
      return NextResponse.json({ error: error.message, details: error.details }, { status: 400 });
    }
    console.error('[POST /api/asaas/checkout]', error);
    const detalhe = process.env.NODE_ENV !== 'production' ? `: ${error?.message || error}` : '';
    return NextResponse.json({ error: `Erro interno no servidor${detalhe}` }, { status: 500 });
  }
}
