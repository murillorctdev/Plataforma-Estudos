"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../AuthContext";
import type { ModuleMetadata } from "@/data/modules";
import type { Page } from "@/types";
import { Skeleton } from "@/components/Loading";
import { IconBooks, IconSearch } from "@tabler/icons-react";

interface AulaItem {
  id: string;
  titulo: string;
  tipo: "video" | "pdf";
  duracao: string;
  relevancia: "alta" | "media" | "baixa";
  concluida: boolean;
  bloqueada: boolean;
  ordem: number;
}

interface QuizInfo {
  id: string;
  titulo: string;
  numQuestoes: number;
}

interface Secao {
  id: string;
  titulo: string;
  aulas: AulaItem[];
  quiz: QuizInfo | null;
}

interface ModuloAulas {
  id: string;
  titulo: string;
  icone: string;
  tipoAcesso: "free" | "premium";
  progresso: number;
  area: { id: string; titulo: string } | null;
  secoes: Secao[];
}

type StatusFiltro = "todos" | "andamento" | "concluido";
type RelevanciaFiltro = "todas" | "alta" | "media" | "baixa";

interface Props {
  module: ModuleMetadata;
  onNavigate: (p: Page) => void;
  onOpenAuth: (tab: "login" | "register") => void;
  onOpenUpgrade?: () => void;
}

// ── Ícones ──────────────────────────────────────────────────────────────────
function PlayIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function DocIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M6 2h9l5 5v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" />
      <path d="M15 2v5h5" />
    </svg>
  );
}

function LockIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function QuizIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="var(--blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 3.5" />
      <circle cx="12" cy="16.5" r="0.6" fill="var(--blue)" stroke="none" />
    </svg>
  );
}

function ChevronRightIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="9 6 15 12 9 18" />
    </svg>
  );
}

function ChevronDownIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ transition: "transform .15s ease" }}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

const RELEVANCIA_LABEL: Record<AulaItem["relevancia"], string> = {
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};

export default function TelaDeAulasPage({ module, onNavigate, onOpenAuth, onOpenUpgrade }: Props) {
  const router = useRouter();
  const { token, isPremium, isLoggedIn } = useAuth();

  const [dados, setDados] = useState<ModuloAulas | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFiltro, setStatusFiltro] = useState<StatusFiltro>("todos");
  const [relevanciaFiltro, setRelevanciaFiltro] = useState<RelevanciaFiltro>("todas");
  // Seções fechadas (colapsadas) pelo usuário — por padrão todas ficam abertas.
  const [secoesFechadas, setSecoesFechadas] = useState<Set<string>>(new Set());

  const toggleSecao = (secaoId: string) => {
    setSecoesFechadas((prev) => {
      const next = new Set(prev);
      if (next.has(secaoId)) next.delete(secaoId);
      else next.add(secaoId);
      return next;
    });
  };

  useEffect(() => {
    let cancelado = false;
    const fetchModulo = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/modulos/${module.slug}/aulas`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error("erro-api");
        const data: ModuloAulas = await res.json();
        if (!cancelado) setDados(data);
      } catch {
        if (!cancelado) setDados(null);
      } finally {
        if (!cancelado) setLoading(false);
      }
    };
    fetchModulo();
    return () => {
      cancelado = true;
    };
  }, [module.slug, token]);

  // Primeira aula não concluída e não bloqueada — é a "aula atual" (continuar de onde parou)
  const aulaAtualId = useMemo(() => {
    if (!dados) return null;
    for (const secao of dados.secoes) {
      for (const aula of secao.aulas) {
        if (!aula.concluida && !aula.bloqueada) return aula.id;
      }
    }
    return null;
  }, [dados]);

  const passaNoFiltro = (aula: AulaItem) => {
    if (statusFiltro === "andamento" && aula.concluida) return false;
    if (statusFiltro === "concluido" && !aula.concluida) return false;
    if (relevanciaFiltro !== "todas" && aula.relevancia !== relevanciaFiltro) return false;
    return true;
  };

  const handleAulaClick = (secaoId: string, aula: AulaItem) => {
    if (aula.bloqueada) {
      if (!isLoggedIn) onOpenAuth("login");
      else onOpenUpgrade?.();
      return;
    }
    router.push(`/cursos/${module.slug}/${secaoId}?aula=${aula.ordem}`);
  };

  const handleQuizClick = (quiz: QuizInfo) => {
    router.push(`/exercicios/${module.slug}/${quiz.id}`);
  };

  return (
    <div className="page tela-de-aulas">
      <section style={{ maxWidth: 760, margin: "0 auto" }}>
        {/* Breadcrumb completo (Matemática / Área / Módulo) + progresso */}
        <div className="tda-header">
          <div className="tda-breadcrumb">
            <a onClick={() => onNavigate("cursos")} style={{ cursor: "pointer" }}>
              Matemática
            </a>
            {dados?.area && (
              <>
                <span>/</span>
                <a onClick={() => router.push(`/cursos/areas/${dados.area!.id}`)} style={{ cursor: "pointer" }}>
                  {dados.area.titulo}
                </a>
              </>
            )}
            <span>/</span>
            <span>{module.nome}</span>
          </div>
          <div className="tda-progress-row">
            <div className="progress-bar progress-bar-bg tda-progress-track">
              <div
                className="progress-fill"
                style={{ width: `${dados?.progresso ?? 0}%`, background: "var(--accent)" }}
              />
            </div>
            <span className="tda-progress-pct">{dados?.progresso ?? 0}%</span>
          </div>
        </div>

        {/* Filtros */}
        <div className="tda-filtros">
          <div className="tda-filtro-grupo">
            <span className="tda-filtro-label">Status</span>
            {(
              [
                ["todos", "Todos"],
                ["andamento", "Em andamento"],
                ["concluido", "Concluído"],
              ] as [StatusFiltro, string][]
            ).map(([valor, label]) => (
              <button
                key={valor}
                className={`tda-filtro-pill${statusFiltro === valor ? " tda-filtro-pill-active" : ""}`}
                onClick={() => setStatusFiltro(valor)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="tda-filtro-grupo">
            <span className="tda-filtro-label">Relevância</span>
            {(
              [
                ["todas", "Todas"],
                ["alta", "Alta"],
                ["media", "Média"],
                ["baixa", "Baixa"],
              ] as [RelevanciaFiltro, string][]
            ).map(([valor, label]) => (
              <button
                key={valor}
                className={`tda-filtro-pill${relevanciaFiltro === valor ? " tda-filtro-pill-active" : ""}`}
                onClick={() => setRelevanciaFiltro(valor)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Lista de aulas por seção */}
        {loading ? (
          <Skeleton variant="rows" count={6} label="Carregando aulas" />
        ) : !dados || dados.secoes.length === 0 ? (
          <div className="tda-vazio">
            <div style={{ color: "var(--text-dim)", marginBottom: ".5rem" }}><IconBooks size={32} stroke={1.5} aria-hidden="true" /></div>
            <h3 style={{ fontSize: "1.1rem", color: "var(--text)", marginBottom: ".3rem" }}>
              Nenhum conteúdo disponível neste módulo no momento
            </h3>
            <p style={{ fontSize: ".85rem", maxWidth: 450, margin: "0 auto" }}>
              Novas aulas para este módulo serão disponibilizadas em breve.
            </p>
          </div>
        ) : dados.secoes.every((secao) => secao.aulas.filter(passaNoFiltro).length === 0) ? (
          <div className="tda-vazio">
            <div style={{ color: "var(--text-dim)", marginBottom: ".5rem" }}><IconSearch size={32} stroke={1.5} aria-hidden="true" /></div>
            <h3 style={{ fontSize: "1.1rem", color: "var(--text)", marginBottom: ".3rem" }}>
              Nenhuma aula encontrada com esses filtros
            </h3>
            <p style={{ fontSize: ".85rem", maxWidth: 450, margin: "0 auto" }}>
              Tente ajustar o status ou a relevância selecionados.
            </p>
          </div>
        ) : (
          <div className="tda-secoes-grid">
            {dados.secoes.map((secao) => {
              const aulasFiltradas = secao.aulas.filter(passaNoFiltro);
              if (aulasFiltradas.length === 0) return null;

              const fechada = secoesFechadas.has(secao.id);

              return (
                <div key={secao.id} className="tda-secao">
                  <div
                    className="tda-secao-titulo"
                    onClick={() => toggleSecao(secao.id)}
                    role="button"
                    tabIndex={0}
                    aria-expanded={!fechada}
                    onKeyDown={(e) => e.key === "Enter" && toggleSecao(secao.id)}
                  >
                    <span>{secao.titulo}</span>
                    <span
                      className="tda-secao-chevron"
                      style={{ transform: fechada ? "rotate(-90deg)" : "rotate(0deg)" }}
                    >
                      <ChevronDownIcon />
                    </span>
                  </div>
                  {!fechada && (
                  <>
                  <div className="tda-aulas-lista">
                    {aulasFiltradas.map((aula) => {
                      const isAtual = aula.id === aulaAtualId;
                      return (
                        <div
                          key={aula.id}
                          className={`tda-aula-row${isAtual ? " tda-aula-atual" : ""}${aula.bloqueada ? " tda-aula-bloqueada" : ""}`}
                          onClick={() => handleAulaClick(secao.id, aula)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === "Enter" && handleAulaClick(secao.id, aula)}
                        >
                          <span className="tda-aula-icone-tipo">
                            {aula.bloqueada ? <LockIcon /> : aula.tipo === "pdf" ? <DocIcon /> : <PlayIcon />}
                          </span>
                          <span className="tda-aula-titulo">{aula.titulo}</span>
                          <span className="tda-aula-duracao">{aula.duracao}</span>
                          {aula.relevancia !== "baixa" && (
                            <span className={`tda-tag-relevancia tda-tag-${aula.relevancia}`}>
                              {RELEVANCIA_LABEL[aula.relevancia]}
                            </span>
                          )}
                          <span
                            className={`tda-checkbox${aula.concluida ? " tda-checkbox-check" : ""}`}
                            aria-label={aula.concluida ? "Aula concluída" : "Aula não concluída"}
                          >
                            {aula.concluida ? "✓" : ""}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Quiz de checagem — só aparece quando a seção tiver um (dado real, de ExercicioModel) */}
                  {secao.quiz && (
                    <div
                      className="tda-quiz-card"
                      onClick={() => handleQuizClick(secao.quiz!)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === "Enter" && handleQuizClick(secao.quiz!)}
                    >
                      <QuizIcon />
                      <div className="tda-quiz-info">
                        <div className="tda-quiz-titulo">Teste seu conhecimento</div>
                        <div className="tda-quiz-sub">
                          {secao.quiz.numQuestoes} {secao.quiz.numQuestoes === 1 ? "questão" : "questões"} sobre {secao.titulo.toLowerCase()}
                        </div>
                      </div>
                      <ChevronRightIcon />
                    </div>
                  )}
                  </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <style>{`
        .tda-header {
          margin-bottom: 1.25rem;
        }
        .tda-breadcrumb {
          display: flex;
          align-items: center;
          gap: .4rem;
          font-size: .82rem;
          color: var(--text-dim);
          margin-bottom: .6rem;
        }
        .tda-breadcrumb a:hover {
          color: var(--accent);
        }
        .tda-progress-row {
          display: flex;
          align-items: center;
          gap: .75rem;
          max-width: 520px;
        }
        .tda-progress-track {
          flex: 1;
          height: 6px;
        }
        .tda-progress-pct {
          font-size: .8rem;
          font-weight: 700;
          color: var(--accent);
          min-width: 2.4em;
          text-align: right;
        }

        .tda-filtros {
          display: flex;
          flex-wrap: wrap;
          gap: 1.25rem;
          margin-bottom: 1.5rem;
        }
        .tda-filtro-grupo {
          display: flex;
          align-items: center;
          gap: .4rem;
          flex-wrap: wrap;
        }
        .tda-filtro-label {
          font-size: .72rem;
          font-weight: 700;
          color: var(--text-dim);
          margin-right: .2rem;
        }
        .tda-filtro-pill {
          padding: .3rem .7rem;
          border-radius: 99px;
          border: 1px solid var(--border);
          background: var(--surface);
          color: var(--text-dim);
          font-size: .74rem;
          font-weight: 600;
          cursor: pointer;
          transition: border-color .15s, color .15s, background .15s;
        }
        .tda-filtro-pill:hover {
          color: var(--text);
        }
        .tda-filtro-pill-active {
          border-color: var(--accent);
          background: color-mix(in srgb, var(--accent) 16%, transparent);
          color: var(--text);
        }

        .tda-loading, .tda-vazio {
          padding: 3rem 1.5rem;
          text-align: center;
          background: var(--surface);
          border: 1px dashed var(--border);
          border-radius: 10px;
          color: var(--text-dim);
        }

        .tda-secoes-grid {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .tda-secao {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 1rem 1rem 0.5rem;
        }
        .tda-secao-titulo {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: .5rem;
          font-size: .72rem;
          font-weight: 600;
          color: var(--text-dim);
          margin-bottom: .6rem;
          padding: .25rem;
          border-radius: 6px;
          cursor: pointer;
          user-select: none;
          transition: color .15s, background .15s;
        }
        .tda-secao-titulo:hover {
          color: var(--text);
          background: var(--bg3);
        }
        .tda-secao-chevron {
          display: flex;
          align-items: center;
          flex-shrink: 0;
        }
        .tda-aulas-lista {
          display: flex;
          flex-direction: column;
        }
        .tda-aula-row {
          display: flex;
          align-items: center;
          gap: .65rem;
          padding: .6rem .5rem;
          border-radius: 8px;
          border: 2px solid transparent;
          cursor: pointer;
          transition: background .15s, border-color .15s;
        }
        .tda-aula-row:hover {
          background: var(--bg3);
        }
        .tda-aula-atual {
          border-color: var(--accent);
          background: color-mix(in srgb, var(--accent) 14%, transparent);
        }
        .tda-aula-bloqueada {
          opacity: .6;
        }
        .tda-aula-icone-tipo {
          flex-shrink: 0;
          width: 26px;
          height: 26px;
          border-radius: 7px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg3);
          color: var(--text-dim);
        }
        .tda-aula-titulo {
          flex: 1;
          min-width: 0;
          font-size: .84rem;
          font-weight: 500;
          color: var(--text);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .tda-aula-duracao {
          flex-shrink: 0;
          font-size: .72rem;
          color: var(--text-dim);
          font-variant-numeric: tabular-nums;
        }
        .tda-tag-relevancia {
          flex-shrink: 0;
          font-size: .75rem;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 99px;
          letter-spacing: .02em;
        }
        .tda-tag-alta {
          color: var(--red);
          background: color-mix(in srgb, var(--red) 14%, transparent);
        }
        .tda-tag-media {
          color: var(--accent);
          background: color-mix(in srgb, var(--accent) 16%, transparent);
        }
        .tda-checkbox {
          flex-shrink: 0;
          width: 20px;
          height: 20px;
          border-radius: 5px;
          border: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: .75rem;
          font-weight: 600;
          color: transparent;
        }
        .tda-checkbox-check {
          background: var(--green);
          border-color: var(--green);
          color: #fff;
        }

        .tda-quiz-card {
          display: flex;
          align-items: center;
          gap: .75rem;
          margin-top: .5rem;
          padding: .8rem .85rem;
          border-radius: 12px;
          background: color-mix(in srgb, var(--blue) 8%, transparent);
          border: 1px dashed color-mix(in srgb, var(--blue) 45%, transparent);
          cursor: pointer;
          transition: background .15s;
        }
        .tda-quiz-card:hover {
          background: color-mix(in srgb, var(--blue) 14%, transparent);
        }
        .tda-quiz-info { flex: 1; min-width: 0; }
        .tda-quiz-titulo {
          font-size: .82rem;
          font-weight: 700;
          color: var(--blue);
        }
        .tda-quiz-sub {
          font-size: .72rem;
          color: var(--text-dim);
          margin-top: 1px;
        }

        @media (max-width: 767px) {
          .tda-aula-titulo {
            white-space: normal;
          }
        }
      `}</style>
    </div>
  );
}
