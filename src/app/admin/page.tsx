"use client";
import { siteConfig } from '@/config/site';


import React, { useState, useEffect } from "react";
import Link from "next/link";
import { IconUsers, IconUserPlus, IconReceipt2, IconBook2, IconPencil, IconBell, IconFlag, IconHistory, IconChartBar, IconPlus } from "@tabler/icons-react";
import styles from "./overview.module.css";
import { useRouter } from "next/navigation";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie
} from "recharts";
import { AdminPageShell, S, useAdminSession } from "@/components/AdminShell";
import { makeAdminApi } from "@/lib/adminApi";
import { Skeleton } from "@/components/Loading";

// ─── Interfaces ─────────────────────────────────────────────────────────────
interface Stats {
  totalUsuarios: number;
  totalPremium: number;
  totalFree: number;
  totalConteudos: number;
  totalAulas: number;
  totalExercicios: number;
  assinaturasAtivas: number;
  ativos7d: number;
  novos7d: number;
  novosSemanaAnterior: number;
  ativosSemanaAnterior: number;
  vencendo7d: number;
  sumidos10d: number;
  recentes: { _id: string; createdAt?: string }[];
  cadastrosPorMes?: { name: string; cadastros: number }[];
  engajamentoCursos?: { name: string; percentual: number }[];
}

// ═══════════════════════════════════════════════════════════════════════════════
// LOGIN / PRIMEIRO ACESSO
// ═══════════════════════════════════════════════════════════════════════════════
const rotulo: React.CSSProperties = { display: "block", fontSize: ".78rem", color: "var(--text-dim)", marginBottom: ".4rem", fontWeight: 600 };

function LoginScreen({ primeiroAcesso, onLogin }: { primeiroAcesso: boolean; onLogin: (precisaConfigurar2fa: boolean) => void }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [codigo, setCodigo] = useState("");
  const [etapaCodigo, setEtapaCodigo] = useState(false);
  // primeiro acesso
  const [usuarioAntigo, setUsuarioAntigo] = useState("");
  const [senhaAntiga, setSenhaAntiga] = useState("");
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  const enviar = async (url: string, corpo: object) => {
    setErro("");
    setLoading(true);
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setErro(data.error || "Não foi possível entrar."); return; }
      if (data.etapa === "codigo") { setEtapaCodigo(true); return; }
      onLogin(!!data.precisaConfigurar2fa);
    } catch {
      setErro("Erro de conexão.");
    } finally {
      setLoading(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (primeiroAcesso) return enviar("/api/admin/setup", { usuarioAntigo, senhaAntiga, nome, email, senha });
    return enviar("/api/admin/login", { email, senha, ...(etapaCodigo ? { codigo } : {}) });
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, overflowY: "auto" }}>
      <div style={{ width: "100%", maxWidth: 400, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 18, padding: "2rem 1.75rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "1.25rem" }}>
          <div style={{ width: 28, height: 28, borderRadius: "50%", border: "3px solid var(--accent)", boxSizing: "border-box" }} />
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "1.05rem", color: "var(--text)" }}>{siteConfig.name}</div>
          <div style={{ marginLeft: "auto", fontFamily: "'IBM Plex Mono', monospace", fontSize: ".75rem", letterSpacing: ".1em", color: "var(--accent-text)", background: "var(--accent)", padding: "2px 6px", borderRadius: 5, fontWeight: 600 }}>ADMIN</div>
        </div>

        <h1 style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.4rem", fontWeight: 700, letterSpacing: "-.02em", color: "var(--text)" }}>
          {primeiroAcesso ? "Criar a conta do Dono" : "Entrar no painel"}
        </h1>
        <p style={{ margin: "6px 0 1.25rem", fontSize: ".84rem", color: "var(--text-dim)" }}>
          {primeiroAcesso
            ? "Primeiro acesso. Confirme o usuário e a senha antigos uma última vez e crie sua conta pessoal."
            : etapaCodigo ? "Etapa 2 de 2 · código do app autenticador" : "Etapa 1 de 2 · e-mail e senha da sua conta"}
        </p>

        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {primeiroAcesso && (
            <>
              <div>
                <label style={rotulo} htmlFor="ua">Usuário antigo (ADMIN_USER)</label>
                <input id="ua" style={S.input} type="text" value={usuarioAntigo} onChange={(e) => setUsuarioAntigo(e.target.value)} autoComplete="off" required autoFocus />
              </div>
              <div>
                <label style={rotulo} htmlFor="sa">Senha antiga (ADMIN_PASS)</label>
                <input id="sa" style={S.input} type="password" value={senhaAntiga} onChange={(e) => setSenhaAntiga(e.target.value)} autoComplete="off" required />
              </div>
              <div style={{ height: 1, background: "var(--border)" }} />
              <div>
                <label style={rotulo} htmlFor="nm">Seu nome</label>
                <input id="nm" style={S.input} type="text" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" required />
              </div>
            </>
          )}

          {!etapaCodigo && (
            <>
              <div>
                <label style={rotulo} htmlFor="em">E-mail</label>
                <input id="em" style={S.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus={!primeiroAcesso} />
              </div>
              <div>
                <label style={rotulo} htmlFor="sn">{primeiroAcesso ? "Nova senha (10+ caracteres, com letras e números)" : "Senha"}</label>
                <input id="sn" style={S.input} type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete={primeiroAcesso ? "new-password" : "current-password"} required minLength={primeiroAcesso ? 10 : undefined} />
              </div>
            </>
          )}

          {etapaCodigo && (
            <div>
              <label style={rotulo} htmlFor="cd">Código de 6 dígitos</label>
              <input id="cd" style={{ ...S.input, fontFamily: "'IBM Plex Mono', monospace", fontSize: "1.2rem", letterSpacing: ".3em", textAlign: "center" }} inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={codigo} onChange={(e) => setCodigo(e.target.value)} required autoFocus />
              <div style={{ fontSize: ".74rem", color: "var(--text-dim)", marginTop: 6 }}>O código muda a cada 30 segundos, no app Google Authenticator (ou parecido).</div>
            </div>
          )}

          {erro && <div role="alert" style={{ fontSize: ".8rem", color: "var(--red)" }}>{erro}</div>}
          <button type="submit" disabled={loading} style={{ ...S.btn("primary"), width: "100%", padding: ".75rem", fontSize: ".92rem", opacity: loading ? 0.6 : 1 }}>
            {loading ? "Entrando..." : primeiroAcesso ? "Criar conta e entrar" : etapaCodigo ? "Confirmar" : "Continuar"}
          </button>
          {etapaCodigo && (
            <button type="button" style={{ ...S.btn("ghost"), width: "100%" }} onClick={() => { setEtapaCodigo(false); setCodigo(""); setErro(""); }}>Voltar</button>
          )}
        </form>
        {!primeiroAcesso && (
          <p style={{ margin: "1rem 0 0", fontSize: ".72rem", color: "var(--text-dim)", lineHeight: 1.5 }}>
            A sessão fecha sozinha após 30 minutos parado. Esqueceu a senha? Peça um novo convite ao Dono.
          </p>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// VISÃO GERAL
// ═══════════════════════════════════════════════════════════════════════════════
const tooltipStyle = { backgroundColor: "var(--surface2)", borderColor: "var(--border)", borderRadius: "8px", fontSize: "12px", color: "var(--text)" };

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function variacao(atual: number, anterior: number): { texto: string; cor: string } | null {
  if (!anterior) return atual > 0 ? { texto: `+${atual}`, cor: "var(--green)" } : null;
  const pct = Math.round(((atual - anterior) / anterior) * 100);
  return { texto: `${pct >= 0 ? "+" : ""}${pct}%`, cor: pct >= 0 ? "var(--green)" : "var(--red)" };
}

function Overview() {
  const sessao = useAdminSession();
  const [stats, setStats] = useState<Stats | null>(null);
  const [atividade, setAtividade] = useState<{ id: string; nome: string; acao: string; detalhe?: string; quando: string }[]>([]);
  const [analise, setAnalise] = useState("Cadastros");

  useEffect(() => {
    const api = makeAdminApi();
    api.get("/api/admin/stats").then(setStats);
    if (sessao && sessao.permissoes.equipe !== "n") api.get("/api/admin/atividade?limite=5").then((d) => setAtividade(d.itens ?? []));
  }, [sessao]);

  if (!stats) return <Skeleton variant="stats" label="Carregando painel" />;
  if (stats.totalUsuarios === undefined) return <p role="alert">Não foi possível carregar a visão geral.</p>;

  const kpis = [
    { rotulo: "Alunos ativos", icon: IconUsers, area: "alunos", valor: stats.ativos7d, v: variacao(stats.ativos7d, stats.ativosSemanaAnterior), nota: "Últimos 7 dias", href: "/admin/alunos" },
    { rotulo: "Novos cadastros", icon: IconUserPlus, area: "alunos", valor: stats.novos7d, v: variacao(stats.novos7d, stats.novosSemanaAnterior), nota: "Últimos 7 dias", href: "/admin/alunos" },
    { rotulo: "Assinaturas ativas", icon: IconReceipt2, area: "financeiro", valor: stats.assinaturasAtivas, v: null, nota: `${plural(stats.totalPremium, "aluno", "alunos")} com Premium`, href: "/admin/financeiro" },
    { rotulo: "Aulas no ar", icon: IconBook2, area: "conteudo", valor: stats.totalAulas, v: null, nota: `${plural(stats.totalExercicios, "conjunto", "conjuntos")} de exercícios`, href: "/admin/aulas" },
  ] as const;

  const atencao = [
    stats.vencendo7d > 0 && { cor: "var(--accent)", titulo: `${stats.vencendo7d} ${stats.vencendo7d === 1 ? "assinatura vence" : "assinaturas vencem"} em 7 dias`, detalhe: "Vale lembrar a renovação", acao: "Ver alunos", href: "/admin/alunos?filtro=vencendo" },
    stats.sumidos10d > 0 && { cor: "var(--blue)", titulo: `${stats.sumidos10d} ${stats.sumidos10d === 1 ? "aluno sem estudar" : "alunos sem estudar"} há mais de 10 dias`, detalhe: "O e-mail de volta já sai sozinho todo dia", acao: "Ver alunos", href: "/admin/alunos?filtro=inativos" },
  ].filter(Boolean) as { cor: string; titulo: string; detalhe: string; acao: string; href: string }[];

  const planData = [
    { name: "Gratuito", value: stats.totalFree, color: "var(--text-dim)" },
    { name: "Premium", value: stats.totalPremium, color: "var(--accent)" },
  ];
  const conversionRate = stats.totalUsuarios > 0 ? ((stats.totalPremium / stats.totalUsuarios) * 100).toFixed(1) : "0.0";
  const atalhos = [
    { label: "Aulas", href: "/admin/aulas", area: "conteudo", icon: IconBook2 },
    { label: "Exercícios", href: "/admin/exercicios", area: "conteudo", icon: IconPencil },
    { label: "Avisos", href: "/admin/avisos", area: "avisos", icon: IconBell },
  ] as const;
  const podeVer = (area: "alunos" | "financeiro" | "conteudo" | "avisos" | "equipe") =>
    !!sessao && sessao.permissoes[area] !== "n";
  const atalhosVisiveis = atalhos.filter((item) => podeVer(item.area));
  const eventos = [
    ...(stats.recentes ?? []).filter((u) => u.createdAt).map((u) => ({
      id: u._id, titulo: "Novo cadastro", detalhe: "Um aluno se cadastrou na plataforma.", quando: u.createdAt!,
    })),
    ...(podeVer("equipe") ? atividade : []).map((a) => ({
      id: a.id, titulo: a.acao, detalhe: a.detalhe ? a.nome + " · " + a.detalhe : a.nome, quando: a.quando,
    })),
  ].sort((a, b) => Date.parse(b.quando) - Date.parse(a.quando)).slice(0, 5);

  return (
    <div className={styles.dashboard}>
      <div className={styles.heading}>
        <div>
          <div className={styles.date}>{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</div>
          <h2>Olá{sessao?.staff.nome ? ", " + sessao.staff.nome.split(" ")[0] : ""}</h2>
        </div>
        {sessao?.permissoes.avisos === "t" && <Link href="/admin/avisos" className={styles.action}><IconPlus size={16} /> Criar aviso</Link>}
      </div>

      <div className={styles.kpis}>
        {kpis.map((k) => {
          const info = <>
            <span className={styles.icon}><k.icon size={21} aria-hidden="true" /></span>
            <span className={styles.metric}>
              <span className={styles.label}>{k.rotulo}</span>
              <span className={styles.value}>{k.valor}{k.v && <small style={{ color: k.v.cor }}>{k.v.texto}</small>}</span>
              <span className={styles.note}>{k.nota}</span>
            </span>
          </>;
          return podeVer(k.area)
            ? <Link className={styles.kpi} href={k.href} key={k.rotulo}>{info}</Link>
            : <div className={styles.kpi} key={k.rotulo}>{info}</div>;
        })}
      </div>

      <div className={styles.operations}>
        <section className={styles.card}>
          <h3><IconFlag size={22} aria-hidden="true" /> Prioridades de hoje</h3>
          {atencao.length === 0 && <p className={styles.note}>Nada pendente por enquanto.</p>}
          {atencao.map((a) => (
            <div className={styles.priority} key={a.href}>
              <span className={styles.dot} style={{ background: a.cor }} />
              <div><strong>{a.titulo}</strong><p className={styles.note}>{a.detalhe}</p></div>
              {podeVer("alunos") && <Link className={styles.action} href={a.href}>{a.acao}</Link>}
            </div>
          ))}
          {atalhosVisiveis.length > 0 && <div className={styles.shortcuts}>
            <h4>Ações rápidas</h4>
            <div className={styles.shortcutGrid}>
              {atalhosVisiveis.map((a) => <Link key={a.href} href={a.href}><a.icon size={21} aria-hidden="true" />{a.label}</Link>)}
            </div>
          </div>}
        </section>

        <section className={styles.card}>
          <div className={styles.heading}>
            <h3><IconHistory size={22} aria-hidden="true" /> Atividade recente</h3>
            {podeVer("equipe") && <Link className={styles.textLink} href="/admin/atividade">Ver registro</Link>}
          </div>
          {eventos.length === 0 && <p className={styles.note}>Ainda sem atividade registrada.</p>}
          <ol className={styles.timeline}>
            {eventos.map((a) => <li key={a.id}>
              <strong>{a.titulo}</strong>
              <p className={styles.note}>{a.detalhe}</p>
              <time className={styles.note} dateTime={a.quando}>{new Date(a.quando).toLocaleString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
            </li>)}
          </ol>
        </section>
      </div>

      <section className={styles.card}>
        <h3><IconChartBar size={22} aria-hidden="true" /> Análises da plataforma</h3>
        <div className={styles.tabs} role="group" aria-label="Tipo de análise">
          {["Cadastros", "Engajamento", "Planos"].map((label) => (
            <button type="button" key={label} aria-pressed={analise === label} onClick={() => setAnalise(label)}>{label}</button>
          ))}
        </div>
        {analise === "Cadastros" && <><h3 className={styles.chartTitle}>Novos cadastros por mês</h3>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={stats.cadastrosPorMes || []} margin={{ top: 4, right: 12, left: -24, bottom: 0 }}>
              <XAxis dataKey="name" stroke="var(--text-dim)" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--text-dim)" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value: any) => [value, "Cadastros"]} />
              <Bar dataKey="cadastros" fill="var(--accent)" radius={[4, 4, 0, 0]} barSize={26} minPointSize={2} />
            </BarChart>
          </ResponsiveContainer></>}
        {analise === "Engajamento" && <><h3 className={styles.chartTitle}>Engajamento por curso (média de progresso)</h3>
          <ResponsiveContainer width="100%" height={(stats.engajamentoCursos?.length || 4) * 36 + 20}>
            <BarChart data={stats.engajamentoCursos || []} layout="vertical" margin={{ top: 4, right: 30, left: 10, bottom: 4 }}>
              <XAxis type="number" domain={[0, 100]} stroke="var(--text-dim)" fontSize={9} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
              <YAxis dataKey="name" type="category" stroke="var(--text-dim)" fontSize={9} width={130} tickLine={false} axisLine={false} tickFormatter={(name: string) => name.length > 18 ? name.slice(0, 17) + "…" : name} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value: any) => [`${value}%`, "Progresso médio"]} />
              <Bar dataKey="percentual" radius={[0, 4, 4, 0]} barSize={14} minPointSize={2}>
                {(stats.engajamentoCursos || []).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.percentual > 0 ? (index % 2 === 0 ? "var(--accent)" : "var(--accent-2)") : "var(--border)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer></>}
        {analise === "Planos" && <><h3 className={styles.chartTitle}>Distribuição de planos</h3>
          <div style={{ position: "relative", display: "flex", justifyContent: "center" }}>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={planData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={4} dataKey="value">
                  {planData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", textAlign: "center", pointerEvents: "none" }}>
              <div style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--accent)" }}>{conversionRate}%</div>
              <div style={{ fontSize: ".75rem", color: "var(--text-dim)", }}>Alunos Premium</div>
            </div>
          </div>
          {planData.map((p) => {
            const pct = stats.totalUsuarios > 0 ? ((p.value / stats.totalUsuarios) * 100).toFixed(0) : "0";
            return (
              <div key={p.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.78rem", color: "var(--text-dim)" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: p.color }} />{p.name}</span>
                <span style={{ fontWeight: 600, color: "var(--text)" }}>{p.value} ({pct}%)</span>
              </div>
            );
          })}</>}
      </section>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PÁGINA
// ═══════════════════════════════════════════════════════════════════════════════
export default function AdminPage() {
  const router = useRouter();
  const [estado, setEstado] = useState<"carregando" | "login" | "primeiro" | "logado">("carregando");

  useEffect(() => {
    let cancelado = false;
    (async () => {
      const me = await fetch("/api/admin/me").catch(() => null);
      if (cancelado) return;
      if (me?.ok) {
        const d = await me.json();
        if (d.precisaConfigurar2fa) { router.replace("/admin/seguranca"); return; }
        setEstado("logado");
        return;
      }
      const setup = await fetch("/api/admin/setup").then((r) => r.json()).catch(() => ({ precisa: false }));
      if (!cancelado) setEstado(setup.precisa ? "primeiro" : "login");
    })();
    return () => { cancelado = true; };
  }, [router]);

  if (estado === "carregando") return null;

  if (estado === "login" || estado === "primeiro") {
    return (
      <LoginScreen
        primeiroAcesso={estado === "primeiro"}
        onLogin={(precisa) => (precisa ? router.replace("/admin/seguranca") : setEstado("logado"))}
      />
    );
  }

  return (
    <AdminPageShell activeId="overview" title="Visão geral">
      <Overview />
    </AdminPageShell>
  );
}
