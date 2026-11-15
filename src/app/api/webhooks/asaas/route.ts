
import { siteConfig } from '@/config/site';
import { NextRequest, NextResponse } from 'next/server';
import { PAYMENT_EVENTS, processPaymentEvent, processSubscriptionDeleted } from '@/lib/db/asaasWebhook';
import { PaymentModel } from '@/lib/models';
import { sendEmail } from '@/lib/resend';
import { ReciboPagamentoEmail } from '@/lib/emails/ReciboPagamentoEmail';

const FORMA: Record<string, string> = { PIX: 'Pix', CREDIT_CARD: 'Cartão de crédito', BOLETO: 'Boleto', DEBIT_CARD: 'Cartão de débito' };
const FUSO = 'America/Sao_Paulo';

export async function POST(req: NextRequest) {
  try {
    const ASAAS_WEBHOOK_TOKEN = process.env.ASAAS_WEBHOOK_TOKEN;

    // 1. Validação de Segurança (asaas-access-token header)
    const token = req.headers.get('asaas-access-token');

    if (!ASAAS_WEBHOOK_TOKEN || token !== ASAAS_WEBHOOK_TOKEN) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }


    let body;
    try { body = await req.json(); }
    catch { return NextResponse.json({ error: 'JSON inválido' }, { status: 400 }); }
    if (!body || typeof body.id !== 'string' || !body.id || typeof body.event !== 'string') {
      return NextResponse.json({ error: 'Evento inválido' }, { status: 400 });
    }
    if (body.event === 'SUBSCRIPTION_DELETED') {
      if (typeof body.subscription?.id !== 'string' || !body.subscription.id) {
        return NextResponse.json({ error: 'Assinatura inválida' }, { status: 400 });
      }
      await processSubscriptionDeleted(body.id, body.subscription.id);
      return NextResponse.json({ received: true });
    }
    if (!PAYMENT_EVENTS.includes(body.event)) return NextResponse.json({ received: true, ignored: true });
    const payment = body.payment;
    if (!payment || typeof payment.id !== 'string' || !payment.id ||
      typeof payment.customer !== 'string' || !payment.customer ||
      typeof payment.value !== 'number' || !Number.isFinite(payment.value) || payment.value < 0 ||
      ['subscription', 'billingType', 'externalReference'].some(key => payment[key] != null && typeof payment[key] !== 'string') ||
      ['dueDate', 'paymentDate'].some(key => payment[key] != null &&
        (typeof payment[key] !== 'string' || !Number.isFinite(Date.parse(payment[key]))))) {
      return NextResponse.json({ error: 'Pagamento inválido' }, { status: 400 });
    }
    const result = await processPaymentEvent(body);
    if (result) {
      const { user, plano, expira, paymentDate } = result;

      // Recibo por e-mail: uma vez por pagamento (no cartão chegam CONFIRMED e RECEIVED). Nunca derruba o webhook.
      try {
        const primeiraVez = await PaymentModel.findOneAndUpdate({ paymentId: payment.id, reciboEnviadoEm: null }, { reciboEnviadoEm: new Date() });
        if (primeiraVez) {
          const r = await sendEmail({
            to: user.email,
            subject: `Pagamento confirmado: seu acesso ao ${siteConfig.name} está liberado`,
            react: ReciboPagamentoEmail({
              nome: user.nome,
              plano,
              valor: Number(payment.value),
              formaPagamento: FORMA[payment.billingType] || payment.billingType || '—',
              dataPagamento: new Date(paymentDate).toLocaleDateString('pt-BR', { timeZone: FUSO }),
              acessoAte: expira.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: FUSO }),
              codigo: String(payment.id),
            }),
          });
          if (!r.success) await PaymentModel.updateOne({ paymentId: payment.id }, { reciboEnviadoEm: null });
        }
      } catch (e) {
        console.error('[Webhook Asaas] falha ao enviar o recibo:', e);
        await PaymentModel.updateOne({ paymentId: payment.id }, { reciboEnviadoEm: null }).catch(() => {});
      }

    }
    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Erro interno no processamento do webhook' }, { status: 500 });
  }
}
