"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { IconLock, IconCircleCheck, IconClockHour4, IconFileText } from "@tabler/icons-react";
import { useAuth } from "../AuthContext";
import { useUI } from "@/contexts/UIContext";
import { PRECOS, PRECO_ANUAL_CHEIO, formatBRL, type PlanoPago } from "@/lib/precos";
import { Spinner } from "@/components/Loading";

import { Button } from '@/components/ui';
type Metodo = "PIX" | "BOLETO" | "CREDIT_CARD";

const METODOS: { id: Metodo; nome: string }[] = [
  { id: "PIX", nome: "Pix" },
  { id: "CREDIT_CARD", nome: "Cartão" },
  { id: "BOLETO", nome: "Boleto" },
];

function maskCpf(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}
function maskCep(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 8);
  return d.replace(/(\d{5})(\d)/, "$1-$2");
}
function maskCardNumber(v: string) {
  return v.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
}
function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
}

/**
 * Pagamento do plano escolhido (Pix, cartão ou boleto via Asaas).
 * Fica ao lado do seletor de plano na página /planos.
 * `onGerado` avisa quando a cobrança foi criada — a partir daí o plano não pode mais ser trocado.
 */
export default function PainelPagamento({ plano, onGerado }: { plano: PlanoPago; onGerado?: () => void }) {
  const router = useRouter();
  const { user, token, isInitialized, isLoggedIn, isPremium, refreshUser } = useAuth();
  const { openAuth } = useUI();

  const [metodo, setMetodo] = useState<Metodo>("PIX");
  const [installments, setInstallments] = useState(1);

  const [cpf, setCpf] = useState(user?.cpf || "");
  const [cardHolderName, setCardHolderName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiryMonth, setCardExpiryMonth] = useState("");
  const [cardExpiryYear, setCardExpiryYear] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardCep, setCardCep] = useState("");
  const [cardAddressNumber, setCardAddressNumber] = useState("");
  const [cardPhone, setCardPhone] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<any>(null);
  const [pix, setPix] = useState<{ encodedImage: string; payload: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [pixError, setPixError] = useState("");
  const [pixLoading, setPixLoading] = useState(false);
  const [pollPaused, setPollPaused] = useState(false);
  const checkingRef = useRef(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (user?.cpf) setCpf(maskCpf(user.cpf));
  }, [user?.cpf]);

  // Trocou de plano: o parcelamento só existe no anual
  useEffect(() => { setInstallments(1); }, [plano]);

  const loadPix = useCallback(async (paymentId: string) => {
    setPixLoading(true);
    setPixError("");
    try {
      const res = await fetch(`/api/asaas/pix-qrcode/${encodeURIComponent(paymentId)}`, {
        headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20000),
      });
      const data = await res.json();
      if (!res.ok || !data.payload || !data.encodedImage) throw new Error(data.error || "Não foi possível obter o QR Code.");
      setPix({ encodedImage: data.encodedImage, payload: data.payload });
    } catch {
      setPixError("Não foi possível carregar o QR Code. Tente novamente para recuperar a mesma cobrança.");
    } finally { setPixLoading(false); }
  }, [token]);

  const paymentId = result?.paymentId;
  const subscriptionId = result?.subscriptionId;
  const hasResult = !!result;
  const terminal = ["REFUNDED", "REFUND_REQUESTED", "CHARGEBACK_REQUESTED", "CHARGEBACK_DISPUTE", "AWAITING_CHARGEBACK_REVERSAL", "DELETED", "CANCELED", "OVERDUE", "DUNNING_REQUESTED", "DUNNING_RECEIVED"].includes(result?.status);
  const checkPayment = useCallback(async () => {
    if (checkingRef.current || (!paymentId && !subscriptionId)) return;
    checkingRef.current = true;
    setChecking(true);
    setStatusError("");
    try {
      const params = new URLSearchParams(subscriptionId ? { subscriptionId } : { paymentId });
      const res = await fetch(`/api/asaas/status?${params}`, {
        headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20000),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult((previous: any) => ({ ...previous, ...data }));
      await refreshUser();
    } catch {
      setStatusError("Não foi possível atualizar o pagamento. Você pode consultar novamente sem gerar outra cobrança.");
    } finally { checkingRef.current = false; setChecking(false); }
  }, [paymentId, subscriptionId, token, refreshUser]);

  // Inclui cartão em análise. Limita as consultas automáticas e mantém recuperação manual.
  useEffect(() => {
    if (!hasResult || confirmed || terminal || pollPaused) return;
    void checkPayment();
    pollRef.current = setInterval(() => { if (!document.hidden) void checkPayment(); }, 10000);
    const timeout = setTimeout(() => setPollPaused(true), 5 * 60 * 1000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      clearTimeout(timeout);
    };
  }, [hasResult, confirmed, terminal, pollPaused, checkPayment]);

  useEffect(() => {
    if (paymentId && metodo === "PIX" && !terminal) void loadPix(paymentId);
  }, [paymentId, metodo, terminal, loadPix]);

  useEffect(() => {
    if (result && isPremium && !terminal) {
      setConfirmed(true);
      if (pollRef.current) clearInterval(pollRef.current);
    }
  }, [isPremium, result, terminal]);

  const isAnual = plano === "anual";
  const precoTotal = PRECOS[plano];
  const parcelaValor = isAnual && installments > 1 ? precoTotal / installments : precoTotal;

  const handleSubmit = useCallback(async () => {
    setError("");
    if (!cpf || cpf.replace(/\D/g, "").length !== 11) {
      setError("Informe um CPF válido.");
      return;
    }
    if (metodo === "CREDIT_CARD") {
      if (!cardHolderName || !cardNumber || !cardExpiryMonth || !cardExpiryYear || !cardCvv || !cardCep || !cardAddressNumber || !cardPhone) {
        setError("Preencha todos os dados do cartão e do titular.");
        return;
      }
    }

    setLoading(true);
    try {
      const body: any = {
        plano,
        billingType: metodo,
        cpf: cpf.replace(/\D/g, ""),
      };
      if (isAnual && metodo === "CREDIT_CARD") body.installmentCount = installments;
      if (metodo === "CREDIT_CARD") {
        body.creditCard = {
          holderName: cardHolderName,
          number: cardNumber.replace(/\D/g, ""),
          expiryMonth: cardExpiryMonth,
          expiryYear: cardExpiryYear,
          ccv: cardCvv,
        };
        body.creditCardHolderInfo = {
          name: cardHolderName,
          email: user?.email,
          postalCode: cardCep.replace(/\D/g, ""),
          addressNumber: cardAddressNumber,
          phone: cardPhone.replace(/\D/g, ""),
        };
      }

      const res = await fetch("/api/asaas/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao processar pagamento.");

      setResult(data);
      onGerado?.();

      if (metodo === "CREDIT_CARD" && ["CONFIRMED", "RECEIVED"].includes(data.status)) {
        await refreshUser();
      }
    } catch (e: any) {
      setError(e.message || "Erro ao processar pagamento. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }, [plano, metodo, cpf, installments, isAnual, cardHolderName, cardNumber, cardExpiryMonth, cardExpiryYear, cardCvv, cardCep, cardAddressNumber, cardPhone, token, user, refreshUser, onGerado]);

  const handleCopyPix = () => {
    if (!pix) return;
    navigator.clipboard.writeText(pix.payload).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => setPixError("Não foi possível copiar. Selecione o código acima e copie manualmente."));
  };

  /* ── Estados sem formulário ── */
  if (!isInitialized) {
    return <Spinner block label="Carregando pagamento…" />;
  }

  if (!isLoggedIn) {
    return (
      <div className="pay-state">
        <IconLock size={28} className="pay-state-icon" />
        <h3>Crie sua conta para assinar</h3>
        <p>O acesso premium fica ligado à sua conta. Leva menos de um minuto.</p>
        <div className="pay-state-actions">
          <button className="plan-continue" onClick={() => openAuth("register")}>Criar conta</button>
          <button className="pay-link" onClick={() => openAuth("login")}>Já tenho conta</button>
        </div>
      </div>
    );
  }

  if (confirmed) {
    return (
      <div className="pay-state">
        <IconCircleCheck size={32} className="pay-state-icon ok" />
        <h3>Pagamento confirmado</h3>
        <p>Seu acesso premium já está liberado. Bons estudos.</p>
        <button className="plan-continue" onClick={() => router.push("/")}>Ir para a plataforma</button>
      </div>
    );
  }

  if (isPremium && !result) {
    return (
      <div className="pay-state">
        <IconCircleCheck size={32} className="pay-state-icon ok" />
        <h3>Você já é premium</h3>
        <p>Sua assinatura está ativa. Aproveite todo o conteúdo da plataforma.</p>
        <button className="plan-continue" onClick={() => router.push("/")}>Ir para a plataforma</button>
      </div>
    );
  }

  /* ── Cobrança gerada: Pix / boleto / cartão em análise ── */
  if (result) {
    const feedback = <div aria-live="polite">
      {statusError && <p role="alert" className="form-error">{statusError}</p>}
      {pollPaused && <p>As consultas automáticas foram pausadas. Consulte o status quando quiser.</p>}
      <button className="pay-link" disabled={checking} onClick={() => void checkPayment()}>{checking ? "Consultando..." : "Consultar pagamento"}</button>
    </div>;
    if (terminal) return <div className="pay-state">
      <h3>Pagamento não concluído</h3>
      <p>Esta cobrança está vencida, cancelada ou em processo de estorno. Consulte sua assinatura antes de tentar uma nova compra.</p>
      <button className="plan-continue" onClick={() => router.push("/configuracoes")}>Ver minha assinatura</button>
      {feedback}
    </div>;
    if (metodo === "PIX") {
      return (
        <div className="pay-state">
          <h3>Escaneie o QR Code</h3>
          <p>Abra o app do seu banco e escaneie o código, ou use o copia-e-cola.</p>
          {pix ? (
            <>
              <img className="pay-qr" src={`data:image/png;base64,${pix.encodedImage}`} alt="QR Code Pix" />
              <div className="pay-copy">
                <input className="form-input" readOnly value={pix.payload} aria-label="Código Pix copia-e-cola" />
                <Button variant="primary" onClick={handleCopyPix}>{copied ? "Copiado" : "Copiar"}</Button>
              </div>
            </>
          ) : (
            pixLoading ? <Spinner label="Gerando QR Code do Pix…" /> : <p role="status">O QR Code ainda não está disponível.</p>
          )}
          {pixError && <p role="alert" className="form-error">{pixError}</p>}
          {!pix && paymentId && <button className="pay-link" disabled={pixLoading} onClick={() => void loadPix(paymentId)}>Tentar carregar QR Code novamente</button>}
          <p className="pay-wait"><IconClockHour4 size={15} /> Aguardando o pagamento. O acesso é liberado automaticamente assim que ele for identificado.</p>
          {feedback}
        </div>
      );
    }
    if (metodo === "BOLETO") {
      return (
        <div className="pay-state">
          <IconFileText size={30} className="pay-state-icon" />
          <h3>Boleto gerado</h3>
          <p>A confirmação pode levar até 2 dias úteis depois do pagamento.</p>
          {(result.bankSlipUrl || result.invoiceUrl) && (
            <a href={result.bankSlipUrl || result.invoiceUrl} target="_blank" rel="noopener noreferrer" className="plan-continue pay-anchor">
              Visualizar boleto
            </a>
          )}
          <p className="pay-wait"><IconClockHour4 size={15} /> Assim que o pagamento for confirmado, seu acesso é liberado automaticamente.</p>
          {feedback}
        </div>
      );
    }
    return (
      <div className="pay-state">
        <IconClockHour4 size={30} className="pay-state-icon" />
        <h3>Aguardando confirmação</h3>
        <p>Estamos acompanhando seu pagamento. A liberação do acesso pode levar alguns instantes.</p>
        {feedback}
      </div>
    );
  }

  /* ── Formulário ── */
  return (
    <div className="pay-form">
      <div>
        <div className="form-label">Forma de pagamento</div>
        <div className="pay-methods" role="group" aria-label="Forma de pagamento">
          {METODOS.map((m) => (
            <button key={m.id} type="button" id={`pagamento-${m.id.toLowerCase()}`} aria-pressed={metodo === m.id} onClick={() => setMetodo(m.id)}>
              {m.nome}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="form-label" htmlFor="pagamento-cpf">CPF</label>
        <input id="pagamento-cpf" className="form-input" value={cpf} onChange={(e) => setCpf(maskCpf(e.target.value))} placeholder="000.000.000-00" inputMode="numeric" />
      </div>

      {isAnual && metodo === "CREDIT_CARD" && (
        <div>
          <label className="form-label" htmlFor="pagamento-parcelas">Parcelas</label>
          <select id="pagamento-parcelas" className="form-input" value={installments} onChange={(e) => setInstallments(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}x de {formatBRL(precoTotal / n)} {n === 1 ? "à vista" : "sem juros"}
              </option>
            ))}
          </select>
        </div>
      )}

      {metodo === "CREDIT_CARD" && (
        <div className="pay-card">
          <div>
            <label className="form-label" htmlFor="cartao-nome">Nome impresso no cartão</label>
            <input id="cartao-nome" className="form-input" value={cardHolderName} onChange={(e) => setCardHolderName(e.target.value)} placeholder="Como está no cartão" />
          </div>
          <div>
            <label className="form-label" htmlFor="cartao-numero">Número do cartão</label>
            <input id="cartao-numero" className="form-input" value={cardNumber} onChange={(e) => setCardNumber(maskCardNumber(e.target.value))} placeholder="0000 0000 0000 0000" inputMode="numeric" />
          </div>
          <div className="pay-row3">
            <input id="cartao-mes" aria-label="Mês de validade" className="form-input" value={cardExpiryMonth} onChange={(e) => setCardExpiryMonth(e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="MM" inputMode="numeric" />
            <input id="cartao-ano" aria-label="Ano de validade" className="form-input" value={cardExpiryYear} onChange={(e) => setCardExpiryYear(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="AAAA" inputMode="numeric" />
            <input id="cartao-cvv" aria-label="CVV" className="form-input" value={cardCvv} onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="CVV" inputMode="numeric" />
          </div>
          <div className="pay-row2">
            <input id="cartao-cep" aria-label="CEP" className="form-input" value={cardCep} onChange={(e) => setCardCep(maskCep(e.target.value))} placeholder="CEP" inputMode="numeric" />
            <input id="cartao-numero-endereco" aria-label="Número do endereço" className="form-input" value={cardAddressNumber} onChange={(e) => setCardAddressNumber(e.target.value)} placeholder="Número do endereço" />
          </div>
          <div>
            <label className="form-label" htmlFor="cartao-telefone">Telefone (com DDD)</label>
            <input id="cartao-telefone" className="form-input" value={cardPhone} onChange={(e) => setCardPhone(maskPhone(e.target.value))} placeholder="(00) 00000-0000" inputMode="numeric" />
          </div>
        </div>
      )}

      {/* Resumo */}
      <div className="pay-summary">
        <div className="pay-summary-row">
          <span>{isAnual ? "Plano Anual" : "Plano Completo (mensal)"}</span>
          {isAnual && <s>{formatBRL(PRECO_ANUAL_CHEIO)}</s>}
        </div>
        <div className="pay-summary-total">
          <span>Total</span>
          <b>
            {isAnual && metodo === "CREDIT_CARD" && installments > 1
              ? `${installments}x de ${formatBRL(parcelaValor)}`
              : `${formatBRL(precoTotal)}${isAnual ? "" : "/mês"}`}
          </b>
        </div>
        <p className="pay-summary-note">
          {isAnual
            ? `Economia de ${formatBRL(PRECO_ANUAL_CHEIO - precoTotal)} no ano. Cobrança única.`
            : "Cobrado todo mês automaticamente. Cancele quando quiser em Configurações."}
        </p>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}

      <button className="plan-continue" onClick={handleSubmit} disabled={loading}>
        {loading ? "Processando..." : metodo === "PIX" ? "Gerar Pix" : metodo === "BOLETO" ? "Gerar boleto" : "Pagar com cartão"}
      </button>
    </div>
  );
}
