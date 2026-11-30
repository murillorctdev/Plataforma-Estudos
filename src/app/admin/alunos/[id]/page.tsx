"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AdminPageShell, ParaQuemAltera, S } from "@/components/AdminShell";
import { makeAdminApi } from "@/lib/adminApi";
import { useConfirmacao } from "@/components/ConfirmDialog";
import { Skeleton } from "@/components/Loading";

interface Ficha {
  aluno: {
    id: string; nome: string; email: string; avatar: string | null; provider: string; plano: "free" | "premium";
    premiumAgora: boolean; cadastro: string; ultimaAtividade: string | null; ultimoAcesso: string | null;
    streakAtual: number; streakMaximo: number; recebeEmails: boolean;
    pagamento: { plan: string; ativo: boolean; expiraEm: string | null; assinaturaStatus: string | null };
  };
  estudo: {
    aulasConcluidas: number; totalAulas: number; ultimasAulas: { titulo: string; quando: string }[];
    exerciciosRespondidos: number; exerciciosAcertos: number; ultimoExercicio: string | null;
    simulados: { feitos: number; media: number | null; ultimo: string | null };
  };
  planoEstudos: { vestibulares: string[]; dataProva: string; diasPorSemana: number; criadoEm: string } | null;
  assinaturas: { id: string; plano: string; status: string; valor: number; inicio: string; expira: string; canceladaEm: string | null }[];
}

const mono: React.CSSProperties = { fontFamily: "'IBM Plex Mono', monospace" };
const h2: React.CSSProperties = { margin: 0, fontFamily: "'Space Grotesk', sans-serif", fontSize: "1rem", fontWeight: 600, color: "var(--text)" };
const data = (d: string | null) => (d ? new Date(d).toLocaleDateString("pt-BR") : "—");
const dataHora = (d: string | null) => (d ? new Date(d).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—");
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function Linha({ rotulo, valor }: { rotulo: string; valor: React.ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "8px 0", borderTop: "1px solid var(--border)", fontSize: ".84rem" }}>
      <span style={{ color: "var(--text-dim)" }}>{rotulo}</span>
      <span style={{ color: "var(--text)", fontWeight: 500, textAlign: "right" }}>{valor}</span>
    </div>
  );
}

function Numero({ rotulo, valor, nota }: { rotulo: string; valor: React.ReactNode; nota?: string }) {
  return (
    <div style={{ ...S.card, display: "flex", flexDirection: "column", gap: 6 }}>
      <span style={{ ...mono, fontSize: ".75rem", color: "var(--text-dim)" }}>{rotulo}</span>
      <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.6rem", fontWeight: 700, color: "var(--text)", letterSpacing: "-.02em" }}>{valor}</span>
      {nota && <span style={{ fontSize: ".74rem", color: "var(--text-dim)" }}>{nota}</span>}
    </div>
  );
}

function Conteudo({ id }: { id: string }) {
  const router = useRouter();
  const { confirmar, dialogo } = useConfirmacao();
  const [f, setF] = useState<Ficha | null>(null);
  const [erro, setErro] = useState("");
  const [msg, setMsg] = useState("");

  const carregar = useCallback(async () => {
    const d: any = await makeAdminApi().get(`/api/admin/alunos/${id}`);
    if (d.aluno) setF(d); else setErro(d.error || "Não foi possível carregar o aluno.");
  }, [id]);
  useEffect(() => { carregar(); }, [carregar]);

  const alterarPlano = async (plano: "free" | "premium") => {
    setErro(""); setMsg("");
    try {
      await makeAdminApi().patch("/api/admin/usuarios", { userId: id, plano });
      setMsg(plano === "premium" ? "Premium liberado manualmente." : "Voltou para o plano gratuito.");
      carregar();
    } catch (e: any) { setErro(e.message); }
  };

  const excluir = async () => {
    if (!f) return;
    const ok = await confirmar({
      titulo: `Deletar o usuário "${f.aluno.nome}"?`,
      mensagem: "A assinatura na Asaas é cancelada (se houver) e a conta e todos os dados do aluno são apagados. Essa ação não pode ser desfeita.",
      confirmarTexto: "Deletar usuário",
      perigo: true,
    });
    if (!ok) return;
    setErro("");
    try {
      await makeAdminApi().del("/api/admin/usuarios", { userId: id });
      router.replace("/admin/alunos");
    } catch (e: any) { setErro(e.message); }
  };

  if (!f) return erro ? <div role="alert" style={{ color: "var(--red)", padding: "2rem" }}>{erro}</div> : <Skeleton variant="stats" count={3} label="Carregando aluno" />;
  const { aluno: a, estudo: e } = f;
  const pctAulas = e.totalAulas ? Math.round((e.aulasConcluidas / e.totalAulas) * 100) : 0;
  const pctAcerto = e.exerciciosRespondidos ? Math.round((e.exerciciosAcertos / e.exerciciosRespondidos) * 100) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <header style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ width: 54, height: 54, borderRadius: "50%", background: "var(--sidebar-item-active-bg)", color: "var(--accent)", display: "grid", placeItems: "center", fontWeight: 700, fontSize: "1.3rem", overflow: "hidden", flexShrink: 0 }}>
          {a.avatar ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={a.avatar} alt="" width={54} height={54} style={{ objectFit: "cover" }} /> : a.nome.slice(0, 1).toUpperCase()}
        </div>
        <div style={{ flex: "1 1 240px", minWidth: 0 }}>
          <h2 style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.45rem", letterSpacing: "-.02em", color: "var(--text)" }}>{a.nome}</h2>
          <div style={{ fontSize: ".84rem", color: "var(--text-dim)", wordBreak: "break-all" }}>{a.email}</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span style={S.badge(a.premiumAgora ? "premium" : "free")}>{a.premiumAgora ? "Premium" : "Gratuito"}</span>
          <span style={S.badge("free")}>{a.provider === "local" ? "E-mail e senha" : a.provider}</span>
        </div>
      </header>

      {erro && <div role="alert" style={{ fontSize: ".84rem", color: "var(--red)" }}>{erro}</div>}
      {msg && <div role="status" style={{ fontSize: ".84rem", color: "var(--green)" }}>{msg}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
        <Numero rotulo="Aulas concluídas" valor={e.aulasConcluidas} nota={`${pctAulas}% das ${e.totalAulas} aulas`} />
        <Numero rotulo="Exercícios" valor={e.exerciciosRespondidos} nota={pctAcerto === null ? "Nenhum respondido" : `${pctAcerto}% de acerto`} />
        <Numero rotulo="Simulados" valor={e.simulados.feitos} nota={e.simulados.media === null ? "Nenhum feito" : `Média de ${e.simulados.media}%`} />
        <Numero rotulo="Sequência" valor={`${a.streakAtual} ${a.streakAtual === 1 ? "dia" : "dias"}`} nota={`Recorde: ${a.streakMaximo}`} />
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "flex-start" }}>
        <section style={{ ...S.card, flex: "1 1 320px", minWidth: 0 }}>
          <h2 style={{ ...h2, marginBottom: 8 }}>Conta</h2>
          <Linha rotulo="Cadastro" valor={data(a.cadastro)} />
          <Linha rotulo="Última atividade" valor={dataHora(a.ultimaAtividade)} />
          <Linha rotulo="Último acesso" valor={dataHora(a.ultimoAcesso)} />
          <Linha rotulo="E-mails de lembrete" valor={a.recebeEmails ? "Ativados" : "Desativados pelo aluno"} />
          <Linha rotulo="Acesso Premium" valor={a.plano === "premium" ? "Liberado manualmente" : a.pagamento.ativo ? `Pago${a.pagamento.expiraEm ? ` até ${data(a.pagamento.expiraEm)}` : ""}` : "Não"} />
        </section>

        <section style={{ ...S.card, flex: "1 1 320px", minWidth: 0 }}>
          <h2 style={{ ...h2, marginBottom: 8 }}>Plano de estudos</h2>
          {f.planoEstudos ? (
            <>
              <Linha rotulo="Vestibulares" valor={f.planoEstudos.vestibulares.join(", ").toUpperCase()} />
              <Linha rotulo="Data da prova" valor={data(f.planoEstudos.dataProva)} />
              <Linha rotulo="Dias de estudo por semana" valor={f.planoEstudos.diasPorSemana} />
              <Linha rotulo="Plano gerado em" valor={data(f.planoEstudos.criadoEm)} />
            </>
          ) : <div style={{ fontSize: ".84rem", color: "var(--text-dim)", padding: "8px 0" }}>Ainda não montou um plano de estudos.</div>}
        </section>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "flex-start" }}>
        <section style={{ ...S.card, flex: "1 1 320px", minWidth: 0 }}>
          <h2 style={{ ...h2, marginBottom: 8 }}>Últimas aulas concluídas</h2>
          {e.ultimasAulas.length === 0 ? (
            <div style={{ fontSize: ".84rem", color: "var(--text-dim)", padding: "8px 0" }}>Nenhuma aula concluída ainda.</div>
          ) : e.ultimasAulas.map((x, i) => <Linha key={i} rotulo={x.titulo} valor={data(x.quando)} />)}
        </section>

        <section style={{ ...S.card, flex: "1 1 320px", minWidth: 0 }}>
          <h2 style={{ ...h2, marginBottom: 8 }}>Assinaturas</h2>
          {f.assinaturas.length === 0 ? (
            <div style={{ fontSize: ".84rem", color: "var(--text-dim)", padding: "8px 0" }}>Nenhuma assinatura registrada.</div>
          ) : f.assinaturas.map((s) => (
            <Linha key={s.id} rotulo={`${s.plano === "anual" ? "Anual" : "Mensal"} · ${brl(s.valor)} · ${s.status}`} valor={`${data(s.inicio)} → ${data(s.expira)}`} />
          ))}
        </section>
      </div>

      <ParaQuemAltera area="alunos">
        <section style={{ ...S.card, display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={h2}>Ações</h2>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {a.plano === "premium"
              ? <button style={S.btn("ghost")} onClick={() => alterarPlano("free")}>Voltar para gratuito</button>
              : <button style={S.btn("primary")} onClick={() => alterarPlano("premium")}>Liberar Premium (cortesia)</button>}
            <button style={S.btn("danger")} onClick={excluir}>Deletar aluno</button>
          </div>
          <div style={{ fontSize: ".74rem", color: "var(--text-dim)" }}>Deletar pede a sua senha de novo e não tem volta.</div>
        </section>
      </ParaQuemAltera>
      {dialogo}
    </div>
  );
}

export default function FichaDoAlunoPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <AdminPageShell activeId="usuarios" title="Perfil do aluno" backHref="/admin/alunos">
      <Conteudo id={id} />
    </AdminPageShell>
  );
}
