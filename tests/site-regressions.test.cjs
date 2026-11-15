const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// Executa os handlers reais com banco e gateway substituídos; nunca cria cobranças.
function load(file, mocks = {}, env = {}) {
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module, exports: module.exports, console, Date, URL, AbortSignal, process: { env },
    require(name) {
      if (name in mocks) return mocks[name];
      if (name === '@/config/site') return load('src/config/site.ts');
      throw new Error(`Dependência não simulada: ${name}`);
    },
  }, { filename: file });
  return module.exports;
}

function paymentFixture({ authorized = true, ownsSubscription = true, payment = { id: 'pay_1', customer: 'cus_1', status: 'PENDING' }, fails = false } = {}) {
  let gatewayCalls = 0;
  let qrCalls = 0;
  const fetchPayment = async () => { gatewayCalls++; if (fails) throw Error('offline'); return payment; };
  const mocks = {
    'next/server': { NextResponse: { json: (data, options) => ({ data, status: options?.status ?? 200 }) } },
    '@/lib/auth': { verifyToken: () => authorized ? { id: 'user_1' } : null },
    '@/lib/rateLimit': { apiRateLimit: () => true, getClientIp: () => 'test' },
    '@/lib/database': { connectDB: async () => {} },
    '@/lib/models': {
      UserModel: { findById: () => ({ select: () => ({ lean: async () => ({ asaasCustomerId: 'cus_1' }) }) }) },
      AssinaturaModel: { exists: async () => ownsSubscription },
    },
    '@/lib/asaas': {
      AsaasError: class extends Error {}, getPayment: fetchPayment, getFirstSubscriptionPayment: fetchPayment,
      getPixQrCode: async () => { qrCalls++; return { payload: 'pix', encodedImage: 'image' }; },
    },
  };
  return { mocks, request: query => ({ headers: new Headers({ authorization: 'Bearer test' }), nextUrl: new URL(`http://localhost/api/asaas/status?${query}`) }), calls: () => ({ gatewayCalls, qrCalls }) };
}

test('recuperação sem serviço de e-mail não instancia cliente nem acessa banco', async () => {
  const { POST } = load('src/app/api/auth/forgot-password/route.ts', {
    'next/server': { NextResponse: { json: (data, options) => ({ data, status: options?.status ?? 200 }) } },
    '@/lib/database': { connectDB: () => { throw new Error('Não deve acessar banco'); } },
    '@/lib/models': {},
    '@/lib/rateLimit': { rateLimit: () => true },
    crypto: {},
    resend: { Resend: class { constructor() { throw new Error('Não deve inicializar e-mail'); } } },
  });
  const response = await POST({json: async () => ({email:'test@example.com'}), headers: new Headers()});
  assert.equal(response.status, 503);
});

test('login Google sem configuração retorna indisponível antes de acessar serviços', async () => {
  const { POST } = load('src/app/api/auth/google/route.ts', {
    'next/server': { NextResponse: { json: (data, options) => ({ data, status: options?.status ?? 200 }) } },
    'google-auth-library': { OAuth2Client: class { constructor() { throw new Error('Não deve inicializar Google'); } } },
    '@/lib/database': { connectDB: () => { throw new Error('Não deve acessar banco'); } },
    '@/lib/models': {}, '@/lib/auth': {}, '@/lib/resend': {},
    '@/lib/emails/WelcomeEmail': {}, '@/lib/notifications': {}, '@/lib/rateLimit': {},
  });
  assert.equal((await POST({})).status, 503);
});

test('comparação anual usa doze mensalidades atuais', () => {
  const { PRECOS, PRECO_ANUAL_CHEIO } = load('src/lib/precos.ts');
  assert.equal(PRECO_ANUAL_CHEIO, 478.8);
  assert.equal(Math.round((PRECO_ANUAL_CHEIO - PRECOS.anual) * 100), 13080);
});

test('demonstração bloqueia criação de cobranças antes de acessar conta ou gateway', async () => {
  const { POST } = load('src/app/api/asaas/checkout/route.ts', {
    'next/server': { NextResponse: { json: (data, options) => ({ data, status: options?.status ?? 200 }) } },
    '@/lib/database': { connectDB: () => { throw new Error('Não deve acessar banco'); } },
    '@/lib/models': {}, '@/lib/auth': {}, '@/lib/rateLimit': {}, '@/lib/asaas': {}, '@/lib/precos': {},
  });
  assert.equal((await POST({})).status, 403);
});

test('consulta de pagamento sem autenticação não chega ao gateway', async () => {
  const f = paymentFixture({ authorized: false });
  const { GET } = load('src/app/api/asaas/status/route.ts', f.mocks);
  assert.equal((await GET(f.request('paymentId=pay_1'))).status, 401);
  assert.equal(f.calls().gatewayCalls, 0);
});

test('assinatura de outra conta não pode ser consultada', async () => {
  const f = paymentFixture({ ownsSubscription: false });
  const { GET } = load('src/app/api/asaas/status/route.ts', f.mocks);
  assert.equal((await GET(f.request('subscriptionId=sub_other'))).status, 404);
  assert.equal(f.calls().gatewayCalls, 0);
});

test('pagamento de outro cliente não expõe dados', async () => {
  const f = paymentFixture({ payment: { id: 'pay_other', customer: 'cus_other', status: 'CONFIRMED' } });
  const { GET } = load('src/app/api/asaas/status/route.ts', f.mocks);
  const result = await GET(f.request('paymentId=pay_other'));
  assert.equal(result.status, 404);
  assert.equal(result.data.paymentId, undefined);
});

test('cobrança ainda não criada permanece consultável', async () => {
  const f = paymentFixture({ payment: null });
  const { GET } = load('src/app/api/asaas/status/route.ts', f.mocks);
  const result = await GET(f.request('subscriptionId=sub_1'));
  assert.equal(result.status, 200);
  assert.equal(result.data.paymentId, null);
  assert.equal(result.data.status, 'PENDING');
});

test('falha no gateway retorna erro recuperável, não pagamento vazio', async () => {
  const f = paymentFixture({ fails: true });
  const { GET } = load('src/app/api/asaas/status/route.ts', f.mocks);
  assert.equal((await GET(f.request('paymentId=pay_1'))).status, 502);
});

test('QR Code só é obtido quando a cobrança pertence ao usuário', async () => {
  const f = paymentFixture({ payment: { customer: 'cus_other' } });
  const { GET } = load('src/app/api/asaas/pix-qrcode/[paymentId]/route.ts', f.mocks);
  const result = await GET(f.request(''), { params: Promise.resolve({ paymentId: 'pay_other' }) });
  assert.equal(result.status, 404);
  assert.equal(f.calls().qrCalls, 0);
});

test('progresso distingue aula visitada de aula concluída e retorna última visita', async () => {
  const f = paymentFixture();
  const aulas = [
    { _id: 'a1', conteudo_id: 'c1', titulo: 'Primeira', ordem: 1 },
    { _id: 'a2', conteudo_id: 'c1', titulo: 'Segunda', ordem: 2 },
  ];
  f.mocks['@/lib/models'] = {
    ProgressoModel: { find: () => ({ lean: async () => [
      { aula_id: 'a1', concluido: true, data_conclusao: '2026-11-01' },
      { aula_id: 'a2', concluido: false, ultimo_acesso: '2026-11-06' },
    ] }) },
    ConteudoModel: { find: () => ({ lean: async () => [{ _id: 'c1', nome: 'Curso' }] }) },
    AulaModel: { find: () => ({ sort: () => ({ lean: async () => aulas }) }) },
  };
  const { GET } = load('src/app/api/progresso/[userId]/route.ts', f.mocks);
  const result = await GET(f.request(''), { params: Promise.resolve({ userId: 'user_1' }) });
  assert.equal(result.status, 200);
  assert.equal(result.data[0].percentual, 50);
  assert.equal(result.data[0].ultimaAula.id, 'a2');
  assert.equal(result.data[0].ultimaAula.concluida, false);
  assert.equal(result.data[0].proximaAula.id, 'a2');
});

function webhookFixture() {
  let calls = 0;
  let cancellation;
  const {POST} = load('src/app/api/webhooks/asaas/route.ts', {
    'next/server': {NextResponse: {json: (data, options) => ({data, status:options?.status ?? 200})}},
    '@/lib/db/asaasWebhook': {
      PAYMENT_EVENTS: ['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED'],
      processPaymentEvent: async () => {calls++; return null;},
      processSubscriptionDeleted: async (...args) => {calls++; cancellation=args;},
    },
    '@/lib/models': {}, '@/lib/resend': {}, '@/lib/emails/ReciboPagamentoEmail': {},
  }, {ASAAS_WEBHOOK_TOKEN:'webhook-test-token'});
  return {POST, calls:()=>calls, cancellation:()=>cancellation,
    request: (body, token='webhook-test-token') => ({headers:new Headers({'asaas-access-token':token}), json:async()=>body})};
}

test('webhook rejects invalid authentication and malformed payment before database access', async () => {
  const f=webhookFixture();
  assert.equal((await f.POST(f.request({}, 'wrong'))).status, 401);
  assert.equal((await f.POST(f.request(null))).status, 400);
  assert.equal((await f.POST(f.request({id:'evt',event:'PAYMENT_CONFIRMED',payment:{id:'pay'}}))).status, 400);
  assert.equal(f.calls(),0);
});

test('webhook accepts subscription payload and ignores unsupported events', async () => {
  const f=webhookFixture();
  assert.equal((await f.POST(f.request({id:'evt',event:'SUBSCRIPTION_DELETED',subscription:{id:'sub'}}))).status,200);
  assert.deepEqual(f.cancellation(),['evt','sub']);
  assert.equal((await f.POST(f.request({id:'evt2',event:'PAYMENT_CREATED'}))).status,200);
  assert.equal(f.calls(),1);
});
