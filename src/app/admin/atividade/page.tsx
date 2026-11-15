"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminPageShell, S } from "@/components/AdminShell";
import { ROTULO_CARGO, type Cargo } from "@/lib/adminPermissoes";
import { makeAdminApi } from "@/lib/adminApi";

interface Item { id: string; nome: string; cargo: string; acao: string; detalhe: string; ip: string; quando: string }

function Conteudo() {
  const [itens, setItens] = useState<Item[] | null>(null);
  const [pagina, setPagina] = useState(1);
  const [paginas, setPaginas] = useState(1);
  const [total, setTotal] = useState(0);

  const carregar = useCallback(async (p: number) => {
    const d: any = await makeAdminApi().get(`/api/admin/atividade?pagina=${p}&limite=30`);
    if (d.itens) { setItens(d.itens); setPaginas(d.paginas); setTotal(d.total); }
  }, []);

  useEffect(() => { carregar(pagina); }, [pagina, carregar]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <p style={{ margin: 0, fontSize: ".86rem", color: "var(--text-dim)", maxWidth: "62ch", lineHeight: 1.6 }}>
        Tudo que a equipe faz no painel fica anotado aqui: quem fez, o quê e quando. Serve para descobrir de onde veio uma mudança.
      </p>
      <div style={{ ...S.card, padding: "0.5rem 1.25rem" }}>
        {!itens ? (
          <div style={{ padding: "1.5rem", color: "var(--text-dim)" }}>Carregando...</div>
        ) : itens.length === 0 ? (
          <div style={{ padding: "1.5rem", color: "var(--text-dim)" }}>Ainda sem atividade registrada.</div>
        ) : itens.map((a, i) => (
          <div key={a.id} style={{ display: "flex", gap: 12, alignItems: "center", padding: "11px 0", borderTop: i ? "1px solid var(--border)" : "none", fontSize: ".84rem", flexWrap: "wrap" }}>
            <span style={{ width: 30, height: 30, borderRadius: "50%", background: "var(--bg3)", display: "grid", placeItems: "center", fontSize: ".74rem", fontWeight: 700, flexShrink: 0, color: "var(--text)" }}>{(a.nome || "?").slice(0, 1).toUpperCase()}</span>
            <span style={{ flex: "1 1 260px", minWidth: 0, color: "var(--text-dim)" }}>
              <b style={{ color: "var(--text)", fontWeight: 600 }}>{a.nome}</b>
              {a.cargo && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: ".6rem", letterSpacing: ".08em", textTransform: "uppercase", color: "var(--accent)", marginLeft: 8 }}>{ROTULO_CARGO[a.cargo as Cargo] || a.cargo}</span>}
              <br />{a.acao}{a.detalhe ? ` · ${a.detalhe}` : ""}
            </span>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: ".66rem", color: "var(--text-dim)", textAlign: "right", whiteSpace: "nowrap" }}>
              {new Date(a.quando).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" })}
              <br />IP {a.ip}
            </span>
          </div>
        ))}
      </div>
      {paginas > 1 && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "center", fontSize: ".82rem", color: "var(--text-dim)" }}>
          <button style={{ ...S.btn("ghost"), opacity: pagina <= 1 ? 0.4 : 1 }} disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>Anterior</button>
          <span>Página {pagina} de {paginas} · {total} registros</span>
          <button style={{ ...S.btn("ghost"), opacity: pagina >= paginas ? 0.4 : 1 }} disabled={pagina >= paginas} onClick={() => setPagina((p) => p + 1)}>Próxima</button>
        </div>
      )}
    </div>
  );
}

export default function AtividadePage() {
  return (
    <AdminPageShell activeId="atividade" title="Registro de atividade">
      <Conteudo />
    </AdminPageShell>
  );
}
