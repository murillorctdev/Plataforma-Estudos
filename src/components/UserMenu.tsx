"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthContext";
import { useProgress } from "@/hooks/useProgress";
import { useStreak } from "@/hooks/useStreak";
import { useTheme } from "./ThemeContext";
import { THEME_LABELS, THEME_PREFERENCES, type ThemePreference } from "@/lib/theme";
import {
  IconUser,
  IconLayoutDashboard,
  IconChartBar,
  IconNotebook,
  IconSettings,
  IconHelpCircle,
  IconLogout,
  IconCreditCard,
  IconChevronDown,
  IconChevronRight,
  IconSun,
  IconMoon,
  IconChalkboard,
  IconContrast,
  IconDeviceDesktop,
} from "@tabler/icons-react";

import { Tag } from '@/components/ui';
/** Extrai as iniciais do nome (até 2 letras). */
function getInitials(nome?: string): string {
  if (!nome) return "U";
  const parts = nome.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface UserMenuProps {
  className?: string;
}

const THEME_ICONS: Record<ThemePreference, typeof IconSun> = {
  caderno: IconSun,
  lousa: IconChalkboard,
  madrugada: IconMoon,
  foco: IconContrast,
  sistema: IconDeviceDesktop,
};

export default function UserMenu({ className = "" }: UserMenuProps) {
  const { user, logout, isLoggedIn, isPremium } = useAuth();
  const { preference, setPreference } = useTheme();
  const { totalConcluidas: totalAulasConcluidas, totalPct: progressoPct, cursosAtivos } = useProgress();
  const { streak } = useStreak();
  const router = useRouter();
  const [dropOpen, setDropOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dropOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDropOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [dropOpen]);

  useEffect(() => {
    if (!dropOpen) setThemeMenuOpen(false);
  }, [dropOpen]);

  const isPreview = typeof window !== 'undefined' && window.location.search.includes('previewAuth=1');
  if (!isLoggedIn && !isPreview) return null;

  const initials = getInitials(user?.nome) || "MT";

  return (
    <div className={`user-menu ${className}`} ref={menuRef}>
      <button
        type="button"
        className="ud-avatar-trigger"
        onClick={() => setDropOpen((o) => !o)}
        aria-label="Menu do usuário"
        aria-expanded={dropOpen}
      >
        <div className="ud-avatar-btn">
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt="Avatar"
              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }}
            />
          ) : (
            initials
          )}
        </div>
        <IconChevronDown
          size={14}
          stroke={2}
          className={`ud-avatar-chevron ${dropOpen ? "open" : ""}`}
        />
      </button>

      <div className={`user-dropdown ${dropOpen ? "open" : ""}`}>
        <div className="ud-header">
          <div className="ud-header-avatar">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.nome}
                style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }}
              />
            ) : (
              initials
            )}
          </div>
          <div className="ud-header-info">
            <div className="ud-header-name">{user?.nome}</div>
            <div className="ud-header-email">
              {user?.email}
              <span className={`ud-plan-badge ${isPremium ? "premium" : ""}`}>
                {isPremium ? "Premium" : "Gratuito"}
              </span>
            </div>
          </div>
        </div>

        <div className="ud-stats-row">
          <div className="ud-stat">
            <span className="ud-stat-value">{totalAulasConcluidas}</span>
            <span className="ud-stat-label">Aulas</span>
          </div>
          <div className="ud-stat-divider" />
          <div className="ud-stat">
            <span className="ud-stat-value">{cursosAtivos}</span>
            <span className="ud-stat-label">Cursos</span>
          </div>
          <div className="ud-stat-divider" />
          <div className="ud-stat">
            <span className="ud-stat-value">{streak}</span>
            <span className="ud-stat-label">{streak === 1 ? "Dia seguido" : "Dias seguidos"}</span>
          </div>
        </div>

        <div className="ud-progress-section">
          <div className="ud-progress-labels">
            <span>Progresso geral</span>
            <span>{progressoPct}%</span>
          </div>
          <div className="ud-progress-track">
            <div className="ud-progress-fill" style={{ width: `${progressoPct}%` }} />
          </div>
        </div>

        <div className="ud-divider" />

        {/* Planos (saiu da navbar). Para quem é free, fica em destaque. */}
        <div
          className={`ud-item${!isPremium ? " ud-upgrade" : ""}`}
          onClick={() => {
            router.push("/planos");
            setDropOpen(false);
          }}
        >
          <IconCreditCard size={16} stroke={1.8} />
          Planos
          {!isPremium && <Tag className="ud-badge">Upgrade</Tag>}
        </div>

        {/* ── Bloco de Aprendizado & Aluno ── */}
        <div
          className="ud-item"
          onClick={() => {
            router.push("/area-do-aluno");
            setDropOpen(false);
          }}
        >
          <IconUser size={16} stroke={1.8} />
          Área do Aluno
        </div>

        <div
          className="ud-item"
          onClick={() => {
            router.push("/dashboard");
            setDropOpen(false);
          }}
        >
          <IconLayoutDashboard size={16} stroke={1.8} />
          Meu progresso
        </div>

        <div
          className="ud-item"
          onClick={() => {
            router.push("/dashboard");
            setDropOpen(false);
          }}
        >
          <IconChartBar size={16} stroke={1.8} />
          Meu Desempenho
        </div>

        <div
          className="ud-item"
          onClick={() => {
            router.push("/exercicios/caderno");
            setDropOpen(false);
          }}
        >
          <IconNotebook size={16} stroke={1.8} />
          Caderno de erros
        </div>

        <div className="ud-divider" />

        {/* ── Bloco de Ajustes & Suporte ── */}
        <div className={`ud-theme-menu ${themeMenuOpen ? "open" : ""}`}>
          <div
            className="ud-item ud-theme-trigger"
            onClick={() => setThemeMenuOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={themeMenuOpen}
          >
            <IconSun size={16} stroke={1.8} />
            <span>Tema</span>
            <IconChevronRight size={15} stroke={1.8} className="ud-theme-chevron" />
          </div>

          <div className="ud-theme-submenu" role="menu" aria-label="Escolher tema">
            {THEME_PREFERENCES.map((pref) => {
              const Icone = THEME_ICONS[pref];
              const ativo = preference === pref;
              return (
                <button
                  key={pref}
                  type="button"
                  className="ud-theme-option"
                  onClick={() => setPreference(pref)}
                  role="menuitemradio"
                  aria-checked={ativo}
                >
                  <Icone size={16} stroke={1.8} />
                  <span>{THEME_LABELS[pref]}</span>
                  {ativo && <span className="ud-theme-check" aria-hidden="true">✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="ud-item"
          onClick={() => {
            router.push("/configuracoes");
            setDropOpen(false);
          }}
        >
          <IconSettings size={16} stroke={1.8} />
          Configurações
        </div>

        <div
          className="ud-item"
          onClick={() => {
            router.push("/ajuda");
            setDropOpen(false);
          }}
        >
          <IconHelpCircle size={16} stroke={1.8} />
          Central de Ajuda
        </div>

        <div className="ud-divider" />

        {/* ── Logout ── */}
        <div
          className="ud-item ud-logout"
          onClick={() => {
            logout();
            setDropOpen(false);
          }}
        >
          <IconLogout size={16} stroke={1.8} />
          Sair
        </div>
      </div>
    </div>
  );
}
