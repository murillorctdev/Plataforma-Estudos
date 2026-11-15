"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../AuthContext";
import { useStreak } from "@/hooks/useStreak";
import { useProgress } from "@/hooks/useProgress";
import type { Categoria, Page } from "@/types";
import { CONTEUDOS_SEED, CATEGORIA_CORES } from "@/data/conteudos";
import FeedbackSection from "../FeedbackSection";

/**
 * Safe helper to get categoria color with proper type checking
 * @param cat - Category value (any type)
 * @returns CSS color string or default accent color
 */
const obterCorCategoria = (cat: any): string => {
  if (!cat || typeof cat !== "string") return "var(--accent)";
  if (!(cat in CATEGORIA_CORES)) return "var(--accent)";
  return CATEGORIA_CORES[cat as Categoria];
};

interface ProgressoItem {
  conteudo_id: string;
  nome: string;
  categoria: Categoria;
  icone: string;
  total: number;
  concluidas: number;
  percentual: number;
  proximaAula?: {
    id: string;
    titulo: string;
    duracao: string;
    ordem: number;
  } | null;
}

interface Props {
  onNavigate: (p: Page) => void;
  onSelectConteudo: (id: string, nome: string) => void;
  onSelectAula?: (id: string, nome: string, ordem: number, categoria?: string) => void;
}

const NEW_MODULES = ["Função Modular", "Função Trigonométrica"];

type ContentClickItem = {
  conteudo_id: string;
  nome: string;
  categoria?: string;
  proximaAula?: {
    ordem?: number;
  } | null;
};

const getInitials = (nome?: string) => {
  if (!nome) return "A";
  const parts = nome.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export default function DashboardPage({ onNavigate, onSelectConteudo, onSelectAula }: Props) {
  const { user, token, isLoggedIn, isPremium } = useAuth();
  const { streak } = useStreak();
  const {
    progresso: rawProgresso,
    loading: progressLoading,
    totalConcluidas,
    totalPct,
    emAndamento: rawEmAndamento,
    concluidos: rawConcluidos,
    sugestao: rawSugestao,
  } = useProgress();

  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));

    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains("dark"));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => observer.disconnect();
  }, []);

  const handleContentClick = (item: ContentClickItem) => {
    if (item.proximaAula && onSelectAula) {
      onSelectAula(item.conteudo_id, item.nome, item.proximaAula.ordem ?? 1, item.categoria);
      return;
    }
    onSelectConteudo(item.conteudo_id, item.nome);
  };

  const progresso = !isLoggedIn || !token || !user
    ? CONTEUDOS_SEED.map((c) => ({
        conteudo_id: c.nome,
        nome: c.nome,
        categoria: c.categoria,
        icone: c.icone,
        total: c.totalAulas,
        concluidas: 0,
        percentual: 0,
      }))
    : rawProgresso;

  const loading = isLoggedIn ? progressLoading : false;

  const emAndamento = isLoggedIn ? rawEmAndamento : [];
  const concluidos = isLoggedIn ? rawConcluidos : [];
  const sugestao = isLoggedIn ? rawSugestao : undefined;

  return (
    <div className="page">
      <section>
        <div
          style={{
            marginBottom: "2.5rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "1.5rem",
          }}
        >
          <div style={{ flex: "1 1 300px" }}>
            <div className="section-tag">Área do aluno</div>
            <h2 className="section-title">
              Olá, {user?.nome?.split(" ")[0] ?? "Aluno"}! 👋
            </h2>
            <p style={{ color: "var(--text-dim)", fontSize: ".95rem" }}>
              Plano {isPremium ? "⭐ Premium" : "Gratuito"} ·{" "}
              {!isPremium && (
                <span
                  style={{
                    color: "var(--accent)",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                  onClick={() => onNavigate("planos")}
                >
                  Fazer upgrade →
                </span>
              )}
            </p>
          </div>

          {sugestao?.proximaAula && (
            <div
              className="dashboard-card progress-card"
              style={{
                maxWidth: 380,
                margin: 0,
                padding: "1rem",
                flex: "1 1 300px",
              }}
            >
              <div className="dc-header" style={{ marginBottom: "0.75rem" }}>
                <span className="dc-title" style={{ fontSize: "0.85rem" }}>
                  Próxima aula
                </span>
                <span className="dc-badge">Continuar</span>
              </div>
              <div
                className="dc-lesson next-lesson-card"
                onClick={() => handleContentClick(sugestao)}
                style={{ cursor: "pointer" }}
              >
                <div className="dc-lesson-icon">{sugestao.icone}</div>
                <div className="dc-lesson-info">
                  <div className="dc-lesson-title">
                    {sugestao.proximaAula.titulo}
                  </div>
                  <div className="dc-lesson-sub">
                    {sugestao.nome} · {sugestao.proximaAula.duracao}
                  </div>
                </div>
                <div className="dc-lesson-play" />
              </div>
            </div>
          )}
        </div>

        <div className="dash-grid">
          <div className="dash-stat">
            <div className="dash-stat-num">{totalPct}%</div>
            <div className="dash-stat-label">Progresso geral</div>
          </div>
          <div className="dash-stat">
            <div className="dash-stat-num">{totalConcluidas}</div>
            <div className="dash-stat-label">Aulas concluídas</div>
          </div>
          <div className="dash-stat">
            <div className="dash-stat-num">{emAndamento.length}</div>
            <div className="dash-stat-label">Em andamento</div>
          </div>
          <div className="dash-stat">
            <div className="dash-stat-num">{concluidos.length}</div>
            <div className="dash-stat-label">Conteúdos finalizados</div>
          </div>
        </div>

        {emAndamento.length > 0 && (
          <div style={{ marginBottom: "2.5rem" }}>
            <div className="dash-section-title">📚 Em andamento</div>
            <div className="em-andamento-grid">
              {emAndamento.map((p) => {
                return (
                  <div
                    key={p.conteudo_id}
                    className="em-andamento-card"
                    onClick={() => handleContentClick(p)}
                  >
                    <div className="eac-header">
                      <div className="eac-icon">{p.icone}</div>
                      <div>
                        <div className="eac-name">{p.nome}</div>
                        <div className="eac-pct">
                          {p.concluidas}/{p.total} aulas
                        </div>
                      </div>
                    </div>
                    <div className="cc-bar-label">
                      <span
                        style={{ fontSize: ".72rem", color: "var(--text-dim)" }}
                      >
                        Progresso
                      </span>
                      <span
                        style={{
                          fontFamily: "'IBM Plex Mono', monospace",
                          fontSize: ".72rem",
                          color: p.percentual > 0 ? "var(--accent)" : "var(--text-dim)",
                          fontWeight: 600,
                        }}
                      >
                        {p.percentual}%
                      </span>
                    </div>
                    <div className="progress-bar">
                      {p.percentual > 0 && (
                        <div
                          className="progress-fill"
                          style={{
                            width: `${p.percentual}%`,
                            transition: "width 0.6s ease",
                          }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <div className="dash-section-title">🗂 Todos os conteúdos</div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
              gap: "1rem",
            }}
          >
            {progresso.map((p) => {
              return (
                <div
                  key={p.conteudo_id}
                  className="em-andamento-card"
                  onClick={() => handleContentClick(p)}
                >
                  <div className="eac-header">
                    <div className="eac-icon">{p.icone}</div>
                    <div>
                      <div className="eac-name">
                        {p.nome}
                        {NEW_MODULES.includes(p.nome) && (
                          <span className="badge-new">Novo</span>
                        )}
                      </div>
                      <div
                        className="eac-pct"
                        style={{ fontSize: ".72rem", color: "var(--text-dim)" }}
                      >
                        {p.categoria}
                      </div>
                    </div>
                    {p.percentual === 100 && (
                      <div
                        style={{
                          marginLeft: "auto",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          color: "var(--accent)",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                        }}
                      >
                        <span>Concluído</span>
                        <span style={{ fontSize: "1rem" }}>✓</span>
                      </div>
                    )}
                  </div>
                  <div className="progress-bar" style={{ marginTop: ".75rem" }}>
                    {p.percentual > 0 && (
                      <div
                        className="progress-fill"
                        style={{
                          width: `${p.percentual}%`,
                          transition: "width 0.6s ease",
                        }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <FeedbackSection />
      </section>
    </div>
  );
}
