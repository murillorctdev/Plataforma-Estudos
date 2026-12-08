"use client";
import { siteConfig } from '@/config/site';


import { useState, useEffect, useRef, useCallback, useLayoutEffect } from "react";
import { LogoSimbolo } from "./Logo";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthContext";
import {
  IconHome,
  IconBook2,
  IconPencil,
  IconInfoCircle,
  IconLayoutDashboard,
  IconX,
  IconLock,
} from "@tabler/icons-react";

import { useStreak } from "@/hooks/useStreak";
import { useProgress } from "@/hooks/useProgress";
import SearchInput from "./Topbar/SearchInput";
import StreakIndicator from "./Topbar/StreakIndicator";
import NotificationsDropdown from "./Topbar/NotificationsDropdown";
import UserMenu from "./UserMenu";
import "./Topbar/topbar.css";
import type { Page } from "@/types";
import { getModuleSlugByConteudoId } from "@/data/modules";

interface TopbarData {
  nome: string;
  streak: number;
  unreadCount: number;
  notifications: any[];
}

interface NavbarProps {
  onOpenAuth: (tab: "login" | "register") => void;
  onNavigate?: (page: Page) => void;
  onSelectConteudo?: (id: string, nome: string) => void;
}

export default function Navbar({ onOpenAuth, onNavigate, onSelectConteudo }: NavbarProps) {
  const { user, logout, isLoggedIn, isPremium, token } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { streak } = useStreak();
  const { totalPct } = useProgress();
  const [topbarData, setTopbarData] = useState<TopbarData | null>(null);

  const isUserLoggedIn = isLoggedIn || (typeof window !== "undefined" && window.location.search.includes("previewAuth=1"));

  // ── DETECÇÃO DINÂMICA DE COLISÃO DO MENU CENTRAL ──
  const [isCollapsed, setIsCollapsed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLAnchorElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);

  const checkCollision = useCallback(() => {
    if (!containerRef.current || !rightRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const rightRect = rightRef.current.getBoundingClientRect();

    // Mede a largura geométrica do mesmo menu e estados ativos usados na navbar.
    const measureEl = measureRef.current?.querySelector(".navbar-nav") as HTMLElement | null;
    if (!measureEl) return;
    const menuWidth = measureEl.getBoundingClientRect().width;

    // A colisão é contra a logo, não contra a área que também contém o hambúrguer.
    const logoRightEdge = logoRef.current?.getBoundingClientRect().right ?? containerRect.left;

    // Borda esquerda do bloco da direita (busca, streak, tema, etc.)
    const rightLeftEdge = rightRect.left;

    // Espaço livre entre a logo e os controles da direita, com uma folga de cada lado
    const BUFFER = 12;
    const livreEsq = logoRightEdge + BUFFER;
    const livreDir = rightLeftEdge - BUFFER;
    const espaco = livreDir - livreEsq;

    // Não cabe entre a logo e os controles → hambúrguer
    const largura = menuWidth;
    const shouldCollapse = largura > espaco;

    // Centro exato da barra; se ali encostaria na logo ou nos controles, desliza para dentro do espaço livre
    const centro = containerRect.left + containerRect.width / 2;
    const meia = largura / 2;
    const centroX = Math.min(Math.max(centro, livreEsq + meia), livreDir - meia);

    containerRef.current.style.setProperty("--navbar-center-x", `${centroX - containerRect.left}px`);
    setIsCollapsed(shouldCollapse);
  }, []);

  const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

  useIsomorphicLayoutEffect(() => {
    checkCollision();
  }, [checkCollision]);

  useEffect(() => {
    // Executa imediatamente no mount
    checkCollision();

    // Executa novamente no próximo quadro para garantir que os tamanhos de CSS e SVG assentaram
    const frameId = requestAnimationFrame(() => {
      checkCollision();
    });

    // Se as fontes do documento estiverem carregando, recalcula quando assentarem
    if (typeof document !== "undefined" && "fonts" in document) {
      document.fonts.ready.then(() => {
        checkCollision();
      });
    }

    let animationFrameId: number;
    const handleResize = () => {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(() => {
        checkCollision();
      });
    };

    window.addEventListener("resize", handleResize);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = requestAnimationFrame(() => {
          checkCollision();
        });
      });
      if (containerRef.current) ro.observe(containerRef.current);
      if (rightRef.current) ro.observe(rightRef.current);
      if (measureRef.current) ro.observe(measureRef.current);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(animationFrameId);
      if (ro) ro.disconnect();
    };
  }, [checkCollision]);

  useEffect(() => {
    if (!isCollapsed) {
      setMobileMenuOpen(false);
    }
  }, [isCollapsed]);

  useEffect(() => {
    if (!isLoggedIn || !token) return;

    const loadData = () => {
      fetch("/api/user/topbar-data", {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((json) => {
          if (!json.error) setTopbarData(json);
        })
        .catch(console.error);
    };

    loadData();

    window.addEventListener("activityCompleted", loadData);
    return () => window.removeEventListener("activityCompleted", loadData);
  }, [isLoggedIn, token]);

  const handleNav = (p: Page) => {
    if (onNavigate) {
      onNavigate(p);
    } else {
      router.push(p === "home" ? "/" : `/${p}`);
    }
  };

  const handleSelect = (id: string, nome: string) => {
    if (onSelectConteudo) {
      onSelectConteudo(id, nome);
    } else {
      const slug = (nome ? getModuleSlugByConteudoId(nome) : null) || getModuleSlugByConteudoId(id) || "fundamentos";
      router.push(`/cursos/${slug}`);
    }
  };

  // Fecha o menu mobile/drawer ao mudar de rota
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const checkActive = (page: string, href: string) => {
    if (page === "home") return pathname === "/";
    if (page === "cursos") return pathname.startsWith("/cursos") || pathname.startsWith('/disciplinas');
    if (page === "exercicios") return pathname.startsWith("/exercicios");
    if (page === "sobre") return pathname === "/sobre";
    if (page === "dashboard") return pathname === "/dashboard" || pathname === "/configuracoes";
    return pathname.startsWith(href);
  };

  const navItems = [
    { label: "Início", page: "home", href: "/", icon: <IconHome size={18} stroke={1.7} /> },
    { label: "Disciplinas", page: "cursos", href: "/cursos", icon: <IconBook2 size={18} stroke={1.7} /> },
    { label: "Exercícios", page: "exercicios", href: "/exercicios", icon: <IconPencil size={18} stroke={1.7} /> },
    { label: "Professores", page: "sobre", href: "/sobre", icon: <IconInfoCircle size={18} stroke={1.7} /> },
    {
      label: "Meu progresso",
      page: "dashboard",
      href: "/dashboard",
      icon: <IconLayoutDashboard size={18} stroke={1.7} />,
    },
  ];

  // ── PÍLULA ATIVA DESLIZANTE ──
  // Um único bloco amarelo, posicionado de forma absoluta atrás dos itens,
  // que desliza (transform + width) até a aba ativa a cada troca de rota —
  // em vez de cada item pintar seu próprio fundo.
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  const updatePill = useCallback(() => {
    const activeItem = navItems.find((i) => checkActive(i.page, i.href));
    const el = activeItem ? itemRefs.current[activeItem.page] : null;
    if (!el) {
      setPillStyle((s) => ({ ...s, opacity: 0 }));
      return;
    }
    setPillStyle({ left: el.offsetLeft, width: el.offsetWidth, opacity: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Recalcula a posição/largura da pílula sempre que a rota muda ou o menu
  // central volta a existir (ex.: saindo do modo colapsado/hambúrguer).
  useIsomorphicLayoutEffect(() => {
    updatePill();
  }, [updatePill, isCollapsed]);

  useEffect(() => {
    let frameId: number;
    const handleResize = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(updatePill);
    };
    window.addEventListener("resize", handleResize);

    // Recalcula depois que as fontes assentarem — a largura dos itens pode
    // mudar levemente até lá, deixando a pílula com posição/tamanho errados.
    if (typeof document !== "undefined" && "fonts" in document) {
      document.fonts.ready.then(updatePill);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(frameId);
    };
  }, [updatePill]);

  return (
    <>
      <header className={`navbar-root ${isCollapsed ? "is-collapsed" : ""}`}>
        <div className="navbar-container" ref={containerRef}>
          {/* ── 1. ÁREA ESQUERDA: Menu Hambúrguer (mobile/tablet/colapsado) + Logo ── */}
          <div className="navbar-left" ref={leftRef}>
            <button
              className={`navbar-hamburger-btn ${mobileMenuOpen ? "open" : ""}`}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
            >
              <span />
              <span />
              <span />
            </button>

            <Link href="/" className="navbar-logo" ref={logoRef} title={`${siteConfig.name}`}>
              <LogoSimbolo className="navbar-logo-icon" />
              <span className="navbar-logo-text">{siteConfig.name}</span>
            </Link>
          </div>

          {/* ── 2. ÁREA CENTRAL: Menu perfeitamente centralizado (oculto quando isCollapsed) ── */}
          {!isCollapsed && (
            <div className="navbar-center">
              <nav className="navbar-nav" aria-label="Navegação principal">
                {/* Pílula amarela que desliza até a aba ativa */}
                <div
                  className="navbar-pill"
                  style={{
                    transform: `translateX(${pillStyle.left}px)`,
                    width: `${pillStyle.width}px`,
                    opacity: pillStyle.opacity,
                  }}
                  aria-hidden="true"
                />
                {navItems.map((item) => {
                  const active = checkActive(item.page, item.href);
                  return (
                    <Link
                      key={item.page}
                      href={item.href}
                      ref={(el) => {
                        itemRefs.current[item.page] = el;
                      }}
                      className={`navbar-item ${active ? "active" : ""}`}
                      onClick={(e) => {
                        if (item.page === "dashboard" && !isUserLoggedIn) {
                          e.preventDefault();
                          onOpenAuth("login");
                          return;
                        }
                        if (onNavigate) {
                          e.preventDefault();
                          onNavigate(item.page as Page);
                        }
                      }}
                    >
                      <span className="navbar-item-icon">{item.icon}</span>
                      <span className="navbar-item-label">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          )}

          {/* ── 3. ÁREA DIREITA: Busca, Sequência, Notificações e Avatar do Usuário ── */}
          <div className="navbar-right" ref={rightRef}>
            {/* Lupa de busca */}
            <SearchInput
              onNavigate={onNavigate || handleNav}
              onSelectConteudo={onSelectConteudo || handleSelect}
            />

            {/* Indicador de sequência / streak */}
            {isUserLoggedIn && <StreakIndicator streak={streak} />}

            {/* Notificações (só para quem está logado) */}
            {isUserLoggedIn && (
              <NotificationsDropdown
                initialCount={topbarData?.unreadCount || 0}
                initialNotifications={topbarData?.notifications || []}
              />
            )}

            {/* Avatar do usuário com seta de dropdown ou botão Entrar */}
            {isUserLoggedIn ? (
              <UserMenu className="navbar-user-menu" />
            ) : (
              <button
                className="btn btn-ghost btn-secondary btn-sm navbar-login-btn"
                onClick={() => onOpenAuth("login")}
              >
                Entrar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Faixa fina de progresso geral do aluno — mesmo dado de "Meu progresso" */}
      {isUserLoggedIn && (
        <div className="navbar-progress-track" aria-hidden="true">
          <div className="navbar-progress-fill" style={{ width: `${totalPct}%` }} />
        </div>
      )}

      {/* Aviso do plano gratuito (some para premium e na própria página de planos) */}
      {isLoggedIn && !isPremium && pathname !== "/planos" && (
        <div className="free-plan-banner" role="note">
          <span className="free-plan-banner-text">
            <IconLock size={16} stroke={2} aria-hidden="true" />
            Você está no plano gratuito. Assine e desbloqueie o acesso completo.
          </span>
          <Link href="/planos" className="free-plan-banner-btn">Ver planos disponíveis</Link>
        </div>
      )}


      {/* ── 4. DRAWER E SCRIM LATERAL PARA MOBILE / TABLET ── */}
      <div
        className={`navbar-scrim ${mobileMenuOpen ? "open" : ""}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />

      <aside
        className={`navbar-drawer ${mobileMenuOpen ? "open" : ""}`}
        aria-label="Menu de navegação mobile"
      >
        <div className="navbar-drawer-header">
          <Link
            href="/"
            className="navbar-logo"
            onClick={() => setMobileMenuOpen(false)}
          >
            <LogoSimbolo className="navbar-logo-icon" />
            <span className="navbar-logo-text">{siteConfig.name}</span>
          </Link>
          <button
            className="navbar-drawer-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Fechar menu"
          >
            <IconX size={20} />
          </button>
        </div>

        <ul className="navbar-drawer-links">
          {navItems.map((item) => {
            const active = checkActive(item.page, item.href);
            return (
              <li key={item.page}>
                <Link
                  href={item.href}
                  className={`navbar-drawer-link ${active ? "active" : ""}`}
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    if (item.page === "dashboard" && !isUserLoggedIn) {
                      e.preventDefault();
                      onOpenAuth("login");
                      return;
                    }
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate(item.page as Page);
                    }
                  }}
                >
                  <span className="navbar-drawer-icon">{item.icon}</span>
                  <span className="navbar-drawer-label">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="navbar-drawer-footer">
          {isUserLoggedIn ? (
            <>
              <div className="navbar-drawer-user-info">
                <div className="navbar-drawer-user-name">
                  Olá, {user?.nome?.split(" ")[0]}!
                </div>
                <div className="navbar-drawer-user-plan">
                  Plano {isPremium ? "⭐ Premium" : "Gratuito"}
                </div>
              </div>
              {!isPremium && (
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    router.push("/planos");
                    setMobileMenuOpen(false);
                  }}
                  style={{ width: "100%", marginBottom: "0.5rem" }}
                >
                  ⭐ Upgrade Premium
                </button>
              )}
              <button
                className="btn btn-danger btn-sm"
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                style={{
                  width: "100%",
                  background: "color-mix(in srgb, var(--coral) 10%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--coral) 20%, transparent)",
                  color: "var(--red)",
                }}
              >
                Sair
              </button>
            </>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <button
                className="btn btn-ghost btn-secondary btn-sm"
                onClick={() => {
                  onOpenAuth("login");
                  setMobileMenuOpen(false);
                }}
                style={{ width: "100%" }}
              >
                Entrar
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  router.push("/planos");
                  setMobileMenuOpen(false);
                }}
                style={{ width: "100%" }}
              >
                Assinar agora
              </button>
            </div>
          )}

        </div>
      </aside>

      {/* ── CONTAINER OCULTO DE MEDIÇÃO: mede em tempo real a largura total necessária do menu ── */}
      <div
        ref={measureRef}
        aria-hidden="true"
        style={{
          position: "absolute",
          visibility: "hidden",
          pointerEvents: "none",
          top: "-9999px",
          left: "-9999px",
          display: "flex",
          width: "max-content",
        }}
      >
        <nav className="navbar-nav">
          {navItems.map((item) => (
            <div
              key={item.page}
              className={`navbar-item ${checkActive(item.page, item.href) ? "active" : ""}`}
            >
              <span className="navbar-item-icon">{item.icon}</span>
              <span className="navbar-item-label">{item.label}</span>
            </div>
          ))}
        </nav>
      </div>
    </>
  );
}
