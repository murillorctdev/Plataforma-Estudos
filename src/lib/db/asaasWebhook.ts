import { transaction } from '../database';

const SUCCESS = ['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED'];
const REVOKED = ['PAYMENT_REFUNDED', 'PAYMENT_CHARGEBACK_REQUESTED'];
export const PAYMENT_EVENTS = [...SUCCESS, ...REVOKED, 'PAYMENT_OVERDUE'];

export interface PaymentEvent {
  id: string;
  event: string;
  payment: {
    id: string;
    customer: string;
    value: number;
    subscription?: string;
    billingType?: string;
    dueDate?: string;
    paymentDate?: string;
    externalReference?: string;
  };
}

// A user lock serializes payments for the same account. The event record and
// all access changes commit together; a failure leaves the delivery retryable.
export async function processPaymentEvent({ id, event, payment }: PaymentEvent) {
  return transaction(async run => {
    const [user] = await run('SELECT * FROM app_private.users WHERE "asaasCustomerId" = $1 FOR UPDATE', [payment.customer]);
    if (!user) throw new Error('Cliente do pagamento ainda não encontrado');
    const gatewayId = payment.subscription || payment.id;
    const [subscription] = await run('SELECT * FROM app_private.assinaturas WHERE "gatewaySubscriptionId" = $1 AND user_id = $2', [gatewayId, user._id]);
    if (!subscription) throw new Error('Assinatura do pagamento ainda não encontrada');
    const plano = subscription.plano as 'mensal' | 'anual';
    const [inserted] = await run(`INSERT INTO app_private.asaas_webhook_events (id, event)
      VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING id`, [id, event]);
    const [previous] = await run('SELECT * FROM app_private.payments WHERE "paymentId" = $1', [payment.id]);
    if (previous && previous.user_id !== user._id) throw new Error('Pagamento pertence a outra conta');

    const receipt = (row: typeof previous) => row && SUCCESS.includes(row.status) && row.accessExpiresAt
      ? { user, plano, expira: new Date(row.accessExpiresAt), paymentDate: row.paymentDate }
      : null;
    if (!inserted) return receipt(previous);

    // A delayed confirmation must not undo a refund; overdue must not undo a
    // paid charge. Reversals of chargebacks need explicit reconciliation.
    if (previous && (REVOKED.includes(previous.status) ||
      (SUCCESS.includes(previous.status) && event === 'PAYMENT_OVERDUE'))) return null;

    const success = SUCCESS.includes(event);
    const firstGrant = success && !previous?.accessExpiresAt;
    const expira = success
      ? new Date(previous?.accessExpiresAt || Date.now() + (plano === 'anual' ? 365 : 31) * 86400000)
      : previous?.accessExpiresAt || null;
    const paymentDate = previous?.paymentDate || payment.paymentDate || (success ? new Date().toISOString() : null);
    const [stored] = await run(`INSERT INTO app_private.payments
      (user_id, "paymentId", "subscriptionId", amount, status, "billingType", "dueDate", "paymentDate", "accessExpiresAt")
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      ON CONFLICT ("paymentId") DO UPDATE SET status = EXCLUDED.status,
        "paymentDate" = EXCLUDED."paymentDate", "accessExpiresAt" = EXCLUDED."accessExpiresAt", "updatedAt" = now()
      RETURNING *`, [user._id, payment.id, payment.subscription || null, payment.value, event,
      payment.billingType || null, payment.dueDate || null, paymentDate ? new Date(paymentDate).toISOString() : null,
      expira ? new Date(expira).toISOString() : null]);

    if (firstGrant) {
      await run(`UPDATE app_private.assinaturas SET status = CASE WHEN status = 'cancelada' THEN status ELSE 'ativa' END,
        expira = GREATEST(expira, $2::timestamptz), "updatedAt" = now()
        WHERE "gatewaySubscriptionId" = $1`, [gatewayId, expira!.toISOString()]);
      await run(`UPDATE app_private.users SET "assinaturaStatus" = $3,
        "planActive" = true, plan = $2, "planExpiresAt" = GREATEST("planExpiresAt", $4::timestamptz),
        "dataCompra" = COALESCE("dataCompra", now()), "updatedAt" = now() WHERE _id = $1`,
      [user._id, plano, subscription.status === 'cancelada' ? 'cancelada' : 'ativa', expira!.toISOString()]);
    } else if (!success) {
      await run(`UPDATE app_private.assinaturas SET status = 'expirada', "canceladaEm" = now(), "updatedAt" = now()
        WHERE "gatewaySubscriptionId" = $1 AND expira <= $2::timestamptz`,
      [gatewayId, new Date(previous?.accessExpiresAt || Date.now()).toISOString()]);
      // An older charge cannot revoke a newer paid period.
      await run(`UPDATE app_private.users SET "assinaturaStatus" = 'expirada', "planActive" = false,
        plan = 'free', "updatedAt" = now() WHERE _id = $1
        AND ("planExpiresAt" IS NULL OR "planExpiresAt" <= $2::timestamptz)`,
      [user._id, new Date(previous?.accessExpiresAt || Date.now()).toISOString()]);
    }
    return success ? receipt(stored) : null;
  });
}

export async function processSubscriptionDeleted(id: string, subscriptionId: string) {
  return transaction(async run => {
    const [subscription] = await run('SELECT * FROM app_private.assinaturas WHERE "gatewaySubscriptionId" = $1', [subscriptionId]);
    if (!subscription) throw new Error('Assinatura ainda não encontrada');
    await run('SELECT _id FROM app_private.users WHERE _id = $1 FOR UPDATE', [subscription.user_id]);
    const [inserted] = await run(`INSERT INTO app_private.asaas_webhook_events (id, event)
      VALUES ($1, 'SUBSCRIPTION_DELETED') ON CONFLICT DO NOTHING RETURNING id`, [id]);
    if (!inserted) return;
    await run(`UPDATE app_private.assinaturas SET status = 'cancelada', "canceladaEm" = now(), "updatedAt" = now()
      WHERE "gatewaySubscriptionId" = $1`, [subscriptionId]);
    await run(`UPDATE app_private.users SET "assinaturaStatus" = 'cancelada', "updatedAt" = now()
      WHERE _id = $1 AND "planExpiresAt" <= $2::timestamptz`, [subscription.user_id, new Date(subscription.expira).toISOString()]);
  });
}
