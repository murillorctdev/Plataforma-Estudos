"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import SiteShell from "@/components/SiteShell";
import { useAuth } from "@/components/AuthContext";
import { useProgress } from "@/hooks/useProgress";
import { useStreak } from "@/hooks/useStreak";
import { useUI } from "@/contexts/UIContext";
import {
  IconBook2,
  IconPencil,
  IconLayoutDashboard,
  IconChartBar,
  IconPlayerPlay,
  IconFlame,
  IconAward,
  IconArrowRight,
  IconNotebook,
} from "@tabler/icons-react";
import type { Page } from "@/types";

export default function AreaDoAlunoRoute() {
  const router = useRouter();
  const { user, isLoggedIn, isInitialized } = useAuth();
  const { openAuth } = useUI();
  const { totalConcluidas, totalPct, cursosAtivos } = useProgress();
  const { streak } = useStreak();

  const handleNavigate = (p: Page) => {
    router.push(p === "home" ? "/" : `/${p}`);
  };

  if (!isInitialized) return null;

  if (!isLoggedIn) {
    return (
      <SiteShell>
        <div
          className="page"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "75vh",
            flexDirection: "column",
            gap: "1.25rem",
            textAlign: "center",
            padding: "2rem",
          }}
        >
          <div style={{ fontSize: "3.5rem" }}>🎓</div>
          <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.6rem", fontWeight: 700, margin: 0 }}>
            Área do Aluno
          </h1>
          <p style={{ color: "var(--text-dim)", maxWidth: "420px", fontSize: "0.92rem", margin: 0 }}>
            Acesse seus cursos, caderno de questões, simulados e metas de estudo personalizadas.
          </p>
          <button className="btn btn-primary btn-md" onClick={() => openAuth("login")}>
            Entrar na minha conta
          </button>
        </div>
      </SiteShell>
    );
  }

  const firstName = user?.nome?.split(" ")[0] || "Aluno";

  return (
    <SiteShell>
      <div className="page" style={{ maxWidth: "1200px", margin: "0 auto", padding: "1.5rem 1.5rem 4rem" }}>
        
        {/* ── Boas-vindas ── */}
        <div
          style={{
            background: "linear-gradient(135deg, var(--surface) 0%, var(--surface2) 100%)",
            border: "1px solid var(--border)",
            borderRadius: "16px",
            padding: "2rem",
            marginBottom: "2rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1.5rem",
            boxShadow: "0 10px 30px rgba(0,0,0,0.12)",
          }}
        >
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.8rem", color: "var(--accent)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.4rem" }}>
              <IconAward size={16} /> Central de Estudos
            </div>
            <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.8rem", fontWeight: 800, margin: "0 0 0.5rem", color: "var(--text)" }}>
              Olá, {firstName}! Pronto para evoluir hoje?
            </h1>
            <p style={{ color: "var(--text-dim)", fontSize: "0.92rem", margin: 0 }}>
              Você já concluiu <strong>{totalConcluidas} aulas</strong> e mantém uma sequência ativa de <strong>{streak} dias</strong>.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link
              href="/cursos"
              className="btn btn-primary btn-md"
              style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            >
              <IconPlayerPlay size={18} /> Continuar Estudando
            </Link>
            <Link
              href="/exercicios"
              className="btn btn-ghost btn-secondary btn-md"
              style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            >
              <IconPencil size={18} /> Questões
            </Link>
            <Link
              href="/exercicios?tab=simulados"
              className="btn btn-ghost btn-secondary btn-md"
              style={{ display: "inline-flex", alignItems: "center", gap: "8px", border: "1px solid var(--accent)", color: "var(--accent)" }}
            >
              ⏱ Simulados
            </Link>
          </div>
        </div>

        {/* ── Cards de Acesso Rápido ── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "1.25rem",
            marginBottom: "2.5rem",
          }}
        >
          {/* Card 1: Cursos */}
          <Link
            href="/cursos"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "14px",
              padding: "1.5rem",
              textDecoration: "none",
              transition: "transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ width: "42px", height: "42px", borderRadius: "10px", background: "rgba(168, 121, 26, 0.12)", color: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1rem" }}>
                <IconBook2 size={22} />
              </div>
              <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.1rem", fontWeight: 700, margin: "0 0 0.4rem", color: "var(--text)" }}>
                Meus Cursos
              </h3>
              <p style={{ color: "var(--text-dim)", fontSize: "0.85rem", margin: "0 0 1rem", lineHeight: 1.4 }}>
                Acesse suas aulas em vídeo organizadas por módulos e trilhas.
              </p>
            </div>
            <span style={{ color: "var(--accent)", fontSize: "0.85rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "4px" }}>
              Ver aulas <IconArrowRight size={16} />
            </span>
          </Link>

          {/* Card 2: Caderno de Questões */}
          <Link
            href="/exercicios"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "14px",
              padding: "1.5rem",
              textDecoration: "none",
              transition: "transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ width: "42px", height: "42px", borderRadius: "10px", background: "rgba(59, 130, 246, 0.12)", color: "#3b82f6", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1rem" }}>
                <IconNotebook size={22} />
              </div>
              <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.1rem", fontWeight: 700, margin: "0 0 0.4rem", color: "var(--text)" }}>
                Caderno de Questões
              </h3>
              <p style={{ color: "var(--text-dim)", fontSize: "0.85rem", margin: "0 0 1rem", lineHeight: 1.4 }}>
                Banco de exercícios comentados com gabarito passo a passo.
              </p>
            </div>
            <span style={{ color: "#3b82f6", fontSize: "0.85rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "4px" }}>
              Resolver questões <IconArrowRight size={16} />
            </span>
          </Link>

          {/* Card 3: Meu Desempenho */}
          <Link
            href="/dashboard"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "14px",
              padding: "1.5rem",
              textDecoration: "none",
              transition: "transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ width: "42px", height: "42px", borderRadius: "10px", background: "rgba(16, 185, 129, 0.12)", color: "#10b981", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1rem" }}>
                <IconChartBar size={22} />
              </div>
              <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.1rem", fontWeight: 700, margin: "0 0 0.4rem", color: "var(--text)" }}>
                Meu Desempenho
              </h3>
              <p style={{ color: "var(--text-dim)", fontSize: "0.85rem", margin: "0 0 1rem", lineHeight: 1.4 }}>
                Taxa de acertos, tempo de estudo e relatórios de evolução.
              </p>
            </div>
            <span style={{ color: "#10b981", fontSize: "0.85rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "4px" }}>
              Ver métricas <IconArrowRight size={16} />
            </span>
          </Link>

          {/* Card 4: Sequência & Conquistas */}
          <Link
            href="/dashboard"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "14px",
              padding: "1.5rem",
              textDecoration: "none",
              transition: "transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ width: "42px", height: "42px", borderRadius: "10px", background: "rgba(245, 158, 11, 0.12)", color: "#f59e0b", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1rem" }}>
                <IconFlame size={22} />
              </div>
              <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.1rem", fontWeight: 700, margin: "0 0 0.4rem", color: "var(--text)" }}>
                Sequência: {streak} dias
              </h3>
              <p style={{ color: "var(--text-dim)", fontSize: "0.85rem", margin: "0 0 1rem", lineHeight: 1.4 }}>
                Estude pelo menos 1 aula ou resolva 1 questão diária para manter o fogo aceso.
              </p>
            </div>
            <span style={{ color: "#f59e0b", fontSize: "0.85rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "4px" }}>
              Ver sequência <IconArrowRight size={16} />
            </span>
          </Link>
        </div>

      </div>
    </SiteShell>
  );
}
