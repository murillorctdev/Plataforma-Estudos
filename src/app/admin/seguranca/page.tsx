"use client";

import React, { useState } from "react";
import { AdminPageShell, S, useAdminSession } from "@/components/AdminShell";

const rotulo: React.CSSProperties = { display: "block", fontSize: ".78rem", color: "var(--text-dim)", marginBottom: ".4rem", fontWeight: 600 };
const h2: React.CSSProperties = { margin: 0, fontFamily: "var(--font-display)", fontSize: "1.05rem", fontWeight: 600, color: "var(--text)" };

async function chamar(url: string, corpo: object) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  const d = await r.json().catch(() => ({}));
  return { ok: r.ok, d };
}

function DuasEtapas() {
  const sessao = useAdminSession()!;
  const [qr, setQr] = useState<{ segredo: string; qr: string } | null>(null);
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [busy, setBusy] = useState(false);

  const iniciar = async () => {
    setBusy(true); setErro("");
    const { ok, d } = await chamar("/api/admin/2fa", { acao: "iniciar" });
    setBusy(false);
    if (!ok) { setErro(d.error || "Não foi possível gerar o QR code."); return; }
    setQr(d);
  };

  const confirmar = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErro("");
    const { ok, d } = await chamar("/api/admin/2fa", { acao: "confirmar", codigo });
    setBusy(false);
    if (!ok) { setErro(d.error || "Código incorreto."); return; }
    window.location.assign("/admin");
  };

  return (
    <section style={{ ...S.card, display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <h2 style={h2}>Verificação em 2 etapas</h2>
        <span style={{ ...S.badge(sessao.staff.totpAtivo ? "ok" : "free"), background: sessao.staff.totpAtivo ? "color-mix(in srgb, var(--mint) 14%, transparent)" : "color-mix(in srgb, var(--coral) 14%, transparent)", color: sessao.staff.totpAtivo ? "var(--green)" : "var(--red)" }}>
          {sessao.staff.totpAtivo ? "Ativa" : "Desligada"}
        </span>
      </div>

      {sessao.staff.totpAtivo ? (
        <p style={{ margin: 0, fontSize: ".86rem", color: "var(--text-dim)", lineHeight: 1.6 }}>
          Seu login pede, além da senha, o código do app autenticador. Se trocar de celular ou perder o acesso ao app, peça ao Dono para resetar a sua verificação.
        </p>
      ) : (
        <>
          {sessao.precisaConfigurar2fa && (
            <div role="status" style={{ padding: "10px 12px", borderRadius: 10, background: "color-mix(in srgb, var(--accent) 14%, transparent)", border: "1px solid color-mix(in srgb, var(--accent) 35%, transparent)", color: "var(--text)", fontSize: ".84rem" }}>
              Para usar o painel é obrigatório ligar a verificação em 2 etapas. Leva um minuto.
            </div>
          )}
          {!qr ? (
            <>
              <ol style={{ margin: 0, paddingLeft: 18, fontSize: ".86rem", color: "var(--text-dim)", lineHeight: 1.8 }}>
                <li>Instale o app <b style={{ color: "var(--text)" }}>Google Authenticator</b> (ou Microsoft Authenticator, Authy) no celular.</li>
                <li>Clique em &quot;Gerar QR code&quot; e leia com o app.</li>
                <li>Digite aqui o código de 6 dígitos que o app mostrar.</li>
              </ol>
              <div><button style={{ ...S.btn("primary"), opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={iniciar}>{busy ? "Gerando..." : "Gerar QR code"}</button></div>
            </>
          ) : (
            <form onSubmit={confirmar} style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr.qr} alt="QR code para o app autenticador" width={180} height={180} style={{ borderRadius: 10, background: "#fff", padding: 6 }} />
              <div style={{ flex: "1 1 240px", display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
                <div style={{ fontSize: ".8rem", color: "var(--text-dim)", lineHeight: 1.6 }}>
                  Sem câmera? Digite esta chave no app:<br />
                  <code style={{ fontFamily: "var(--font-mono)", color: "var(--text)", wordBreak: "break-all", fontSize: ".82rem" }}>{qr.segredo}</code>
                </div>
                <div>
                  <label style={rotulo} htmlFor="codigo2fa">Código de 6 dígitos</label>
                  <input id="codigo2fa" style={{ ...S.input, maxWidth: 200, fontFamily: "var(--font-mono)", fontSize: "1.1rem", letterSpacing: ".25em", textAlign: "center" }} inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={codigo} onChange={(e) => setCodigo(e.target.value)} required autoFocus />
                </div>
                <div><button type="submit" style={{ ...S.btn("primary"), opacity: busy ? 0.6 : 1 }} disabled={busy}>{busy ? "Confirmando..." : "Ativar verificação"}</button></div>
              </div>
            </form>
          )}
          {erro && <div role="alert" style={{ fontSize: ".8rem", color: "var(--red)" }}>{erro}</div>}
        </>
      )}
    </section>
  );
}

function TrocarSenha() {
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { ok, d } = await chamar("/api/admin/senha", { atual, nova });
    setBusy(false);
    if (!ok) { setMsg({ tipo: "erro", texto: d.error || "Não foi possível trocar a senha." }); return; }
    setAtual(""); setNova("");
    setMsg({ tipo: "ok", texto: "Senha trocada. Os outros aparelhos conectados foram desconectados." });
  };

  return (
    <form onSubmit={enviar} style={{ ...S.card, display: "flex", flexDirection: "column", gap: 14 }}>
      <h2 style={h2}>Trocar senha</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
        <div style={{ flex: "1 1 220px" }}>
          <label style={rotulo} htmlFor="senha-atual">Senha atual</label>
          <input id="senha-atual" style={S.input} type="password" autoComplete="current-password" value={atual} onChange={(e) => setAtual(e.target.value)} required />
        </div>
        <div style={{ flex: "1 1 220px" }}>
          <label style={rotulo} htmlFor="senha-nova">Nova senha (10+ caracteres, com letras e números)</label>
          <input id="senha-nova" style={S.input} type="password" autoComplete="new-password" minLength={10} value={nova} onChange={(e) => setNova(e.target.value)} required />
        </div>
      </div>
      {msg && <div role={msg.tipo === "erro" ? "alert" : "status"} style={{ fontSize: ".82rem", color: msg.tipo === "ok" ? "var(--green)" : "var(--red)" }}>{msg.texto}</div>}
      <div><button type="submit" style={{ ...S.btn("primary"), opacity: busy ? 0.6 : 1 }} disabled={busy}>{busy ? "Salvando..." : "Trocar senha"}</button></div>
    </form>
  );
}

function Conteudo() {
  const sessao = useAdminSession()!;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", maxWidth: 760 }}>
      <div style={{ fontSize: ".86rem", color: "var(--text-dim)" }}>
        Conta: <b style={{ color: "var(--text)" }}>{sessao.staff.email}</b>
      </div>
      <DuasEtapas />
      <TrocarSenha />
    </div>
  );
}

export default function SegurancaPage() {
  return (
    <AdminPageShell activeId="seguranca" title="Segurança da conta">
      <Conteudo />
    </AdminPageShell>
  );
}
