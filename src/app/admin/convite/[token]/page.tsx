"use client";
import { siteConfig } from '@/config/site';


import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { S } from "@/components/AdminShell";

export default function ConvitePage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [quem, setQuem] = useState<{ nome: string; email: string } | null>(null);
  const [invalido, setInvalido] = useState("");
  const [senha, setSenha] = useState("");
  const [repetir, setRepetir] = useState("");
  const [erro, setErro] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/convite?token=${encodeURIComponent(token)}`)
      .then(async (r) => { const d = await r.json().catch(() => ({})); if (r.ok) setQuem(d); else setInvalido(d.error || "Convite inválido."); })
      .catch(() => setInvalido("Erro de conexão."));
  }, [token]);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    if (senha !== repetir) { setErro("As senhas não são iguais."); return; }
    setBusy(true);
    const r = await fetch("/api/admin/convite", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, senha }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErro(d.error || "Não foi possível salvar a senha."); return; }
    router.replace("/admin");
  };

  const rotulo: React.CSSProperties = { display: "block", fontSize: ".78rem", color: "var(--text-dim)", marginBottom: ".4rem", fontWeight: 600 };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, overflowY: "auto" }}>
      <div style={{ width: "100%", maxWidth: 400, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 18, padding: "2rem 1.75rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "1.25rem" }}>
          <div style={{ width: 28, height: 28, borderRadius: "50%", border: "3px solid var(--accent)", boxSizing: "border-box" }} />
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "1.05rem", color: "var(--text)" }}>{siteConfig.name}</div>
        </div>
        {invalido ? (
          <>
            <h1 style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.3rem", color: "var(--text)" }}>Convite indisponível</h1>
            <p style={{ color: "var(--text-dim)", fontSize: ".88rem", lineHeight: 1.6 }}>{invalido}</p>
          </>
        ) : !quem ? (
          <div style={{ color: "var(--text-dim)" }}>Verificando convite...</div>
        ) : (
          <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div>
              <h1 style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.4rem", letterSpacing: "-.02em", color: "var(--text)" }}>Olá, {quem.nome.split(" ")[0]}</h1>
              <p style={{ margin: "6px 0 0", fontSize: ".84rem", color: "var(--text-dim)" }}>Crie a senha da sua conta ({quem.email}). Depois você vai ligar a verificação em 2 etapas.</p>
            </div>
            <div>
              <label style={rotulo} htmlFor="ns">Senha (10+ caracteres, com letras e números)</label>
              <input id="ns" style={S.input} type="password" autoComplete="new-password" minLength={10} value={senha} onChange={(e) => setSenha(e.target.value)} required autoFocus />
            </div>
            <div>
              <label style={rotulo} htmlFor="rs">Repita a senha</label>
              <input id="rs" style={S.input} type="password" autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} required />
            </div>
            {erro && <div role="alert" style={{ fontSize: ".8rem", color: "var(--red)" }}>{erro}</div>}
            <button type="submit" disabled={busy} style={{ ...S.btn("primary"), padding: ".75rem", opacity: busy ? 0.6 : 1 }}>{busy ? "Salvando..." : "Salvar senha e entrar"}</button>
          </form>
        )}
      </div>
    </div>
  );
}
