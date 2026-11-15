"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AdminPageShell, S } from "@/components/AdminShell";
import { getAdminToken } from "@/lib/adminToken";
import { makeAdminApi } from "@/lib/adminApi";
import { IconBell, IconSend, IconHistory, IconX, IconEye, IconAlertCircle, IconCheck } from "@tabler/icons-react";

// ─── Tipos ───────────────────────────────────────────────────────────────────
interface Notification {
  _id: string;
  titulo: string;
  mensagem: string;
  tipo: "sistema" | "conteudo" | "manutencao";
  link: string | null;
  targetUserId: string | null;
  criadoPor: string;
  totalDestinatarios: number;
  createdAt: string;
}

const TIPO_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  sistema:    { label: "Sistema",    color: "var(--accent)", bg: "color-mix(in srgb, var(--accent) 12%, transparent)" },
  conteudo:   { label: "Conteúdo",   color: "var(--green)", bg: "color-mix(in srgb, var(--green) 12%, transparent)" },
  manutencao: { label: "Manutenção", color: "var(--accent)", bg: "color-mix(in srgb, var(--accent) 12%, transparent)" },
  boas_vindas:{ label: "Boas-vindas",color: "#a78bfa", bg: "rgba(167,139,250,.12)" },
};

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch { return iso; }
}

// ─── Modal de Preview ─────────────────────────────────────────────────────────
function PreviewModal({
  titulo, mensagem, tipo, link, totalAlunos, sending, onConfirm, onClose,
}: {
  titulo: string;
  mensagem: string;
  tipo: string;
  link: string;
  totalAlunos: number;
  sending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const tipoInfo = TIPO_LABELS[tipo] || TIPO_LABELS.sistema;
  return (
    <div
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,.75)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 9999, padding: "1rem",
        animation: "fadeIn .2s ease",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid color-mix(in srgb, var(--accent) 20%, transparent)",
          borderRadius: 16,
          padding: "2rem",
          maxWidth: 520,
          width: "100%",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <IconEye size={20} color="var(--accent)" />
            <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "var(--text)", fontFamily: "'Syne', sans-serif" }}>
              Preview do Aviso
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-dim)", padding: 4 }}
          >
            <IconX size={18} />
          </button>
        </div>

        {/* Contagem de destinatários */}
        <div
          style={{
            background: "color-mix(in srgb, var(--accent) 10%, transparent)",
            border: "1px solid color-mix(in srgb, var(--accent) 25%, transparent)",
            borderRadius: 10,
            padding: "0.75rem 1rem",
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: "1.25rem",
          }}
        >
          <IconAlertCircle size={18} color="var(--accent)" />
          <span style={{ fontSize: ".85rem", color: "var(--accent)", fontWeight: 600 }}>
            Esta notificação será enviada para{" "}
            <strong style={{ fontSize: "1rem" }}>{totalAlunos.toLocaleString("pt-BR")}</strong> alunos.
          </span>
        </div>

        {/* Preview da notificação como aparece no sino */}
        <div
          style={{
            background: "var(--surface2)",
            border: "1px solid color-mix(in srgb, var(--accent) 15%, transparent)",
            borderRadius: 12,
            padding: "1.1rem 1.25rem",
            marginBottom: "1.25rem",
          }}
        >
          {/* Tipo badge */}
          <span
            style={{
              display: "inline-block",
              fontSize: ".65rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: ".05em",
              color: tipoInfo.color,
              background: tipoInfo.bg,
              padding: "2px 8px",
              borderRadius: 6,
              marginBottom: ".6rem",
            }}
          >
            {tipoInfo.label}
          </span>
          <h3 style={{ margin: "0 0 .4rem 0", fontSize: ".95rem", fontWeight: 700, color: "var(--text)" }}>
            {titulo || "Sem título"}
          </h3>
          <p style={{ margin: 0, fontSize: ".82rem", color: "var(--text-dim)", lineHeight: 1.5 }}>
            {mensagem || "Sem mensagem"}
          </p>
          {link && (
            <div style={{ marginTop: ".6rem", fontSize: ".75rem", color: "var(--accent)" }}>
              🔗 {link}
            </div>
          )}
        </div>

        {/* Botões de ação */}
        <div style={{ display: "flex", gap: ".75rem" }}>
          <button style={{ ...S.btn("ghost"), flex: 1 }} onClick={onClose} disabled={sending}>
            Cancelar
          </button>
          <button
            style={{ ...S.btn("primary"), flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
            onClick={onConfirm}
            disabled={sending}
          >
            {sending ? (
              <span>Enviando...</span>
            ) : (
              <>
                <IconSend size={15} /> Enviar para todos
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Página principal ─────────────────────────────────────────────────────────
export default function AvisosPage() {

  // Form state
  const [titulo, setTitulo] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [tipo, setTipo] = useState<"sistema" | "conteudo" | "manutencao">("sistema");
  const [link, setLink] = useState("");

  // UI state
  const [showPreview, setShowPreview] = useState(false);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);

  // Histórico
  const [history, setHistory] = useState<Notification[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [totalAlunos, setTotalAlunos] = useState(0);

  const loadHistory = useCallback(async () => {
    const token = getAdminToken();
    if (!token) return;
    setLoadingHistory(true);
    try {
      const data = await makeAdminApi(token).get("/api/admin/notifications");
      if (Array.isArray(data)) {
        setHistory(data);
        // Pega totalDestinatarios do registro mais recente como proxy de total de alunos
        if (data.length > 0) setTotalAlunos((data[0] as any).totalDestinatarios || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadHistory(); }, [loadHistory]);

  const showToast = (msg: string, kind: "ok" | "err") => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSend = async () => {
    const token = getAdminToken();
    if (!token) return;
    setSending(true);
    try {
      const res: any = await makeAdminApi(token).post("/api/admin/notifications", {
        titulo: titulo.trim(),
        mensagem: mensagem.trim(),
        tipo,
        link: link.trim() || null,
      });

      if (res && res._id) {
        showToast(`Aviso enviado com sucesso para ${(res.totalDestinatarios || 0).toLocaleString("pt-BR")} alunos!`, "ok");
        setTitulo("");
        setMensagem("");
        setLink("");
        setTipo("sistema");
        setShowPreview(false);
        loadHistory();
      } else {
        throw new Error("Resposta inesperada");
      }
    } catch (err: any) {
      showToast(err?.message || "Erro ao enviar notificação.", "err");
    } finally {
      setSending(false);
    }
  };

  const canPreview = titulo.trim().length > 0 && mensagem.trim().length > 0;

  return (
    <AdminPageShell activeId="avisos" title="Avisos & Notificações">
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:none } }
        @keyframes toastIn { from { opacity:0; transform:translateX(20px) } to { opacity:1; transform:none } }
      `}</style>

      {/* Toast */}
      {toast && (
        <div
          style={{
            position: "fixed", bottom: "1.5rem", right: "1.5rem", zIndex: 10000,
            background: toast.kind === "ok" ? "color-mix(in srgb, var(--green) 18%, var(--surface))" : "color-mix(in srgb, var(--red) 18%, var(--surface))",
            border: `1px solid ${toast.kind === "ok" ? "var(--green)" : "var(--red)"}`,
            borderRadius: 10, padding: ".75rem 1.1rem",
            display: "flex", alignItems: "center", gap: ".6rem",
            color: toast.kind === "ok" ? "var(--green)" : "var(--red)",
            fontSize: ".85rem", fontWeight: 600, boxShadow: "0 8px 24px rgba(0,0,0,.4)",
            animation: "toastIn .25s ease",
          }}
        >
          {toast.kind === "ok" ? <IconCheck size={16} /> : <IconAlertCircle size={16} />}
          {toast.msg}
        </div>
      )}

      {/* Preview modal */}
      {showPreview && (
        <PreviewModal
          titulo={titulo}
          mensagem={mensagem}
          tipo={tipo}
          link={link}
          totalAlunos={totalAlunos}
          sending={sending}
          onConfirm={handleSend}
          onClose={() => setShowPreview(false)}
        />
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: "1.5rem", alignItems: "start" }}>

        {/* ── Formulário de envio ── */}
        <div style={{ ...S.card, display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: ".25rem" }}>
            <IconBell size={20} color="var(--accent)" />
            <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "var(--text)", fontFamily: "'Syne', sans-serif" }}>
              Novo Aviso
            </h2>
          </div>

          {/* Tipo */}
          <div>
            <label style={{ display: "block", fontSize: ".75rem", color: "var(--text-dim)", marginBottom: ".4rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" }}>
              Tipo de notificação
            </label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as any)}
              style={{ ...S.select, width: "100%" }}
            >
              <option value="sistema">Sistema (informativo geral)</option>
              <option value="manutencao">Manutenção (aviso urgente)</option>
              <option value="conteudo">Conteúdo (novo material)</option>
            </select>
          </div>

          {/* Título */}
          <div>
            <label style={{ display: "block", fontSize: ".75rem", color: "var(--text-dim)", marginBottom: ".4rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" }}>
              Título <span style={{ color: "var(--red)" }}>*</span>
            </label>
            <input
              type="text"
              placeholder="Ex: Manutenção programada para hoje à noite"
              maxLength={120}
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              style={S.input}
            />
            <div style={{ fontSize: ".7rem", color: "var(--text-dim)", marginTop: ".3rem", textAlign: "right" }}>
              {titulo.length}/120
            </div>
          </div>

          {/* Mensagem */}
          <div>
            <label style={{ display: "block", fontSize: ".75rem", color: "var(--text-dim)", marginBottom: ".4rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" }}>
              Mensagem <span style={{ color: "var(--red)" }}>*</span>
            </label>
            <textarea
              placeholder="Descreva o aviso com mais detalhes..."
              maxLength={500}
              rows={4}
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              style={{ ...S.input, resize: "vertical", minHeight: 80 }}
            />
            <div style={{ fontSize: ".7rem", color: "var(--text-dim)", marginTop: ".3rem", textAlign: "right" }}>
              {mensagem.length}/500
            </div>
          </div>

          {/* Link opcional */}
          <div>
            <label style={{ display: "block", fontSize: ".75rem", color: "var(--text-dim)", marginBottom: ".4rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" }}>
              Link (opcional)
            </label>
            <input
              type="text"
              placeholder="Ex: /cursos ou /planos"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              style={S.input}
            />
          </div>

          {/* Botão Preview */}
          <button
            style={{
              ...S.btn("primary"),
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              padding: ".75rem 1.25rem",
              opacity: canPreview ? 1 : 0.4,
              cursor: canPreview ? "pointer" : "not-allowed",
            }}
            onClick={() => { if (canPreview) setShowPreview(true); }}
            disabled={!canPreview}
          >
            <IconEye size={16} />
            Visualizar e Enviar
          </button>

          {!canPreview && (
            <p style={{ margin: 0, fontSize: ".75rem", color: "var(--text-dim)", textAlign: "center" }}>
              Preencha título e mensagem para continuar.
            </p>
          )}
        </div>

        {/* ── Histórico de notificações ── */}
        <div style={{ ...S.card }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "1.25rem" }}>
            <IconHistory size={20} color="var(--accent)" />
            <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "var(--text)", fontFamily: "'Syne', sans-serif" }}>
              Histórico de Avisos
            </h2>
            <span
              style={{
                marginLeft: "auto",
                fontSize: ".7rem", fontWeight: 700, color: "var(--text-dim)",
                background: "color-mix(in srgb, var(--accent) 10%, transparent)", padding: "2px 8px", borderRadius: 6,
              }}
            >
              {history.length} registros
            </span>
          </div>

          {loadingHistory ? (
            <div style={{ color: "var(--text-dim)", fontSize: ".85rem", textAlign: "center", padding: "2rem" }}>
              Carregando...
            </div>
          ) : history.length === 0 ? (
            <div style={{ color: "var(--text-dim)", fontSize: ".85rem", textAlign: "center", padding: "2rem" }}>
              Nenhum aviso enviado ainda.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: ".75rem", maxHeight: 480, overflowY: "auto" }}>
              {history.map((n) => {
                const tipoInfo = TIPO_LABELS[n.tipo] || TIPO_LABELS.sistema;
                return (
                  <div
                    key={n._id}
                    style={{
                      background: "var(--surface2)",
                      border: "1px solid color-mix(in srgb, var(--accent) 10%, transparent)",
                      borderRadius: 10,
                      padding: ".85rem 1rem",
                      animation: "fadeIn .2s ease",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: ".4rem", flexWrap: "wrap", gap: ".4rem" }}>
                      <span
                        style={{
                          fontSize: ".65rem", fontWeight: 700, textTransform: "uppercase",
                          letterSpacing: ".05em", color: tipoInfo.color, background: tipoInfo.bg,
                          padding: "2px 8px", borderRadius: 6,
                        }}
                      >
                        {tipoInfo.label}
                      </span>
                      <div style={{ display: "flex", gap: ".75rem", alignItems: "center" }}>
                        <span style={{ fontSize: ".68rem", color: "var(--text-dim)" }}>
                          👥 {(n.totalDestinatarios || 0).toLocaleString("pt-BR")} destinatários
                        </span>
                        <span style={{ fontSize: ".68rem", color: "var(--text-dim)" }}>
                          {fmtDate(n.createdAt)}
                        </span>
                      </div>
                    </div>

                    <h4 style={{ margin: "0 0 .25rem 0", fontSize: ".88rem", fontWeight: 700, color: "var(--text)" }}>
                      {n.titulo}
                    </h4>
                    <p style={{ margin: 0, fontSize: ".78rem", color: "var(--text-dim)", lineHeight: 1.4 }}>
                      {n.mensagem}
                    </p>
                    {n.link && (
                      <div style={{ marginTop: ".35rem", fontSize: ".7rem", color: "var(--accent)" }}>
                        🔗 {n.link}
                      </div>
                    )}
                    <div style={{ marginTop: ".4rem", fontSize: ".68rem", color: "var(--text-dim)" }}>
                      por {n.criadoPor} · {n.targetUserId ? "Privada" : "Broadcast global"}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AdminPageShell>
  );
}
