"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminPageShell, S, useAdminSession } from "@/components/AdminShell";
import { makeAdminApi } from "@/lib/adminApi";
import { CARGOS, ROTULO_CARGO, linhasDaMatriz, type Cargo, type Nivel } from "@/lib/adminPermissoes";

interface Pessoa {
  id: string; nome: string; email: string; cargo: Cargo; ativo: boolean;
  totpAtivo: boolean; pendente: boolean; conviteValido: boolean; ultimoLogin: string | null;
}

const mono: React.CSSProperties = { fontFamily: "'IBM Plex Mono', monospace" };
const h2: React.CSSProperties = { margin: 0, fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.02rem", fontWeight: 600, color: "var(--text)" };
const rotulo: React.CSSProperties = { display: "block", fontSize: ".78rem", color: "var(--text-dim)", marginBottom: ".4rem", fontWeight: 600 };

const NIVEL: Record<Nivel, { texto: string; cor: string; fundo: string }> = {
  t: { texto: "Total", cor: "var(--green)", fundo: "rgba(63,207,142,.13)" },
  v: { texto: "Ver", cor: "var(--accent)", fundo: "color-mix(in srgb, var(--accent) 14%, transparent)" },
  n: { texto: "—", cor: "var(--text-dim)", fundo: "transparent" },
};

function statusDe(p: Pessoa): { texto: string; cor: string } {
  if (!p.ativo) return { texto: "Acesso desativado", cor: "var(--red)" };
  if (p.pendente) return { texto: p.conviteValido ? "Convite enviado, aguardando senha" : "Convite expirado", cor: "var(--accent)" };
  if (!p.totpAtivo) return { texto: "Falta ativar a 2ª etapa", cor: "var(--red)" };
  return { texto: "Verificação em 2 etapas ativa", cor: "var(--green)" };
}

function Conteudo() {
  const sessao = useAdminSession()!;
  const [equipe, setEquipe] = useState<Pessoa[] | null>(null);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [link, setLink] = useState<{ nome: string; url: string } | null>(null);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [cargo, setCargo] = useState<Cargo>("suporte");
  const [busy, setBusy] = useState(false);

  const carregar = useCallback(async () => {
    const d: any = await makeAdminApi().get("/api/admin/equipe");
    if (d.equipe) setEquipe(d.equipe);
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  const convidar = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setAviso(null);
    try {
      const d: any = await makeAdminApi().post("/api/admin/equipe", { nome, email, cargo });
      setLink({ nome: d.pessoa.nome, url: d.link });
      setNome(""); setEmail("");
      await carregar();
    } catch (err: any) {
      setAviso({ tipo: "erro", texto: err.message });
    } finally { setBusy(false); }
  };

  const acao = async (p: Pessoa, a: string, extra: object = {}, confirmacao?: string) => {
    if (confirmacao && !window.confirm(confirmacao)) return;
    setAviso(null);
    try {
      const d: any = await makeAdminApi().patch("/api/admin/equipe", { id: p.id, acao: a, ...extra });
      if (d.link) setLink({ nome: p.nome, url: d.link });
      setAviso({ tipo: "ok", texto: "Feito." });
      await carregar();
    } catch (err: any) {
      setAviso({ tipo: "erro", texto: err.message });
    }
  };

  const copiar = async () => { if (link) await navigator.clipboard?.writeText(link.url).catch(() => {}); setAviso({ tipo: "ok", texto: "Link copiado." }); };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <p style={{ margin: 0, fontSize: ".86rem", color: "var(--text-dim)", maxWidth: "64ch", lineHeight: 1.6 }}>
        Cada pessoa entra com a própria conta e só vê o que o cargo permite. Ações delicadas pedem a senha de novo.
      </p>

      {aviso && <div role={aviso.tipo === "erro" ? "alert" : "status"} style={{ fontSize: ".84rem", color: aviso.tipo === "ok" ? "var(--green)" : "var(--red)" }}>{aviso.texto}</div>}

      {link && (
        <div role="status" style={{ ...S.card, borderColor: "color-mix(in srgb, var(--accent) 45%, var(--border))", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: ".86rem", color: "var(--text)" }}>
            Link para <b>{link.nome}</b> definir a senha. Vale por 48 horas e aparece só agora, então envie por um canal seguro.
          </div>
          <code style={{ ...mono, fontSize: ".74rem", color: "var(--accent)", wordBreak: "break-all" }}>{link.url}</code>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={S.btn("primary")} onClick={copiar}>Copiar link</button>
            <button style={S.btn("ghost")} onClick={() => setLink(null)}>Fechar</button>
          </div>
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "flex-start" }}>
        <section style={{ ...S.card, flex: "1 1 420px", minWidth: 0, padding: "0.5rem 1.25rem 1rem" }}>
          <div style={{ padding: "0.9rem 0 0.4rem" }}><h2 style={h2}>Pessoas com acesso</h2></div>
          {!equipe ? <div style={{ color: "var(--text-dim)", padding: "1rem 0" }}>Carregando...</div> : equipe.map((p) => {
            const st = statusDe(p);
            const eu = p.id === sessao.staff.id;
            return (
              <div key={p.id} style={{ padding: "12px 0", borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 10, opacity: p.ativo ? 1 : 0.65 }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--sidebar-item-active-bg)", color: "var(--accent)", display: "grid", placeItems: "center", fontWeight: 700, flexShrink: 0 }}>{p.nome.slice(0, 1).toUpperCase()}</div>
                  <div style={{ flex: "1 1 180px", minWidth: 0 }}>
                    <div style={{ fontSize: ".9rem", fontWeight: 600, color: "var(--text)" }}>{p.nome}{eu && <span style={{ color: "var(--text-dim)", fontWeight: 400 }}> (você)</span>}</div>
                    <div style={{ fontSize: ".76rem", color: "var(--text-dim)", wordBreak: "break-all" }}>{p.email}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                    <label style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }} htmlFor={`cargo-${p.id}`}>Cargo de {p.nome}</label>
                    <select id={`cargo-${p.id}`} style={{ ...S.select, padding: ".3rem .5rem", fontSize: ".74rem", ...mono, textTransform: "uppercase" }} value={p.cargo} disabled={eu} onChange={(e) => acao(p, "cargo", { cargo: e.target.value })}>
                      {CARGOS.map((c) => <option key={c} value={c}>{ROTULO_CARGO[c]}</option>)}
                    </select>
                    <span style={{ fontSize: ".7rem", color: st.cor }}>{st.texto}</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button style={{ ...S.btn("ghost"), padding: ".3rem .7rem", fontSize: ".72rem" }} onClick={() => acao(p, "novoConvite", {}, `Gerar um novo link para ${p.nome} definir a senha? As sessões abertas dela serão encerradas.`)}>{p.pendente ? "Novo convite" : "Redefinir senha"}</button>
                  {!eu && p.totpAtivo && <button style={{ ...S.btn("ghost"), padding: ".3rem .7rem", fontSize: ".72rem" }} onClick={() => acao(p, "resetar2fa", {}, `Resetar a verificação em 2 etapas de ${p.nome}? Ela vai precisar configurar de novo no próximo acesso.`)}>Resetar 2 etapas</button>}
                  {!eu && (p.ativo
                    ? <button style={{ ...S.btn("danger"), padding: ".3rem .7rem", fontSize: ".72rem" }} onClick={() => acao(p, "desativar", {}, `Desativar o acesso de ${p.nome}? Ela será desconectada na hora.`)}>Desativar acesso</button>
                    : <button style={{ ...S.btn("ghost"), padding: ".3rem .7rem", fontSize: ".72rem" }} onClick={() => acao(p, "ativar")}>Reativar acesso</button>)}
                </div>
              </div>
            );
          })}
        </section>

        <form onSubmit={convidar} style={{ ...S.card, flex: "1 1 280px", minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={h2}>Convidar pessoa</h2>
          <div>
            <label style={rotulo} htmlFor="conv-nome">Nome</label>
            <input id="conv-nome" style={S.input} value={nome} onChange={(e) => setNome(e.target.value)} required />
          </div>
          <div>
            <label style={rotulo} htmlFor="conv-email">E-mail</label>
            <input id="conv-email" style={S.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label style={rotulo} htmlFor="conv-cargo">Cargo</label>
            <select id="conv-cargo" style={{ ...S.select, width: "100%" }} value={cargo} onChange={(e) => setCargo(e.target.value as Cargo)}>
              {CARGOS.map((c) => <option key={c} value={c}>{ROTULO_CARGO[c]}</option>)}
            </select>
          </div>
          <button type="submit" style={{ ...S.btn("primary"), opacity: busy ? 0.6 : 1 }} disabled={busy}>{busy ? "Criando..." : "Gerar convite"}</button>
        </form>
      </div>

      <section style={{ ...S.card, padding: "0.5rem 1.25rem 1.1rem", overflowX: "auto" }}>
        <div style={{ padding: "0.9rem 0 0.6rem" }}><h2 style={h2}>O que cada cargo pode fazer</h2></div>
        <table style={{ width: "100%", minWidth: 520, borderCollapse: "collapse", fontSize: ".82rem" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", padding: "8px 6px", ...mono, fontSize: ".6rem", letterSpacing: ".1em", textTransform: "uppercase", color: "var(--text-dim)", fontWeight: 600 }}>Área</th>
              {CARGOS.map((c) => <th key={c} style={{ padding: "8px 6px", ...mono, fontSize: ".6rem", letterSpacing: ".08em", textTransform: "uppercase", color: "var(--accent)", fontWeight: 600, textAlign: "center" }}>{ROTULO_CARGO[c]}</th>)}
            </tr>
          </thead>
          <tbody>
            {linhasDaMatriz().map((l) => (
              <tr key={l.area} style={{ borderTop: "1px solid var(--border)" }}>
                <td style={{ padding: "10px 6px", fontWeight: 500, color: "var(--text)" }}>{l.rotulo}</td>
                {l.niveis.map((n, i) => (
                  <td key={i} style={{ padding: "10px 6px", textAlign: "center" }}>
                    <span style={{ display: "inline-block", minWidth: 54, fontSize: ".68rem", fontWeight: 600, padding: "3px 8px", borderRadius: 6, color: NIVEL[n].cor, background: NIVEL[n].fundo }}>{NIVEL[n].texto}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: 12, fontSize: ".76rem", color: "var(--text-dim)", lineHeight: 1.6 }}>
          <b style={{ color: "var(--text)" }}>Total</b> = ver e alterar · <b style={{ color: "var(--text)" }}>Ver</b> = só leitura · <b style={{ color: "var(--text)" }}>—</b> = sem acesso (a tela some do menu e a API recusa).
        </div>
      </section>
    </div>
  );
}

export default function EquipePage() {
  return (
    <AdminPageShell activeId="equipe" title="Equipe e cargos">
      <Conteudo />
    </AdminPageShell>
  );
}
