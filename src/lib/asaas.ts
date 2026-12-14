import { UserModel, AssinaturaModel } from '@/lib/models';

// A Asaas tem dois ambientes com chaves de API DIFERENTES e incompatíveis entre si:
// produção (dinheiro real) e sandbox (testes, sem cobrança real).
// Defina ASAAS_ENV=sandbox no .env.local enquanto estiver testando com uma chave
// de sandbox — do contrário a Asaas responde "chave de API fornecida é inválida",
// mesmo com uma chave válida, só porque ela é do ambiente errado.
const ASAAS_BASE_URL =
  process.env.ASAAS_ENV === 'sandbox'
    ? 'https://api-sandbox.asaas.com/v3'
    : 'https://api.asaas.com/v3';

export class AsaasError extends Error {
  status: number;
  details: any;
  constructor(message: string, status: number, details: any) {
    super(message);
    this.name = 'AsaasError';
    this.status = status;
    this.details = details;
  }
}

function getApiKey(): string {
  const key = process.env.ASAAS_API_KEY;
  if (!key) throw new Error('ASAAS_API_KEY não configurada');
  return key;
}

async function asaasFetch(path: string, options: RequestInit = {}) {
  const res = await fetch(`${ASAAS_BASE_URL}${path}`, {
    ...options,
    signal: options.signal ?? AbortSignal.timeout(15000),
    headers: {
      'Content-Type': 'application/json',
      access_token: getApiKey(),
      ...(options.headers || {}),
    },
  });

  // DELETE bem-sucedido às vezes não retorna corpo
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};

  if (!res.ok) {
    const message =
      data?.errors?.[0]?.description || data?.error || `Erro na API da Asaas (${res.status})`;
    throw new AsaasError(message, res.status, data);
  }

  return data;
}

/** Formata CPF/CNPJ removendo tudo que não for dígito. */
export function onlyDigits(v: string): string {
  return (v || '').replace(/\D/g, '');
}

/** Validação simples de CPF (formato + dígitos verificadores). */
export function isValidCpf(cpfRaw: string): boolean {
  const cpf = onlyDigits(cpfRaw);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += parseInt(cpf[i], 10) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return calc(9) === parseInt(cpf[9], 10) && calc(10) === parseInt(cpf[10], 10);
}

/** Garante que o usuário tem um customer criado na Asaas, criando/atualizando conforme necessário. */
export async function ensureAsaasCustomer(
  user: Awaited<ReturnType<typeof UserModel.create>>,
  extra: { cpfCnpj?: string; phone?: string; postalCode?: string; addressNumber?: string } = {}
): Promise<string> {
  const cpfCnpj = extra.cpfCnpj ? onlyDigits(extra.cpfCnpj) : undefined;

  // O id salvo pode ser de outra conta Asaas (troca de chave/ambiente) ou de um cliente removido:
  // nesse caso a conta atual não o conhece e criamos um cliente novo.
  if (user.asaasCustomerId) {
    try {
      const existing = await asaasFetch(`/customers/${encodeURIComponent(user.asaasCustomerId)}`);
      if (existing?.deleted) user.asaasCustomerId = undefined;
    } catch (e) {
      if (e instanceof AsaasError && (e.status === 404 || e.status === 400)) {
        console.warn('[ensureAsaasCustomer] Cliente salvo não existe nesta conta Asaas; criando outro.');
        user.asaasCustomerId = undefined;
      } else {
        throw e;
      }
    }
  }

  if (!user.asaasCustomerId) {
    const customer = await asaasFetch('/customers', {
      method: 'POST',
      body: JSON.stringify({
        name: user.nome,
        email: user.email,
        cpfCnpj,
        phone: extra.phone,
        postalCode: extra.postalCode,
        addressNumber: extra.addressNumber,
        externalReference: String(user._id),
      }),
    });
    user.asaasCustomerId = customer.id;
    if (cpfCnpj) user.cpf = cpfCnpj;
    await user.save();
    return customer.id;
  }

  // Atualiza CPF/telefone/endereço se vieram novos dados e ainda não estavam salvos
  if (cpfCnpj && user.cpf !== cpfCnpj) {
    try {
      await asaasFetch(`/customers/${user.asaasCustomerId}`, {
        method: 'POST',
        body: JSON.stringify({ cpfCnpj, phone: extra.phone, postalCode: extra.postalCode, addressNumber: extra.addressNumber }),
      });
      user.cpf = cpfCnpj;
      await user.save();
    } catch (e) {
      // Não bloqueia o checkout se a atualização cadastral falhar
      console.error('[ensureAsaasCustomer] Falha ao atualizar customer:', e);
    }
  }

  return user.asaasCustomerId;
}

export interface CreatePaymentParams {
  customer: string;
  billingType: 'PIX' | 'BOLETO' | 'CREDIT_CARD';
  value?: number;
  totalValue?: number;
  installmentCount?: number;
  description: string;
  externalReference: string;
  creditCard?: any;
  creditCardHolderInfo?: any;
}

export async function createPayment(params: CreatePaymentParams) {
  const payload: any = {
    customer: params.customer,
    billingType: params.billingType,
    dueDate: new Date().toISOString().split('T')[0],
    description: params.description,
    externalReference: params.externalReference,
  };

  if (params.installmentCount && params.installmentCount > 1) {
    payload.installmentCount = params.installmentCount;
    payload.totalValue = params.totalValue;
  } else {
    payload.value = params.value;
  }

  if (params.billingType === 'CREDIT_CARD') {
    payload.creditCard = params.creditCard;
    payload.creditCardHolderInfo = params.creditCardHolderInfo;
  }

  return asaasFetch('/payments', { method: 'POST', body: JSON.stringify(payload) });
}

export interface CreateSubscriptionParams {
  customer: string;
  billingType: 'PIX' | 'BOLETO' | 'CREDIT_CARD';
  value: number;
  cycle: 'MONTHLY' | 'YEARLY';
  description: string;
  externalReference: string;
  creditCard?: any;
  creditCardHolderInfo?: any;
}

export async function createSubscription(params: CreateSubscriptionParams) {
  const payload: any = {
    customer: params.customer,
    billingType: params.billingType,
    value: params.value,
    nextDueDate: new Date().toISOString().split('T')[0],
    cycle: params.cycle,
    description: params.description,
    externalReference: params.externalReference,
  };

  if (params.billingType === 'CREDIT_CARD') {
    payload.creditCard = params.creditCard;
    payload.creditCardHolderInfo = params.creditCardHolderInfo;
  }

  return asaasFetch('/subscriptions', { method: 'POST', body: JSON.stringify(payload) });
}

/** Busca a primeira cobrança gerada para uma assinatura (usado para exibir o PIX/boleto inicial). */
export async function getFirstSubscriptionPayment(subscriptionId: string) {
  const data = await asaasFetch(`/payments?subscription=${subscriptionId}&limit=1`);
  return data?.data?.[0] || null;
}

export async function getPayment(paymentId: string) {
  return asaasFetch(`/payments/${encodeURIComponent(paymentId)}`);
}

/** Usa o mesmo ambiente e tratamento de erros do checkout, sem números simulados. */
export async function getFinancialOverview() {
  let mrr = 0;
  let offset = 0;
  let hasMore = true;
  while (hasMore) {
    const page = await asaasFetch(`/subscriptions?status=ACTIVE&limit=100&offset=${offset}`);
    if (!Array.isArray(page.data) || (page.hasMore && !page.data.length)) throw new Error('Resposta inválida de assinaturas.');
    for (const sub of page.data) {
      if (sub.cycle === 'MONTHLY') mrr += sub.value;
      else if (sub.cycle === 'YEARLY') mrr += sub.value / 12;
    }
    hasMore = !!page.hasMore;
    offset += page.data.length;
  }
  const payments = await asaasFetch('/payments?limit=100');
  if (!Array.isArray(payments.data)) throw new Error('Resposta inválida de cobranças.');
  return {
    mrr: Math.round(mrr * 100) / 100,
    recentes: payments.data.map((p: any) => ({
      customer: p.customer || 'Cliente', amount: p.value,
      method: p.billingType === 'PIX' ? 'Pix' : p.billingType === 'CREDIT_CARD' ? 'Cartão' : p.billingType === 'BOLETO' ? 'Boleto' : 'Outro',
      date: p.dueDate || p.dateCreated, status: p.status,
    })),
  };
}

export async function getPixQrCode(paymentId: string) {
  return asaasFetch(`/payments/${encodeURIComponent(paymentId)}/pixQrCode`);
}

export async function deleteSubscription(subscriptionId: string) {
  try {
    await asaasFetch(`/subscriptions/${subscriptionId}`, { method: 'DELETE' });
  } catch (e) {
    // 404 = já não existe/já cancelada — trata como sucesso
    if (e instanceof AsaasError && e.status === 404) return;
    throw e;
  }
}

/** Estorna (reembolsa) uma cobrança paga — Pix e cartão voltam pelo mesmo meio. */
export async function refundPayment(paymentId: string) {
  return asaasFetch(`/payments/${paymentId}/refund`, { method: 'POST', body: JSON.stringify({}) });
}

/** Estorna um parcelamento inteiro (anual parcelado no cartão): as parcelas pagas voltam e as futuras são canceladas. */
export async function refundInstallment(installmentId: string) {
  return asaasFetch(`/installments/${installmentId}/refund`, { method: 'POST', body: JSON.stringify({}) });
}

/** Remove uma cobrança que ainda não foi paga (boleto/Pix em aberto). */
export async function deletePayment(paymentId: string) {
  try {
    await asaasFetch(`/payments/${paymentId}`, { method: 'DELETE' });
  } catch (e) {
    if (e instanceof AsaasError && e.status === 404) return;
    throw e;
  }
}

/** Cobranças geradas por uma assinatura (mensal). */
export async function listSubscriptionPayments(subscriptionId: string): Promise<any[]> {
  const data = await asaasFetch(`/payments?subscription=${encodeURIComponent(subscriptionId)}&limit=24`);
  return Array.isArray(data?.data) ? data.data : [];
}

/** Assinaturas ativas de um cliente direto na Asaas (para quando o registro local não existe). */
export async function listActiveSubscriptions(customerId: string): Promise<string[]> {
  const data = await asaasFetch(`/subscriptions?customer=${encodeURIComponent(customerId)}&status=ACTIVE`);
  return Array.isArray(data?.data) ? data.data.map((s: any) => s.id).filter(Boolean) : [];
}

/** Cancela todas as assinaturas ativas (locais + na Asaas) de um usuário. Usado no cancelamento voluntário e na exclusão de conta. */
export async function cancelUserActiveSubscriptions(userId: string) {
  const assinaturas = await AssinaturaModel.find({ user_id: userId, status: 'ativa', gateway: 'asaas' });
  for (const sub of assinaturas) {
    if (sub.gatewaySubscriptionId) {
      await deleteSubscription(sub.gatewaySubscriptionId);
    }
    sub.status = 'cancelada';
    sub.canceladaEm = new Date();
    await sub.save();
  }
  return assinaturas.length;
}
