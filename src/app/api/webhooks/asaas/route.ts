
import { siteConfig } from '@/config/site';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { UserModel, AssinaturaModel, PaymentModel } from '@/lib/models';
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


    const body = await req.json();
    const event = body.event;
    const payment = body.payment;

    if (!event || !payment) {
      return NextResponse.json({ error: 'Payload inválido' }, { status: 400 });
    }

    await connectDB();

    // Encontrar usuário pelo customer do Asaas
    const user = await UserModel.findOne({ asaasCustomerId: payment.customer });
    if (!user) {
      // Se não encontrou, talvez o customer não esteja salvo ou é pagamento avulso não mapeado
      console.warn(`Usuário não encontrado para o customer: ${payment.customer}`);
      return NextResponse.json({ received: true });
    }

    // externalReference é gravado no formato "<userId>|<plano>" na criação do pagamento/assinatura
    const [, planoRef] = String(payment.externalReference || '').split('|');
    const plano: 'mensal' | 'anual' = planoRef === 'anual' ? 'anual' : 'mensal';

    // Salvar/Atualizar a cobrança (payment) para o dashboard financeiro
    await PaymentModel.findOneAndUpdate(
      { paymentId: payment.id },
      {
        user_id: user._id,
        gateway: 'asaas',
        paymentId: payment.id,
        subscriptionId: payment.subscription,
        amount: payment.value,
        status: event, // PAYMENT_CONFIRMED, PAYMENT_OVERDUE, etc.
        billingType: payment.billingType,
        dueDate: payment.dueDate,
        paymentDate: payment.paymentDate || new Date(),
      },
      { upsert: true, new: true }
    );

    // Lidar com eventos que afetam o acesso (Assinatura e Usuário)
    // Eventos de sucesso que liberam o acesso
    if (['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED'].includes(event)) {

      const expira = new Date(
        Date.now() + (plano === 'anual' ? 365 : 31) * 24 * 60 * 60 * 1000
      );

      // Identifica a assinatura local pelo id da subscription (mensal) ou do próprio pagamento (anual)
      const gatewayId = payment.subscription || payment.id;
      await AssinaturaModel.findOneAndUpdate(
        { gatewaySubscriptionId: gatewayId },
        {
          status: 'ativa',
          plano,
          valor: payment.value,
          expira,
        }
      );

      // Libera acesso do usuário
      user.assinaturaStatus = 'ativa';
      user.planActive = true;
      user.plan = plano;
      user.planExpiresAt = expira;
      user.dataCompra = user.dataCompra || new Date();
      await user.save();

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
              dataPagamento: new Date().toLocaleDateString('pt-BR', { timeZone: FUSO }),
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
    // Assinatura removida (o aluno cancelou): para as cobranças futuras, mas mantém o acesso
    // até o fim do período já pago — quem encerra é a regra de vencimento (lib/acessoPremium).
    else if (event === 'SUBSCRIPTION_DELETED') {
      const gatewayId = payment.subscription || payment.id;
      await AssinaturaModel.findOneAndUpdate(
        { gatewaySubscriptionId: gatewayId },
        { status: 'cancelada', canceladaEm: new Date() }
      );
      user.assinaturaStatus = 'cancelada';
      await user.save();
    }
    // Eventos que bloqueiam o acesso na hora (atraso, estorno, contestação)
    else if (['PAYMENT_OVERDUE', 'PAYMENT_REFUNDED', 'PAYMENT_CHARGEBACK_REQUESTED'].includes(event)) {

      const gatewayId = payment.subscription || payment.id;
      await AssinaturaModel.findOneAndUpdate(
        { gatewaySubscriptionId: gatewayId },
        {
          status: 'expirada',
          canceladaEm: new Date()
        }
      );

      // Bloqueia o acesso do usuário
      user.assinaturaStatus = 'expirada';
      user.planActive = false;
      user.plan = 'free';
      await user.save();
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Erro interno no processamento do webhook' }, { status: 500 });
  }
}
