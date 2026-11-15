"use client";
import { siteConfig } from '@/config/site';


import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  IconLayoutDashboard,
  IconUsers,
  IconBook2,
  IconPencil,
  IconTarget,
  IconMessage2,
  IconReceipt2,
  IconLogout,
  IconChevronLeft,
  IconBell,
  IconSun,
  IconMoon,
  IconMenu2,
  IconX,
  IconUserShield,
  IconHistory,
  IconLock,
} from "@tabler/icons-react";
import { useTheme } from "@/components/ThemeContext";
import { ROTULO_CARGO, type Area, type Cargo, type Nivel } from "@/lib/adminPermissoes";

// ─── Design tokens — usa os mesmos tokens de tema (claro/escuro) do site ─────
export const S = {
  badge: (color: string) =>
    ({
      padding: "2px 8px",
      borderRadius: 20,
      fontSize: ".75rem",
      fontWeight: 700,
      background:
        color === "premium"
          ? "rgba(201,162,39,.18)"
          : color === "free"
            ? "rgba(148,151,166,.15)"
            : "rgba(63,207,142,.12)",
      color:
        color === "premium"
          ? "var(--accent)"
          : color === "free"
            ? "var(--text-dim)"
            : "var(--green)",
    }) as React.CSSProperties,

  card: {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 14,
    padding: "1.25rem",
  } as React.CSSProperties,

  input: {
    background: "var(--bg2)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    color: "var(--text)",
    padding: ".55rem .85rem",
    fontSize: ".85rem",
    outline: "none",
    width: "100%",
    fontFamily: "'DM Sans', sans-serif",
  } as React.CSSProperties,

  select: {
    background: "var(--bg2)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    color: "var(--text)",
    padding: ".55rem .85rem",
    fontSize: ".85rem",
    outline: "none",
    fontFamily: "'DM Sans', sans-serif",
  } as React.CSSProperties,

  btn: (variant: "primary" | "danger" | "ghost" | "green") =>
    ({
      padding: ".5rem 1.1rem",
      borderRadius: 8,
      border: "none",
      cursor: "pointer",
      fontWeight: 600,
      fontSize: ".82rem",
      fontFamily: "'DM Sans', sans-serif",
      transition: ".15s",
      background:
        variant === "primary"
          ? "linear-gradient(135deg,var(--accent),var(--accent-2))"
          : variant === "danger"
            ? "rgba(247,79,110,.15)"
            : variant === "green"
              ? "linear-gradient(135deg,#3fcf8e,#2eb87e)"
              : "var(--surface2)",
      color:
        variant === "danger"
          ? "var(--red)"
          : variant === "ghost"
            ? "var(--text-dim)"
            : variant === "primary"
              ? "var(--accent-text)"
              : "#fff",
      outline:
        variant === "danger"
          ? "1px solid rgba(247,79,110,.3)"
          : variant === "ghost"
            ? "1px solid var(--border)"
            : "none",
      outlineOffset: -1,
    }) as React.CSSProperties,
};

// ─── Sessão da pessoa logada (cargo e permissões) ────────────────────────────
interface SessaoAdmin {
  staff: { id: string; nome: string; email: string; cargo: Cargo; totpAtivo: boolean };
  permissoes: Record<Area, Nivel>;
  precisaConfigurar2fa: boolean;
}

const SessaoCtx = createContext<SessaoAdmin | null>(null);
/** Quem está logado e o que o cargo pode ver/alterar. Só existe dentro do AdminPageShell. */
export const useAdminSession = () => useContext(SessaoCtx);

/** Pode alterar (e não só ver) esta área? Use para esconder botões de editar/excluir. */
export const useAdminPodeAlterar = (area: Area) => useContext(SessaoCtx)?.permissoes[area] === "t";

/** Mostra `children` só para quem pode alterar a área; os demais veem `senao` (ou nada). */
export function ParaQuemAltera({ area, children, senao = null }: { area: Area; children: React.ReactNode; senao?: React.ReactNode }) {
  return <>{useAdminPodeAlterar(area) ? children : senao}</>;
}

// ─── Menu ────────────────────────────────────────────────────────────────────
interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  area: Area | "conta";
}

const GRUPOS: { titulo: string; itens: NavItem[] }[] = [
  {
    titulo: "Operação",
    itens: [
      { id: "overview", label: "Visão geral", href: "/admin", icon: <IconLayoutDashboard size={18} />, area: "visao" },
      { id: "usuarios", label: "Alunos", href: "/admin/alunos", icon: <IconUsers size={18} />, area: "alunos" },
      { id: "financeiro", label: "Assinaturas e financeiro", href: "/admin/financeiro", icon: <IconReceipt2 size={18} />, area: "financeiro" },
      { id: "avisos", label: "Avisos e notificações", href: "/admin/avisos", icon: <IconBell size={18} />, area: "avisos" },
    ],
  },
  {
    titulo: "Conteúdo",
    itens: [
      { id: "conteudos", label: "Aulas", href: "/admin/aulas", icon: <IconBook2 size={18} />, area: "conteudo" },
      { id: "exercicios", label: "Exercícios", href: "/admin/exercicios", icon: <IconPencil size={18} />, area: "conteudo" },
      { id: "simulados", label: "Simulados", href: "/admin/simulados", icon: <IconTarget size={18} />, area: "simulados" },
      { id: "feedbacks", label: "Reviews e feedbacks", href: "/admin/reviews", icon: <IconMessage2 size={18} />, area: "avisos" },
    ],
  },
  {
    titulo: "Administração",
    itens: [
      { id: "equipe", label: "Equipe e cargos", href: "/admin/equipe", icon: <IconUserShield size={18} />, area: "equipe" },
      { id: "atividade", label: "Registro de atividade", href: "/admin/atividade", icon: <IconHistory size={18} />, area: "equipe" },
      { id: "seguranca", label: "Segurança da conta", href: "/admin/seguranca", icon: <IconLock size={18} />, area: "conta" },
    ],
  },
];

const AREA_DA_TELA: Record<string, Area | "conta"> = Object.fromEntries(GRUPOS.flatMap((g) => g.itens.map((i) => [i.id, i.area])));

// ─── Menu lateral ────────────────────────────────────────────────────────────
export function AdminSidebar({ activeId, aberto, onFechar }: { activeId: string; aberto: boolean; onFechar: () => void }) {
  const router = useRouter();
  const sessao = useAdminSession();

  const sair = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    router.replace("/admin");
  };

  const visivel = (i: NavItem) => i.area === "conta" || (sessao ? sessao.permissoes[i.area] !== "n" : false);
  const bloqueado = !!sessao?.precisaConfigurar2fa;

  return (
    <>
      {aberto && <div className="adm-fundo" onClick={onFechar} />}
      <aside className={`adm-menu${aberto ? " aberto" : ""}`}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 6px" }}>
          <div style={{ width: 28, height: 28, borderRadius: "50%", border: "3px solid var(--accent)", boxSizing: "border-box" }} />
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "1.08rem", color: "var(--text)" }}>{siteConfig.name}</div>
          <div style={{ marginLeft: "auto", fontFamily: "'IBM Plex Mono', monospace", fontSize: ".56rem", letterSpacing: ".1em", color: "var(--accent-text)", background: "var(--accent)", padding: "2px 6px", borderRadius: 5, fontWeight: 600 }}>ADMIN</div>
          <button className="adm-fechar" onClick={onFechar} aria-label="Fechar menu"><IconX size={18} /></button>
        </div>

        <nav style={{ display: "flex", flexDirection: "column", gap: 18, flex: 1, overflowY: "auto" }}>
          {GRUPOS.map((g) => {
            const itens = g.itens.filter(visivel);
            if (!itens.length) return null;
            return (
              <div key={g.titulo} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: ".58rem", letterSpacing: ".12em", textTransform: "uppercase", color: "var(--text-dim)", padding: "0 10px 6px", opacity: 0.8 }}>{g.titulo}</div>
                {itens.map((item) => {
                  const ativo = activeId === item.id;
                  const travado = bloqueado && item.id !== "seguranca";
                  return (
                    <button
                      key={item.id}
                      className={`adm-item${ativo ? " ativo" : ""}`}
                      disabled={travado}
                      onClick={() => { router.push(item.href); onFechar(); }}
                      aria-current={ativo ? "page" : undefined}
                    >
                      <span className="adm-item-icone">{item.icon}</span>
                      <span style={{ flex: 1, textAlign: "left" }}>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div style={{ border: "1px solid var(--border)", borderRadius: 12, padding: 10, display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: "50%", background: "var(--sidebar-item-active-bg)", color: "var(--accent)", display: "grid", placeItems: "center", fontWeight: 700, flexShrink: 0 }}>
            {(sessao?.staff.nome || "?").slice(0, 1).toUpperCase()}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: ".82rem", fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sessao?.staff.nome}</div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: ".58rem", letterSpacing: ".08em", color: "var(--accent)", textTransform: "uppercase" }}>
              Cargo · {sessao ? ROTULO_CARGO[sessao.staff.cargo] : ""}
            </div>
          </div>
          <button onClick={sair} title="Sair" aria-label="Sair do painel" style={{ background: "transparent", border: "none", color: "var(--red)", cursor: "pointer", display: "grid", placeItems: "center", padding: 6 }}>
            <IconLogout size={18} />
          </button>
        </div>
      </aside>
    </>
  );
}

// ─── Barra de cima ───────────────────────────────────────────────────────────
export function AdminTopbar({ title, backHref, onMenu }: { title: string; backHref?: string; onMenu: () => void }) {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  return (
    <header style={{ minHeight: 52, flexShrink: 0, borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: "0.75rem", padding: "0 1.25rem", background: "var(--surface)" }}>
      <button className="adm-hamburger" onClick={onMenu} aria-label="Abrir menu"><IconMenu2 size={20} /></button>
      {backHref && (
        <button style={{ ...S.btn("ghost"), display: "flex", alignItems: "center", gap: 4, padding: "4px 8px", fontSize: "0.78rem" }} onClick={() => router.push(backHref)}>
          <IconChevronLeft size={14} /> Voltar
        </button>
      )}
      <h1 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text)", fontFamily: "'Space Grotesk', sans-serif", margin: 0, letterSpacing: "-.01em" }}>{title}</h1>
      <button className="theme-toggle" onClick={toggleTheme} title={isDark ? "Mudar para claro" : "Mudar para escuro"} style={{ marginLeft: "auto", flexShrink: 0 }}>
        {isDark ? <IconSun size={18} /> : <IconMoon size={18} />}
      </button>
    </header>
  );
}

// ─── Pedido de senha para ações perigosas ────────────────────────────────────
function ConfirmarSenha() {
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const abrir = () => { setSenha(""); setErro(""); setOk(false); setAberto(true); };
    window.addEventListener("admin-reauth", abrir);
    return () => window.removeEventListener("admin-reauth", abrir);
  }, []);

  if (!aberto) return null;

  const confirmar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErro("");
    const r = await fetch("/api/admin/reautenticar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ senha }) });
    const d = await r.json().catch(() => ({}));
    setEnviando(false);
    if (!r.ok) { setErro(d.error || "Não foi possível confirmar."); return; }
    setOk(true);
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Confirmar senha" style={{ position: "fixed", inset: 0, zIndex: 400, background: "rgba(0,0,0,.55)", display: "grid", placeItems: "center", padding: 16 }}>
      <form onSubmit={confirmar} style={{ ...S.card, width: "100%", maxWidth: 380, display: "flex", flexDirection: "column", gap: 14, padding: "1.5rem" }}>
        <h2 style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.1rem", color: "var(--text)" }}>Confirme sua senha</h2>
        {ok ? (
          <>
            <p style={{ margin: 0, fontSize: ".86rem", color: "var(--text-dim)" }}>Confirmado por 5 minutos. Agora é só repetir a ação que você tinha pedido.</p>
            <button type="button" style={S.btn("primary")} onClick={() => setAberto(false)}>Ok</button>
          </>
        ) : (
          <>
            <p style={{ margin: 0, fontSize: ".86rem", color: "var(--text-dim)" }}>Essa ação é delicada. Digite a senha da sua conta para continuar.</p>
            <input style={S.input} type="password" autoFocus value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="Sua senha" aria-label="Sua senha" required />
            {erro && <div style={{ fontSize: ".78rem", color: "var(--red)" }}>{erro}</div>}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button type="button" style={S.btn("ghost")} onClick={() => setAberto(false)}>Cancelar</button>
              <button type="submit" style={{ ...S.btn("primary"), opacity: enviando ? 0.6 : 1 }} disabled={enviando}>{enviando ? "Confirmando..." : "Confirmar"}</button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

const CSS = `
.finance-filters{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin:20px 0;}
.finance-filters label{display:flex;flex-direction:column;gap:6px;flex:1 1 140px;min-width:0;font-size:.85rem;}
.finance-filters select,.finance-filters input{width:100%;min-height:42px;box-sizing:border-box;}
.finance-filters :focus-visible{box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 40%,transparent);}
.adm-menu{width:232px;flex-shrink:0;background:var(--sidebar-bg);border-right:1px solid var(--border);display:flex;flex-direction:column;gap:20px;padding:18px 12px;height:100%;box-sizing:border-box;}
.adm-item{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border-radius:9px;border:none;background:transparent;color:var(--text-dim);font-size:.86rem;font-weight:500;font-family:'DM Sans',sans-serif;cursor:pointer;transition:background .15s,color .15s;}
.adm-item:hover:not(:disabled){background:var(--sidebar-item-hover);color:var(--text);}
.adm-item.ativo{background:var(--sidebar-item-active-bg);color:var(--text);}
.adm-item.ativo .adm-item-icone{color:var(--accent);}
.adm-item:disabled{opacity:.4;cursor:not-allowed;}
.adm-item:focus-visible,.adm-hamburger:focus-visible,.adm-fechar:focus-visible{outline:2px solid var(--accent);outline-offset:2px;}
.adm-item-icone{display:grid;place-items:center;flex-shrink:0;}
.adm-hamburger,.adm-fechar{display:none;background:transparent;border:none;color:var(--text);cursor:pointer;padding:4px;}
.adm-fundo{display:none;}
@media (max-width: 860px){
  .adm-menu{position:fixed;z-index:300;left:0;top:0;bottom:0;transform:translateX(-100%);transition:transform .2s ease;box-shadow:0 0 40px rgba(0,0,0,.4);}
  .adm-menu.aberto{transform:none;}
  .adm-fundo{display:block;position:fixed;inset:0;z-index:290;background:rgba(0,0,0,.5);}
  .adm-hamburger{display:grid;place-items:center;}
  .adm-fechar{display:grid;place-items:center;margin-left:4px;}
}
@media (prefers-reduced-motion: reduce){.adm-menu{transition:none;}}
`;

// ─── AdminPageShell — moldura de todas as telas do painel ─────────────────────
export function AdminPageShell({
  activeId,
  title,
  backHref,
  children,
}: {
  activeId: string;
  title: string;
  backHref?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [sessao, setSessao] = useState<SessaoAdmin | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    const onError = (event: Event) => setLoadError((event as CustomEvent<{ message: string }>).detail.message);
    window.addEventListener("admin-load-error", onError);
    return () => window.removeEventListener("admin-load-error", onError);
  }, []);
  const usou = useRef(false);

  // Confere quem está logado; sem sessão volta para o login, sem 2ª etapa leva para Segurança
  useEffect(() => {
    let cancelado = false;
    fetch("/api/admin/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelado) return;
        if (!d) { router.replace("/admin"); return; }
        if (d.precisaConfigurar2fa && pathname !== "/admin/seguranca") { router.replace("/admin/seguranca"); return; }
        setSessao(d);
      })
      .catch(() => { if (!cancelado) router.replace("/admin"); });
    return () => { cancelado = true; };
  }, [router, pathname]);

  // Enquanto a pessoa está mexendo, renova a sessão a cada 5 min (parada por 30 min, ela cai)
  useEffect(() => {
    const marcar = () => { usou.current = true; };
    const eventos = ["mousedown", "keydown", "scroll", "touchstart"] as const;
    eventos.forEach((e) => window.addEventListener(e, marcar, { passive: true }));
    const t = setInterval(() => {
      if (!usou.current) return;
      usou.current = false;
      fetch("/api/admin/sessao", { method: "POST" }).then((r) => { if (r.status === 401) window.location.replace("/admin"); }).catch(() => {});
    }, 5 * 60 * 1000);
    return () => { eventos.forEach((e) => window.removeEventListener(e, marcar)); clearInterval(t); };
  }, []);

  const fechar = useCallback(() => setMenuAberto(false), []);

  if (!sessao) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "var(--text-dim)", fontFamily: "'DM Sans', sans-serif" }}>Verificando acesso...</div>
      </div>
    );
  }

  const area = AREA_DA_TELA[activeId];
  const semAcesso = area && area !== "conta" && sessao.permissoes[area] === "n";

  return (
    <SessaoCtx.Provider value={sessao}>
      <style>{CSS}</style>
      <div style={{ display: "flex", flexDirection: "row", width: "100%", height: "100vh", overflow: "hidden", background: "var(--bg)", color: "var(--text)", fontFamily: "'DM Sans', sans-serif" }}>
        <AdminSidebar activeId={activeId} aberto={menuAberto} onFechar={fechar} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
          <AdminTopbar title={title} backHref={backHref} onMenu={() => setMenuAberto(true)} />
          <main style={{ flex: 1, overflowY: "auto", padding: "1.25rem" }}>
            <div style={{ maxWidth: 1200, margin: "0 auto" }}>
              {semAcesso ? (
                <div style={{ ...S.card, textAlign: "center", padding: "2.5rem 1.5rem" }}>
                  <h2 style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", color: "var(--text)" }}>Sem acesso a esta área</h2>
                  <p style={{ color: "var(--text-dim)", fontSize: ".9rem", margin: "8px 0 0" }}>O seu cargo ({ROTULO_CARGO[sessao.staff.cargo]}) não inclui esta tela. Fale com o Dono se precisar de acesso.</p>
                </div>
              ) : <>
                {loadError && <div style={S.card} role="alert">
                  <h2 style={{ marginTop: 0 }}>Não foi possível carregar os dados</h2>
                  <p>{loadError}</p>
                  <button style={S.btn("primary")} onClick={() => window.location.reload()}>Tentar novamente</button>
                </div>}
                <div hidden={!!loadError}>{children}</div>
              </>}
            </div>
          </main>
        </div>
      </div>
      <ConfirmarSenha />
    </SessaoCtx.Provider>
  );
}
