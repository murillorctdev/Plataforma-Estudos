"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../AuthContext";
import type { Page, ExercicioComProgresso, Exercicio, SimuladoComProgresso, Simulado } from "@/types";
import { MODULES, type ModuleMetadata, exerciseBelongsToModule } from "@/data/modules";
import { CONTEUDOS_SEED } from "@/data/conteudos";
import { EXERCICIOS_SEED } from "@/data/exercicios";
import { SIMULADOS_SEED } from "@/data/simulados";
import { IconClock, IconSparkles, IconLock, IconCheck, IconRotate, IconBooks, IconBulb } from "@tabler/icons-react";

interface Props {
  onNavigate: (p: Page) => void;
  onOpenAuth: (tab: "login" | "register") => void;
  onOpenUpgrade?: () => void;
}

interface ModuleExerciseCardProps {
  module: ModuleMetadata;
  exercises: ExercicioComProgresso[];
  isPremium: boolean;
}

function ModuleExerciseCardItem({ module, exercises, isPremium }: ModuleExerciseCardProps) {
  const [hovered, setHovered] = useState(false);

  // Filtra os blocos de exercício pertencentes a este módulo
  const items = exercises.filter((ex) => exerciseBelongsToModule(ex, module));

  const totalBlocos = items.length;
  const totalQuestoes = items.reduce((acc, ex) => acc + (ex.totalQuestoes || 0), 0);
  const questoesConcluidas = items.reduce((acc, ex) => acc + (ex.questoesRespondidas || 0), 0);

  // Progresso ponderado por QUESTÃO (não aula)
  const pct = totalQuestoes > 0 ? Math.round((questoesConcluidas / totalQuestoes) * 100) : 0;

  // Verifica se o módulo está 100% bloqueado para o usuário
  const hasAnyFree = items.some((ex) => !ex.premium);
  const isAllLocked = !isPremium && !hasAnyFree && totalBlocos > 0;

  return (
    <Link
      href={`/exercicios/${module.slug}`}
      style={{ textDecoration: "none", color: "inherit", display: "block" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className="module-card"
        style={{
          background: "var(--surface)",
          border: `1px solid ${hovered ? "var(--accent)" : "var(--border)"}`,
          borderRadius: "10px",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          minHeight: 0,
          boxShadow: "none",
          transition: "border-color 0.2s ease, transform 0.2s ease",
          transform: hovered ? "translateY(-2px)" : "none",
          cursor: "pointer",
        }}
      >
        <div>
          {/* Topo do Card: Ícone 38px + Metadados */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            {/* Ícone do Módulo em quadrado de 38px com glifo em var(--accent) */}
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: "8px",
                border: "1.5px solid var(--accent)",
                background: "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 600,
                fontSize: "17px",
                color: "var(--accent)",
                flexShrink: 0,
              }}
            >
              {module.glyph}
            </div>

            {/* Metadados à direita */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {isAllLocked && (
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    color: "var(--text-dim)",
                    border: "1px solid var(--border)",
                    borderRadius: "4px",
                    padding: "2px 6px",
                    letterSpacing: "0.02em",
                  }}
                >
                  Premium
                </span>
              )}
              <span
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: "12px",
                  color: "var(--text-dim)",
                  fontWeight: 500,
                }}
              >
                {totalBlocos} {totalBlocos === 1 ? "bloco de questão" : "blocos de questão"} · {totalQuestoes}{" "}
                {totalQuestoes === 1 ? "questão" : "questões"}
              </span>
            </div>
          </div>

          {/* Nome do Módulo */}
          <h3
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 600,
              fontSize: "1.22rem",
              color: "var(--text)",
              margin: "0 0 6px 0",
              letterSpacing: "-0.3px",
              lineHeight: 1.3,
            }}
          >
            {module.nome}
          </h3>

          {/* Descrição Curta */}
          <p
            style={{
              fontSize: "0.85rem",
              color: "var(--text-dim)",
              lineHeight: 1.5,
              margin: 0,
            }}
          >
            {module.descricao}
          </p>
        </div>

        {/* Rodapé: Barra de Progresso e Indicador 'Ver módulo →' */}
        <div style={{ marginTop: "22px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "6px",
              fontSize: "11px",
            }}
          >
            <span style={{ color: "var(--text-dim)", fontWeight: 500 }}>Progresso</span>
            <span
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontWeight: 600,
                color: pct > 0 ? "var(--accent)" : "var(--text-dim)",
              }}
            >
              {pct}%
            </span>
          </div>

          <div
            style={{
              height: "4px",
              background: "var(--border)",
              borderRadius: "2px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${pct}%`,
                background: "var(--accent)",
                borderRadius: "2px",
                transition: "width 0.4s ease",
              }}
            />
          </div>

          <div style={{ marginTop: "16px", display: "flex", justifyContent: "flex-end" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "7px 14px",
                borderRadius: "6px",
                border: `1px solid ${hovered ? "var(--accent)" : "var(--border)"}`,
                color: hovered ? "var(--accent)" : "var(--text)",
                fontSize: "13px",
                fontWeight: 500,
                transition: "color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease, transform 0.2s ease",
                background: "transparent",
              }}
            >
              Ver módulo →
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

interface SimuladoCardProps {
  simulado: SimuladoComProgresso;
  isPremium: boolean;
  onOpenUpgrade?: () => void;
  onNavigate: (p: Page) => void;
}

function SimuladoCardItem({ simulado, isPremium, onOpenUpgrade, onNavigate }: SimuladoCardProps) {
  const [hovered, setHovered] = useState(false);
  const router = useRouter();

  const isCompleted = simulado.status === "Concluído";
  const isInProgress = simulado.status === "Em andamento";
  const scorePercent = simulado.percentual ?? 0;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isPremium) {
      if (onOpenUpgrade) {
        onOpenUpgrade();
      } else {
        onNavigate("planos");
      }
      return;
    }
    router.push(`/exercicios/simulados/${simulado._id}`);
  };

  return (
    <div
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "var(--surface)",
        border: `1px solid ${hovered ? "var(--accent)" : "var(--border)"}`,
        borderRadius: "10px",
        padding: "24px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        minHeight: "230px",
        boxShadow: "none",
        transition: "border-color 0.2s ease, transform 0.2s ease",
        transform: hovered ? "translateY(-2px)" : "none",
        cursor: "pointer",
        position: "relative",
      }}
    >
      <div>
        {/* Topo do Card: Ícone 38px + Metadados */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            marginBottom: "16px",
          }}
        >
          {/* Ícone do Simulado em quadrado de 38px */}
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: "8px",
              border: "1.5px solid var(--accent)",
              background: "transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--accent)",
              flexShrink: 0,
            }}
          >
            <IconClock size={20} stroke={2} />
          </div>

          {/* Badges de Acesso e Metadados */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span
              style={{
                fontSize: "10px",
                fontWeight: 700,
                color: isPremium ? "var(--accent)" : "var(--text-dim)",
                border: `1px solid ${isPremium ? "var(--accent)" : "var(--border)"}`,
                borderRadius: "4px",
                padding: "2px 7px",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              {!isPremium && <IconLock size={11} stroke={2.5} />}
              PREMIUM
            </span>

            <span
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: "12px",
                color: "var(--text-dim)",
                fontWeight: 500,
              }}
            >
              {simulado.totalQuestoes} questões · {simulado.tempoLimiteMinutos} min
            </span>
          </div>
        </div>

        {/* Título do Simulado */}
        <h3
          style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 600,
            fontSize: "1.22rem",
            color: "var(--text)",
            margin: "0 0 6px 0",
            letterSpacing: "-0.3px",
            lineHeight: 1.3,
          }}
        >
          {simulado.titulo}
        </h3>

        {/* Descrição */}
        <p
          style={{
            fontSize: "0.85rem",
            color: "var(--text-dim)",
            lineHeight: 1.5,
            margin: 0,
          }}
        >
          {simulado.descricao}
        </p>
      </div>

      {/* Rodapé: Status do Aluno e Ação */}
      <div style={{ marginTop: "22px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "12px",
            fontSize: "12px",
          }}
        >
          <span style={{ color: "var(--text-dim)", fontWeight: 500 }}>Status</span>
          <span
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontWeight: 600,
              fontSize: "12px",
              color: isCompleted
                ? (scorePercent >= 70 ? "var(--green, #3fcf8e)" : "var(--accent)")
                : isInProgress
                ? "var(--accent)"
                : "var(--text-dim)",
            }}
          >
            {isCompleted
              ? `Concluído (${simulado.acertos}/${simulado.totalQuestoes} acertos · ${scorePercent}%)`
              : isInProgress
              ? "Em andamento"
              : "Não iniciado"}
          </span>
        </div>

        {/* Botão Indicador */}
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 14px",
              borderRadius: "6px",
              border: `1px solid ${hovered ? "var(--accent)" : "var(--border)"}`,
              color: hovered ? "var(--accent)" : "var(--text)",
              fontSize: "13px",
              fontWeight: 500,
              transition: "color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease, transform 0.2s ease",
              background: !isPremium ? "rgba(201,162,39,0.06)" : "transparent",
            }}
          >
            {!isPremium ? (
              <>
                <IconLock size={14} /> Desbloquear Simulado
              </>
            ) : isCompleted ? (
              <>
                <IconRotate size={14} /> Ver Resultado / Refazer →
              </>
            ) : isInProgress ? (
              <>Continuar Simulado →</>
            ) : (
              <>Iniciar Simulado →</>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function ExercisesPage({ onNavigate, onOpenAuth, onOpenUpgrade }: Props) {
  const { user, isLoggedIn, isPremium, token } = useAuth();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "simulados" ? "simulados" : "modulos";
  const [activeTab, setActiveTab] = useState<"modulos" | "simulados">(initialTab);

  const [exercises, setExercises] = useState<ExercicioComProgresso[]>([]);
  const [simulados, setSimulados] = useState<SimuladoComProgresso[]>([]);
  const [loading, setLoading] = useState(true);

  // Carrega exercícios
  useEffect(() => {
    const loadExercises = async () => {
      try {
        const res = await fetch("/api/exercicios");
        const data = await res.json();

        if (Array.isArray(data)) {
          const mapped: ExercicioComProgresso[] = data.map((ex: any) => {
            const conteudoNome =
              typeof ex.conteudo_id === "object" && ex.conteudo_id?.nome
                ? ex.conteudo_id.nome
                : String(ex.conteudo_id || "Geral");

            let categoria =
              typeof ex.conteudo_id === "object" && ex.conteudo_id?.categoria
                ? ex.conteudo_id.categoria
                : "";

            if (!categoria) {
              const seed = CONTEUDOS_SEED.find(
                (c) => c.nome.toLowerCase() === conteudoNome.toLowerCase()
              );
              categoria = seed?.categoria || "";
            }

            const baseEx: Exercicio = {
              _id: String(ex._id),
              titulo: String(ex.titulo),
              conteudo_id: conteudoNome,
              categoria,
              dificuldade: (ex.dificuldade || "Médio") as "Fácil" | "Médio" | "Difícil",
              totalQuestoes: Number(ex.questoes?.length || ex.totalQuestoes || 0),
              premium: ex.tipoAcesso === "premium" || ex.premium === true,
              questoes: ex.questoes || [],
            };

            if (!isLoggedIn) {
              return { ...baseEx, questoesRespondidas: 0, status: "Não iniciado", percentual: 0 };
            }

            let respondidas = 0;
            let acertos = 0;
            let derivedStatus: "Não iniciado" | "Em andamento" | "Concluído" = "Não iniciado";
            let perc = 0;
            let concluidoEm: number | undefined = undefined;

            try {
              const map = JSON.parse(localStorage.getItem("cursinho_exercise_progress") || "{}");
              if (map[baseEx._id]) {
                const item = map[baseEx._id];
                respondidas =
                  typeof item.questoesRespondidas === "number"
                    ? item.questoesRespondidas
                    : typeof item.acertos === "number"
                    ? item.acertos
                    : 0;

                acertos = typeof item.acertos === "number" ? item.acertos : respondidas;

                if (baseEx.totalQuestoes > 0 && respondidas >= baseEx.totalQuestoes) {
                  derivedStatus = "Concluído";
                } else if (respondidas > 0) {
                  derivedStatus = "Em andamento";
                }

                perc = baseEx.totalQuestoes > 0 ? Math.round((acertos / baseEx.totalQuestoes) * 100) : 0;

                if (item.concluidoEm) {
                  concluidoEm =
                    typeof item.concluidoEm === "number"
                      ? item.concluidoEm
                      : new Date(item.concluidoEm).getTime();
                }
              }
            } catch (e) {}

            return {
              ...baseEx,
              questoesRespondidas: respondidas,
              status: derivedStatus,
              percentual: perc,
              totalQuestoes: baseEx.totalQuestoes,
              concluidoEm,
            };
          });
          setExercises(mapped);
        } else {
          setExercises(
            EXERCICIOS_SEED.map((ex) => ({
              ...ex,
              questoesRespondidas: 0,
              status: "Não iniciado",
              percentual: 0,
            }))
          );
        }
      } catch (err) {
        console.error("Erro ao carregar exercícios:", err);
      }
    };

    loadExercises();
  }, [isLoggedIn]);

  // Carrega simulados
  useEffect(() => {
    const loadSimulados = async () => {
      try {
        const res = await fetch("/api/simulados");
        const data = await res.json();
        const baseList: Simulado[] = Array.isArray(data) ? data : SIMULADOS_SEED;

        const progressMap = JSON.parse(localStorage.getItem("cursinho_simulados_progress") || "{}");

        const mappedSimulados: SimuladoComProgresso[] = baseList.map((sim) => {
          const item = progressMap[sim._id];
          let status: "Não iniciado" | "Em andamento" | "Concluído" = "Não iniciado";
          let acertos = item?.acertos ?? 0;
          let percentual = item?.percentual ?? 0;
          let tempoGastoSegundos = item?.tempoGastoSegundos ?? 0;
          let concluidoEm = item?.concluidoEm;

          if (item?.status === "Concluído" || item?.concluidoEm) {
            status = "Concluído";
          } else if (item?.targetEndTime && Date.now() < item.targetEndTime) {
            status = "Em andamento";
          }

          return {
            ...sim,
            status,
            acertos,
            percentual,
            tempoGastoSegundos,
            concluidoEm,
          };
        });

        setSimulados(mappedSimulados);
      } catch (err) {
        console.error("Erro ao carregar simulados:", err);
        setSimulados(
          SIMULADOS_SEED.map((s) => ({
            ...s,
            status: "Não iniciado",
            percentual: 0,
          }))
        );
      } finally {
        setLoading(false);
      }
    };

    loadSimulados();
  }, [isLoggedIn, token]);

  const totalBlocosGlobal = exercises.length;
  const totalQuestoesGlobal = exercises.reduce((acc, ex) => acc + (ex.totalQuestoes || 0), 0);

  return (
    <div className="page">
      <section>
        {/* Cabeçalho de Introdução */}
        <div style={{ marginBottom: "2rem" }}>
          <div className="section-tag">Prática & Provas</div>
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "1rem",
              marginTop: "4px",
            }}
          >
            <div>
              <h1 className="section-title" style={{ margin: "0 0 6px 0" }}>
                {activeTab === "modulos" ? "Exercícios por Módulo" : "Simulados ENEM"}
              </h1>
              <p className="section-sub" style={{ margin: 0 }}>
                {activeTab === "modulos"
                  ? "Treine e consolide seus conhecimentos com questões resolvidas e comentadas."
                  : "Treine em condição real de prova com tempo cronometrado e avaliação de desempenho."}
              </p>
            </div>

            {/* Estatísticas resumidas da plataforma */}
            <div style={{ display: "flex", gap: "1.5rem" }}>
              <div>
                <div
                  style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: "1.3rem",
                    fontWeight: 700,
                    color: "var(--text)",
                    lineHeight: 1.1,
                  }}
                >
                  {MODULES.length}
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-dim)", marginTop: 2 }}>
                  Módulos
                </div>
              </div>
              <div>
                <div
                  style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: "1.3rem",
                    fontWeight: 700,
                    color: "var(--text)",
                    lineHeight: 1.1,
                  }}
                >
                  {simulados.length}
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-dim)", marginTop: 2 }}>
                  Simulados
                </div>
              </div>
              <div>
                <div
                  style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: "1.3rem",
                    fontWeight: 700,
                    color: "var(--text)",
                    lineHeight: 1.1,
                  }}
                >
                  {totalQuestoesGlobal > 0 ? totalQuestoesGlobal : "300+"}
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-dim)", marginTop: 2 }}>
                  Questões
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navegação por Abas (Módulos vs Simulados) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "2rem",
            borderBottom: "1px solid var(--border)",
            paddingBottom: "12px",
          }}
        >
          <button
            onClick={() => setActiveTab("modulos")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "9px 18px",
              borderRadius: "8px",
              border: `1px solid ${activeTab === "modulos" ? "var(--accent)" : "transparent"}`,
              background: activeTab === "modulos" ? "var(--surface)" : "transparent",
              color: activeTab === "modulos" ? "var(--text)" : "var(--text-dim)",
              fontFamily: "inherit",
              fontWeight: 600,
              fontSize: "0.92rem",
              cursor: "pointer",
              transition: "color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease, transform 0.2s ease",
            }}
          >
            <IconBooks size={18} stroke={1.5} aria-hidden="true" />
            Módulos por Matéria
          </button>

          <button
            onClick={() => setActiveTab("simulados")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "9px 18px",
              borderRadius: "8px",
              border: `1px solid ${activeTab === "simulados" ? "var(--accent)" : "transparent"}`,
              background: activeTab === "simulados" ? "var(--surface)" : "transparent",
              color: activeTab === "simulados" ? "var(--text)" : "var(--text-dim)",
              fontFamily: "inherit",
              fontWeight: 600,
              fontSize: "0.92rem",
              cursor: "pointer",
              transition: "color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease, transform 0.2s ease",
            }}
          >
            <span>⏱</span>
            Simulados
            <span
              style={{
                fontSize: "10px",
                fontWeight: 700,
                color: "var(--accent)",
                background: "rgba(201,162,39,0.12)",
                padding: "1px 6px",
                borderRadius: "10px",
                marginLeft: "4px",
              }}
            >
              PROVA
            </span>
          </button>
        </div>

        {/* Status de acesso para plano gratuito */}
        {isLoggedIn && !isPremium && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              padding: "0.85rem 1.25rem",
              borderRadius: "8px",
              marginBottom: "2rem",
              background: "var(--surface2)",
              border: "1px solid var(--border)",
            }}
          >
            <span style={{ color: "var(--accent)", display: "inline-flex" }}><IconBulb size={20} stroke={1.5} aria-hidden="true" /></span>
            <div>
              <span style={{ color: "var(--accent)", fontWeight: 600, fontSize: "0.88rem" }}>
                Você está no plano gratuito.{" "}
              </span>
              <span style={{ color: "var(--text-dim)", fontSize: "0.88rem" }}>
                {activeTab === "modulos"
                  ? "Acesse blocos gratuitos ou faça upgrade para liberar todas as questões comentadas de todos os módulos."
                  : "Os simulados cronometrados são exclusivos para alunos do plano Premium."}
              </span>
            </div>
            <button
              className="btn btn-secondary"
              onClick={() => (onOpenUpgrade ? onOpenUpgrade() : onNavigate("planos"))}
              style={{
                marginLeft: "auto",
                flexShrink: 0,
                fontSize: "0.82rem",
                padding: "6px 12px",
              }}
            >
              Ver planos
            </button>
          </div>
        )}

        {/* CONTEÚDO DA ABA SELECIONADA */}
        {activeTab === "modulos" ? (
          <div className="modules-grid">
            {MODULES.map((m) => (
              <ModuleExerciseCardItem
                key={m.slug}
                module={m}
                exercises={exercises}
                isPremium={isPremium}
              />
            ))}
          </div>
        ) : (
          <div className="modules-grid">
            {simulados.map((sim) => (
              <SimuladoCardItem
                key={sim._id}
                simulado={sim}
                isPremium={isPremium}
                onOpenUpgrade={onOpenUpgrade}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        )}
      </section>

      <style>{`
        .modules-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 24px 28px;
          width: 100%;
        }
        @media (max-width: 768px) {
          .modules-grid {
            grid-template-columns: 1fr;
            gap: 20px;
          }
        }
      `}</style>
    </div>
  );
}
