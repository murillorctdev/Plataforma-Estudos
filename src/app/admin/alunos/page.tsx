"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { AdminPageShell, ParaQuemAltera, S } from "@/components/AdminShell";
import { getAdminToken } from "@/lib/adminToken";
import { makeAdminApi } from "@/lib/adminApi";
import { useConfirmacao } from "@/components/ConfirmDialog";
import { Skeleton } from "@/components/Loading";

interface Usr {
  _id: string;
  nome: string;
  email: string;
  plano: "free" | "premium";
  progresso_total?: number;
  provider?: string;
  createdAt: string;
  assinaturaStatus?: string | null;
}

export default function AlunosPage() {
  const [users, setUsers]   = useState<Usr[]>([]);
  const [total, setTotal]   = useState(0);
  const [page, setPage]     = useState(1);
  const [q, setQ]           = useState("");
  const [filtro, setFiltro] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const { confirmar, dialogo } = useConfirmacao();

  const load = useCallback(async () => {
    if (filtro === null) return;
    const token = getAdminToken();
    if (!token) return;
    setLoading(true);
    const data = await makeAdminApi(token).get(
      `/api/admin/usuarios?page=${page}&q=${encodeURIComponent(q)}&filtro=${encodeURIComponent(filtro)}`
    );
    setUsers((data as any).users ?? []);
    setTotal((data as any).total ?? 0);
    setLoading(false);
  }, [page, q, filtro]);

  useEffect(() => {
    const valor = new URLSearchParams(window.location.search).get("filtro");
    setFiltro(valor === "inativos" || valor === "vencendo" ? valor : "");
  }, []);
  useEffect(() => { load(); }, [load]);

  const alterarPlano = async (userId: string, plano: "free" | "premium") => {
    const token = getAdminToken();
    if (!token) return;
    await makeAdminApi(token).patch("/api/admin/usuarios", { userId, plano });
    load();
  };

  const deletar = async (userId: string, nome: string) => {
    const ok = await confirmar({
      titulo: `Deletar o usuário "${nome}"?`,
      mensagem: "A assinatura na Asaas é cancelada (se houver) e a conta e todos os dados do aluno são apagados. Essa ação não pode ser desfeita.",
      confirmarTexto: "Deletar usuário",
      perigo: true,
    });
    if (!ok) return;
    const token = getAdminToken();
    if (!token) return;
    setErro("");
    try {
      await makeAdminApi(token).del("/api/admin/usuarios", { userId });
    } catch (e: any) {
      setErro(`Não foi possível deletar "${nome}": ${e.message || "erro desconhecido"}`);
    }
    load();
  };

  return (
    <AdminPageShell activeId="usuarios" title="Alunos" backHref="/admin">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "1.25rem",
          flexWrap: "wrap",
          gap: ".75rem",
        }}
      >
        <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>
          Usuários{" "}
          <span style={{ fontSize: ".8rem", color: "var(--text-dim)", fontFamily: "inherit" }}>
            ({total})
          </span>
        </h2>
        <select
          aria-label="Filtrar alunos"
          style={{ ...S.input, width: "auto" }}
          value={filtro ?? ""}
          onChange={(e) => { setFiltro(e.target.value); setPage(1); }}
        >
          <option value="">Todos os alunos</option>
          <option value="inativos">Sem estudar há mais de 10 dias</option>
          <option value="vencendo">Assinatura vence em 7 dias</option>
        </select>
        <input
          style={{ ...S.input, width: 280 }}
          placeholder="Buscar por nome ou e-mail..."
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
        />
      </div>

      {erro && (
        <div role="alert" style={{ marginBottom: "1rem", padding: ".7rem 1rem", borderRadius: 10, border: "1px solid var(--red)", color: "var(--red)", fontSize: ".85rem" }}>
          {erro}
        </div>
      )}

      <div style={S.card}>
        {loading ? (
          <Skeleton variant="rows" count={6} label="Carregando alunos" />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: ".82rem" }}>
              <thead>
                <tr style={{ color: "var(--text-dim)" }}>
                  {["Nome", "E-mail", "Plano", "Progresso", "Cadastro", "Ações"].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        padding: ".5rem .75rem",
                        borderBottom: "1px solid color-mix(in srgb, var(--accent) 10%, transparent)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} style={{ borderBottom: "1px solid color-mix(in srgb, var(--accent) 6%, transparent)" }}>
                    <td style={{ padding: ".6rem .75rem", fontWeight: 500 }}>
                      <Link href={`/admin/alunos/${u._id}`} style={{ color: "var(--text)", textDecoration: "none", borderBottom: "1px dashed var(--accent)" }}>{u.nome}</Link>
                    </td>
                    <td style={{ padding: ".6rem .75rem", color: "var(--text-dim)" }}>{u.email}</td>
                    <td style={{ padding: ".6rem .75rem" }}>
                      <ParaQuemAltera area="alunos" senao={<span>{u.plano}</span>}>
                        <select
                          style={{ ...S.select, padding: ".25rem .5rem", fontSize: ".75rem" }}
                          value={u.plano}
                          onChange={(e) => alterarPlano(u._id, e.target.value as "free" | "premium")}
                        >
                          <option value="free">free</option>
                          <option value="premium">premium</option>
                        </select>
                      </ParaQuemAltera>
                    </td>
                    <td style={{ padding: ".6rem .75rem", color: "var(--text-dim)" }}>
                      {u.progresso_total ?? 0}%
                    </td>
                    <td style={{ padding: ".6rem .75rem", color: "var(--text-dim)", whiteSpace: "nowrap" }}>
                      {new Date(u.createdAt).toLocaleDateString("pt-BR")}
                    </td>
                    <td style={{ padding: ".6rem .75rem" }}>
                      <ParaQuemAltera area="alunos" senao={<span style={{ color: "var(--text-dim)" }}>—</span>}>
                        <button style={S.btn("danger")} onClick={() => deletar(u._id, u.nome)}>
                          Deletar
                        </button>
                      </ParaQuemAltera>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: "1.5rem", color: "var(--text-dim)", textAlign: "center" }}>
                      Nenhum usuário encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginação */}
        <div style={{ display: "flex", gap: ".5rem", marginTop: "1rem", alignItems: "center" }}>
          <button
            style={S.btn("ghost")}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            ← Anterior
          </button>
          <span style={{ fontSize: ".78rem", color: "var(--text-dim)" }}>Página {page}</span>
          <button
            style={S.btn("ghost")}
            onClick={() => setPage((p) => p + 1)}
            disabled={users.length < 20}
          >
            Próxima →
          </button>
        </div>
      </div>
      {dialogo}
    </AdminPageShell>
  );
}
