"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AdminPageShell, S } from "@/components/AdminShell";
import { getAdminToken } from "@/lib/adminToken";
import { makeAdminApi } from "@/lib/adminApi";

interface Payment {
  customer: string;
  amount: number;
  method: string;
  date: string;
  status: string;
}

interface FinData {
  mrr: number;
  recentes: Payment[];
  warning?: string;
}

const STATUS: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Pendente", color: "var(--accent)" },
  AWAITING_RISK_ANALYSIS: { label: "Em análise", color: "var(--blue)" },
  CONFIRMED: { label: "Confirmado", color: "var(--green)" },
  RECEIVED: { label: "Recebido", color: "var(--green)" },
  RECEIVED_IN_CASH: { label: "Recebido em dinheiro", color: "var(--green)" },
  OVERDUE: { label: "Vencido", color: "var(--red)" },
  REFUNDED: { label: "Estornado", color: "var(--text-dim)" },
  REFUND_REQUESTED: { label: "Estorno solicitado", color: "var(--blue)" },
  REFUND_IN_PROGRESS: { label: "Estorno em andamento", color: "var(--blue)" },
  CHARGEBACK_REQUESTED: { label: "Contestação solicitada", color: "var(--red)" },
  CHARGEBACK_DISPUTE: { label: "Em contestação", color: "var(--red)" },
  AWAITING_CHARGEBACK_REVERSAL: { label: "Aguardando reversão", color: "var(--blue)" },
  DUNNING_REQUESTED: { label: "Em recuperação", color: "var(--red)" },
  DUNNING_RECEIVED: { label: "Recuperado", color: "var(--green)" },
  DELETED: { label: "Cancelado", color: "var(--text-dim)" },
  CANCELED: { label: "Cancelado", color: "var(--text-dim)" },
};

export default function FinanceiroPage() {
  const [data, setData] = useState<FinData | null>(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const visible = (data?.recentes ?? []).filter(p => (!method || p.method === method) && (!status || p.status === status) && (!from || p.date.slice(0, 10) >= from) && (!to || p.date.slice(0, 10) <= to));

  const load = useCallback(async () => {
    const token = getAdminToken();
    if (!token) return;
    setLoading(true);
    const res = await makeAdminApi(token).get("/api/admin/financeiro");
    if (res && typeof res.mrr === "number") {
      setData(res);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <AdminPageShell activeId="financeiro" title="Financeiro" backHref="/admin">
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700 }}>Assinaturas e cobranças</h2>
        <button style={S.btn("ghost")} onClick={load} disabled={loading}>Atualizar dados</button>
      </div>

      {loading ? (
        <div style={{ color: "var(--text-dim)", padding: "2rem", textAlign: "center" }}>Carregando dados financeiros...</div>
      ) : !data ? (
        <div style={{ color: "var(--red)", padding: "2rem", textAlign: "center" }}>Erro ao carregar dados do Asaas.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {data.warning && (
            <div style={{ background: "color-mix(in srgb, var(--accent) 15%, transparent)", border: "1px solid color-mix(in srgb, var(--accent) 30%, transparent)", padding: "1rem", borderRadius: 8, color: "var(--accent)", fontSize: "0.85rem" }}>
              ⚠️ {data.warning}
            </div>
          )}

          {/* MRR Card */}
          <div style={{ ...S.card, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1.5rem 2rem", background: "linear-gradient(135deg, color-mix(in srgb, var(--accent) 10%, transparent), color-mix(in srgb, var(--accent) 5%, transparent))" }}>
            <div>
              <div style={{ fontSize: "0.85rem", color: "var(--text-dim)", marginBottom: "0.25rem", fontWeight: 600 }}>Receita mensal recorrente</div>
              <div style={{ fontSize: "2.5rem", fontWeight: 700, color: "var(--green)", fontFamily: "'Space Grotesk', sans-serif" }}>
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(data.mrr)}
              </div>
            </div>
          </div>

          <div style={S.card}>
            <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "1rem" }}>Cobranças recentes</h3>
            <p style={{ color: "var(--text-dim)", fontSize: ".85rem" }}>Filtros sobre as últimas 100 cobranças consultadas, por data de vencimento. A receita recorrente considera as assinaturas ativas e não muda com estes filtros.</p>
            <div className="finance-filters">
              <label>Método<select aria-label="Método" style={S.select} value={method} onChange={e => setMethod(e.target.value)}><option value="">Todos</option>{["Pix", "Cartão", "Boleto", "Outro"].map(m => <option key={m}>{m}</option>)}</select></label>
              <label>Status<select aria-label="Status" style={S.select} value={status} onChange={e => setStatus(e.target.value)}><option value="">Todos</option>{Object.entries(STATUS).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}</select></label>
              <label>De<input aria-label="De" type="date" style={S.input} value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} /></label>
              <label>Até<input aria-label="Até" type="date" style={S.input} value={to} min={from || undefined} onChange={e => setTo(e.target.value)} /></label>
              <button style={S.btn("ghost")} onClick={() => { setMethod(""); setStatus(""); setFrom(""); setTo(""); }}>Limpar filtros</button>
            </div>
            <div role="region" aria-label="Cobranças recentes" tabIndex={0} style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: ".85rem" }}>
              <thead>
                <tr style={{ color: "var(--text-dim)" }}>
                  {["Cliente (ID)", "Vencimento", "Valor", "Método", "Status"].map((h) => (
                    <th key={h} style={{ textAlign: "left", padding: ".5rem .75rem", borderBottom: "1px solid color-mix(in srgb, var(--accent) 10%, transparent)", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr><td colSpan={5} style={{ padding: "1.5rem", color: "var(--text-dim)", textAlign: "center" }}>Nenhuma cobrança encontrada para estes filtros.</td></tr>
                ) : visible.map((p, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid color-mix(in srgb, var(--accent) 6%, transparent)" }}>
                    <td style={{ padding: ".75rem", fontWeight: 600 }}>{p.customer}</td>
                    <td style={{ padding: ".75rem", color: "var(--text-dim)", whiteSpace: "nowrap" }}>{p.date.slice(0, 10).split("-").reverse().join("/")}</td>
                    <td style={{ padding: ".75rem", fontWeight: 600, color: "var(--text)" }}>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(p.amount)}</td>
                    <td style={{ padding: ".75rem" }}>
                      <span style={{ ...S.badge(p.method === 'Pix' ? 'free' : 'premium'), background: "color-mix(in srgb, var(--accent) 8%, transparent)", color: "var(--text-dim)" }}>
                        {p.method}
                      </span>
                    </td>
                    <td style={{ padding: ".75rem" }}>
                      <span style={{ 
                        ...S.badge('premium'), 
                        background: `color-mix(in srgb, ${STATUS[p.status]?.color || 'var(--text-dim)'} 12%, transparent)`,
                        color: STATUS[p.status]?.color || 'var(--text-dim)', whiteSpace: "nowrap",
                      }}>
                        {STATUS[p.status]?.label || "Outro status"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}
    </AdminPageShell>
  );
}
