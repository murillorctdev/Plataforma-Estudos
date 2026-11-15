"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../AuthContext";
import type { Page, ExercicioComProgresso, Exercicio } from "@/types";
import type { ModuleMetadata } from "@/data/modules";
import { exerciseBelongsToModule } from "@/data/modules";
import { CONTEUDOS_SEED } from "@/data/conteudos";
import { EXERCICIOS_SEED } from "@/data/exercicios";
import ExerciseCard from "../ExerciseCard";

interface Props {
  module: ModuleMetadata;
  onNavigate: (p: Page) => void;
  onOpenAuth: (tab: "login" | "register") => void;
  onOpenUpgrade?: () => void;
}

export default function ExerciseModuleDetailPage({
  module,
  onNavigate,
  onOpenAuth,
  onOpenUpgrade,
}: Props) {
  const router = useRouter();
  const { user, isLoggedIn, isPremium, token } = useAuth();
  const [exercises, setExercises] = useState<ExercicioComProgresso[]>([]);
  const [loading, setLoading] = useState(true);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/exercicios");
        const data = await res.json();

        // Progresso REAL do aluno, vindo do banco (uma linha por questão
        // respondida). O localStorage abaixo continua como fallback, mas ele
        // só é gravado quando o bloco inteiro é concluído — por isso, sozinho,
        // ele mostrava "0/42" mesmo com questões já respondidas.
        let resumoServidor: Record<string, { respondidas: number; acertos: number }> = {};
        if (token) {
          try {
            const resumoRes = await fetch("/api/exercicios/respostas-resumo", {
              headers: { Authorization: `Bearer ${token}` },
            });
            const resumoData = await resumoRes.json();
            if (resumoData?.resumo) resumoServidor = resumoData.resumo;
          } catch (e) {
            console.error("[ExerciseModuleDetailPage] falha ao buscar resumo de respostas", e);
          }
        }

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

            const doServidor = resumoServidor[baseEx._id];

            try {
              const map = JSON.parse(localStorage.getItem("cursinho_exercise_progress") || "{}");
              const item = map[baseEx._id];

              if (doServidor) {
                // Banco é a fonte de verdade: conta cada questão respondida,
                // mesmo com o bloco ainda em andamento.
                respondidas = doServidor.respondidas;
                acertos = doServidor.acertos;
              } else if (item) {
                respondidas =
                  typeof item.questoesRespondidas === "number"
                    ? item.questoesRespondidas
                    : typeof item.acertos === "number"
                    ? item.acertos
                    : 0;

                acertos = typeof item.acertos === "number" ? item.acertos : respondidas;
              }

              if (respondidas > 0) {
                if (baseEx.totalQuestoes > 0 && respondidas >= baseEx.totalQuestoes) {
                  derivedStatus = "Concluído";
                  // Bloco terminado: o número exibido é a NOTA (% de acerto).
                  perc = Math.round((acertos / baseEx.totalQuestoes) * 100);
                } else {
                  derivedStatus = "Em andamento";
                  // Ainda respondendo: o número é o AVANÇO (quanto já foi
                  // respondido). Usar % de acerto aqui daria "2%" pra quem
                  // está em 4/42 — parece progresso travado, não nota.
                  perc = baseEx.totalQuestoes > 0 ? Math.round((respondidas / baseEx.totalQuestoes) * 100) : 0;
                }
              }

              if (item?.concluidoEm) {
                concluidoEm =
                  typeof item.concluidoEm === "number"
                    ? item.concluidoEm
                    : new Date(item.concluidoEm).getTime();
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
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [isLoggedIn, token]);

  // Efeito para destacar card recém-concluído
  useEffect(() => {
    if (loading) return;
    try {
      const justCompletedId = sessionStorage.getItem("cursinho_just_completed_exercise");
      if (justCompletedId) {
        sessionStorage.removeItem("cursinho_just_completed_exercise");
        setHighlightedId(justCompletedId);

        const scrollTimer = setTimeout(() => {
          const el =
            document.getElementById(`card-completed-${justCompletedId}`) ||
            document.getElementById("secao-concluidos");
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }, 300);

        const highlightTimer = setTimeout(() => {
          setHighlightedId(null);
        }, 2500);

        return () => {
          clearTimeout(scrollTimer);
          clearTimeout(highlightTimer);
        };
      }
    } catch (e) {}
  }, [loading, exercises]);

  // Filtra exercícios deste módulo específico
  const moduleExercises = exercises.filter((ex) => exerciseBelongsToModule(ex, module));

  const canAccess = (ex: Exercicio) => {
    if (!ex.premium) return true;
    return isPremium;
  };

  const handleStartExercise = (exerciseId: string) => {
    router.push(`/exercicios/${module.slug}/${exerciseId}`);
  };

  if (loading) {
    return (
      <div
        className="page"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "80vh",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            border: "2px solid var(--border)",
            borderTopColor: "var(--accent)",
            animation: "spin 0.8s linear infinite",
          }}
        />
        <div
          style={{
            color: "var(--text-dim)",
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: "0.9rem",
          }}
        >
          Carregando exercícios do módulo...
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  const pendingExercises = moduleExercises.filter((ex) => ex.status !== "Concluído");
  const completedExercises = moduleExercises.filter((ex) => ex.status === "Concluído");
  completedExercises.sort((a, b) => (b.concluidoEm || 0) - (a.concluidoEm || 0));

  const totalBlocos = moduleExercises.length;
  const totalQuestoes = moduleExercises.reduce((acc, ex) => acc + (ex.totalQuestoes || 0), 0);
  const questoesConcluidas = moduleExercises.reduce((acc, ex) => acc + (ex.questoesRespondidas || 0), 0);
  const pct = totalQuestoes > 0 ? Math.round((questoesConcluidas / totalQuestoes) * 100) : 0;

  return (
    <div className="page">
      <section>
        {/* Breadcrumb */}
        <div style={{ marginBottom: "1.5rem" }}>
          <Link
            href="/exercicios"
            style={{
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.85rem",
              fontWeight: 500,
              color: "var(--text-dim)",
              transition: "color 0.15s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-dim)")}
          >
            <span>←</span>
            <span>Voltar para exercícios</span>
          </Link>
        </div>

        {/* Cabeçalho do Módulo */}
        <div style={{ marginBottom: "2.5rem" }}>
          <div className="section-tag">
            Módulo · {totalBlocos} {totalBlocos === 1 ? "bloco de questão" : "blocos de questão"}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              margin: "0.3rem 0 0.6rem 0",
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "10px",
                border: "1.5px solid var(--accent)",
                background: "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 600,
                fontSize: "20px",
                color: "var(--accent)",
                flexShrink: 0,
              }}
            >
              {module.glyph}
            </div>

            <h1
              className="section-title"
              style={{ fontSize: "2.2rem", letterSpacing: "-0.5px", margin: 0 }}
            >
              {module.nome}
            </h1>
          </div>

          <p className="section-sub" style={{ margin: 0, maxWidth: 680 }}>
            {module.descricao}
          </p>

          {/* Barra e resumo de progresso geral do módulo */}
          {totalQuestoes > 0 && (
            <div
              style={{
                marginTop: "1.25rem",
                maxWidth: 420,
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                padding: "12px 16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "8px",
                  fontSize: "12px",
                }}
              >
                <span style={{ color: "var(--text-dim)", fontWeight: 500 }}>
                  Progresso do Módulo ({questoesConcluidas}/{totalQuestoes} questões)
                </span>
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
                  height: "5px",
                  background: "var(--border)",
                  borderRadius: "3px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${pct}%`,
                    background: "var(--accent)",
                    borderRadius: "3px",
                    transition: "width 0.4s ease",
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Blocos de Exercício (Pendentes / Em Andamento / Não Iniciados) */}
        {pendingExercises.length > 0 && (
          <div
            className="exercises-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
              gap: "1.25rem",
              marginBottom: "3rem",
            }}
          >
            {pendingExercises.map((ex) => (
              <ExerciseCard
                key={ex._id}
                ex={ex}
                hasAccess={canAccess(ex)}
                isLoggedIn={isLoggedIn}
                onOpenAuth={onOpenAuth}
                onNavigate={onNavigate}
                onOpenUpgrade={onOpenUpgrade}
                onStart={handleStartExercise}
              />
            ))}
          </div>
        )}

        {/* Mensagem caso o módulo ainda não possua blocos cadastrados */}
        {totalBlocos === 0 && (
          <div
            style={{
              padding: "3rem 1.5rem",
              textAlign: "center",
              background: "var(--surface)",
              border: "1px dashed var(--border)",
              borderRadius: "10px",
              color: "var(--text-dim)",
            }}
          >
            <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>📝</div>
            <h3 style={{ fontSize: "1.1rem", color: "var(--text)", marginBottom: "0.3rem" }}>
              Nenhum exercício disponível neste módulo no momento
            </h3>
            <p style={{ fontSize: "0.85rem", maxWidth: 450, margin: "0 auto" }}>
              Novos blocos de questões para este módulo serão disponibilizados em breve.
            </p>
          </div>
        )}

        {/* Seção Concluídos (Ao final do módulo) */}
        {completedExercises.length > 0 && (
          <div id="secao-concluidos" style={{ marginTop: "1rem", marginBottom: "3rem" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                marginBottom: "1.5rem",
              }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: "50%",
                  background: "rgba(34, 197, 138, 0.12)",
                  border: "1px solid rgba(34, 197, 138, 0.3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.1rem",
                  color: "#16a34a",
                }}
              >
                ✓
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <h3
                    style={{
                      fontFamily: "'Space Grotesk', sans-serif",
                      fontSize: "1.2rem",
                      fontWeight: 700,
                    }}
                  >
                    Concluídos
                  </h3>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: "700",
                      background: "rgba(34, 197, 138, 0.1)",
                      color: "#16a34a",
                      padding: "2px 8px",
                      borderRadius: "999px",
                      border: "1px solid rgba(34, 197, 138, 0.2)",
                    }}
                  >
                    {completedExercises.length}{" "}
                    {completedExercises.length === 1 ? "exercício" : "exercícios"}
                  </span>
                </div>
                <p style={{ fontSize: "0.8rem", color: "var(--text-dim)", margin: "2px 0 0 0" }}>
                  Exercícios finalizados com 100% de aproveitamento.
                </p>
              </div>
            </div>

            <div
              className="exercises-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                gap: "1.25rem",
              }}
            >
              {completedExercises.map((ex) => {
                const isHighlighted = highlightedId === ex._id;
                return (
                  <div
                    id={`card-completed-${ex._id}`}
                    key={ex._id}
                    className={isHighlighted ? "completed-highlight" : ""}
                    style={{ borderRadius: "12px", transition: "all 0.3s ease" }}
                  >
                    <ExerciseCard
                      ex={ex}
                      hasAccess={canAccess(ex)}
                      isLoggedIn={isLoggedIn}
                      onOpenAuth={onOpenAuth}
                      onNavigate={onNavigate}
                      onOpenUpgrade={onOpenUpgrade}
                      onStart={handleStartExercise}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
