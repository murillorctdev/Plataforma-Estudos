"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useConfirmacao } from "../ConfirmDialog";
import { useRouter } from "next/navigation";
import type { SimuladoPublico, SimuladoPublicoQuestao, SimuladoTentativaItem } from "@/types";
import { useAuth } from "../AuthContext";
import { useTheme } from "../ThemeContext";
import { IconSun, IconMoon, IconClock, IconAlertCircle, IconCheck, IconX, IconRotate, IconBulb } from "@tabler/icons-react";
import MathText from "../MathText";
import { useModoProva } from "../shell/contexto";
import { Skeleton } from "@/components/Loading";

const SIMULADO_CSS = `
@keyframes simFadeIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes simSlide{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:translateX(0)}}
@keyframes simPop{0%{transform:scale(.85);opacity:0}60%{transform:scale(1.04)}100%{transform:scale(1);opacity:1}}
@keyframes simSpin{to{transform:rotate(360deg)}}
@keyframes simPulse{0%,100%{opacity:1}50%{opacity:0.4}}

.sim-step{width:32px;height:32px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:.78rem;font-weight:700;cursor:pointer;transition: color .2s, background-color .2s, border-color .2s, box-shadow .2s, opacity .2s, transform .2s;border:1px solid var(--border);background:var(--surface);color:var(--text-dim);font-family:var(--font-mono)}
.sim-step.active{border-color:var(--accent);background:color-mix(in srgb, var(--pen) 18%, transparent);color:var(--accent);transform:scale(1.08)}
.sim-step.answered{border-color:var(--accent);background:var(--accent);color:var(--accent-text)}
.sim-step:hover{border-color:var(--accent)}

.sim-step-result{width:32px;height:32px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:.78rem;font-weight:700;font-family:var(--font-mono);cursor:pointer;transition: color .2s, background-color .2s, border-color .2s, box-shadow .2s, opacity .2s, transform .2s}
.sim-step-result.correct{background:var(--green, #3fcf8e);border:1px solid var(--green, #3fcf8e);color:#fff}
.sim-step-result.wrong{background:var(--red, #f74f6e);border:1px solid var(--red, #f74f6e);color:#fff}

.sim-alt-btn{display:flex;align-items:flex-start;gap:1rem;padding:1.1rem 1.3rem;border-radius:8px;border:1px solid var(--border);background:var(--surface);cursor:pointer;text-align:left;transition: color .2s, background-color .2s, border-color .2s, box-shadow .2s, opacity .2s, transform .2s;color:var(--text);font-family:inherit;font-size:.95rem;width:100%}
.sim-alt-btn:not([disabled]):hover{border-color:var(--accent);background:var(--surface2)}
.sim-alt-btn.selected{border-color:var(--accent);background:var(--surface2)}
.sim-alt-btn.correct-ans{border-color:var(--green, #3fcf8e)!important;background:color-mix(in srgb, var(--mint) 12%, transparent)!important}
.sim-alt-btn.wrong-ans{border-color:var(--red, #f74f6e)!important;background:color-mix(in srgb, var(--coral) 12%, transparent)!important}

.sim-alt-text{flex:1;min-width:0;color:var(--text);line-height:1.6;padding-top:4px}
.sim-alt-circle{flex-shrink:0;min-width:32px;height:32px;border-radius:6px;display:flex;align-items:center;justify-content:center;background:var(--surface2);border:1px solid var(--border);color:var(--text-dim);font-weight:700;font-size:.82rem;font-family:var(--font-mono);transition: color .2s, background-color .2s, border-color .2s, box-shadow .2s, opacity .2s, transform .2s}
.sim-alt-circle.selected{background:var(--accent);border-color:var(--accent);color:var(--accent-text)}
.sim-alt-circle.correct-c{background:var(--green, #3fcf8e);border-color:var(--green, #3fcf8e);color:#fff}
.sim-alt-circle.wrong-c{background:var(--red, #f74f6e);border-color:var(--red, #f74f6e);color:#fff}

.sim-hdr-btn{background:var(--surface2);border:1px solid var(--border);border-radius:6px;padding:8px 16px;cursor:pointer;font-family:inherit;font-size:.82rem;font-weight:600;display:flex;align-items:center;gap:6px;transition: color .2s, background-color .2s, border-color .2s, box-shadow .2s, opacity .2s, transform .2s;color:var(--text-dim)}
.sim-hdr-btn:hover{border-color:var(--accent);color:var(--accent);background:var(--surface)}
.sim-hdr-btn.danger{border-color:var(--border);color:var(--red, #f74f6e)}
.sim-hdr-btn.danger:hover{background:color-mix(in srgb, var(--coral) 8%, transparent);border-color:var(--red, #f74f6e)}
`;

interface Props {
  simuladoId: string;
  onBack: () => void;
}

export default function SimuladoResolutionPage({ simuladoId, onBack }: Props) {
  const { confirmar, dialogo } = useConfirmacao();
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const { token, isPremium } = useAuth();

  const [simulado, setSimulado] = useState<SimuladoPublico | null>(null);
  const [loading, setLoading] = useState(true);
  const [phase, setPhase] = useState<"quiz" | "result">("quiz");

  const [currentIdx, setCurrentIdx] = useState(0);
  // Modo prova: enquanto a prova corre, a casca some (sem menu, topo nem gamificação).
  useModoProva(!loading && phase === "quiz" && simulado !== null);
  const [respostas, setRespostas] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [timeExpiredNotice, setTimeExpiredNotice] = useState(false);

  // ── Controle de Cronômetro por Timestamp Real ─────────────
  const [targetEndTime, setTargetEndTime] = useState<number | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [startTime, setStartTime] = useState<number>(Date.now());
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Resultado / Revisão ──────────────────────────────────
  const [resultadoFinal, setResultadoFinal] = useState<{
    acertos: number;
    totalQuestoes: number;
    percentual: number;
    tempoGastoSegundos: number;
    concluidoEm: string;
    respostas: SimuladoTentativaItem[];
  } | null>(null);

  const [revisaoIdx, setRevisaoIdx] = useState(0);

  const draftKey = `cursinho_simulado_draft_${simuladoId}`;

  const fmtTime = (s: number) => {
    const mins = Math.floor(Math.max(0, s) / 60);
    const secs = Math.max(0, s) % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  // 1. Carrega dados do simulado da API higienizada
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/simulados/${simuladoId}`);
        if (!res.ok) throw new Error("Erro ao carregar simulado");
        const data: SimuladoPublico = await res.json();
        setSimulado(data);

        // Verifica se já existia rascunho em andamento
        let savedTarget: number | null = null;
        let savedRespostas: Record<number, string> = {};
        let savedIdx = 0;
        let savedStartTime = Date.now();

        try {
          const draft = JSON.parse(localStorage.getItem(draftKey) || "{}");
          if (draft && draft.targetEndTime) {
            savedTarget = draft.targetEndTime;
            savedRespostas = draft.respostas || {};
            savedIdx = draft.currentIdx || 0;
            savedStartTime = draft.startTime || Date.now() - 1000;
          }
        } catch (e) {}

        const now = Date.now();

        // ── Tratamento de Aba Fechada com Tempo Já Expirado ──
        if (savedTarget && now >= savedTarget) {
          // O tempo expirou enquanto a aba estava fechada
          setTimeExpiredNotice(true);
          setRespostas(savedRespostas);
          // Dispara auto-finalização imediata
          await autoSubmitExpired(simuladoId, savedRespostas, data.tempoLimiteMinutos * 60);
          return;
        }

        // Se não havia rascunho ativo, cria novo targetEndTime
        if (!savedTarget) {
          const durationSecs = (data.tempoLimiteMinutos || 50) * 60;
          savedTarget = now + durationSecs * 1000;
          savedStartTime = now;
          localStorage.setItem(
            draftKey,
            JSON.stringify({
              targetEndTime: savedTarget,
              startTime: savedStartTime,
              respostas: {},
              currentIdx: 0,
            })
          );
        }

        setTargetEndTime(savedTarget);
        setStartTime(savedStartTime);
        setRespostas(savedRespostas);
        setCurrentIdx(savedIdx);
        setSecondsRemaining(Math.max(0, Math.floor((savedTarget - now) / 1000)));
      } catch (err) {
        console.error("Erro ao carregar simulado:", err);
      } finally {
        setLoading(false);
      }
    };

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simuladoId]);

  // Função de auto-submissão para tempo expirado no mount
  const autoSubmitExpired = async (
    sId: string,
    answers: Record<number, string>,
    totalDurationSecs: number
  ) => {
    setIsSubmitting(true);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`/api/simulados/${sId}/finalizar`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          respostas: answers,
          tempoGastoSegundos: totalDurationSecs,
        }),
      });

      const data = await res.json();
      setResultadoFinal(data);

      // Salva no progresso geral
      const progressMap = JSON.parse(localStorage.getItem("cursinho_simulados_progress") || "{}");
      progressMap[sId] = {
        status: "Concluído",
        acertos: data.acertos,
        totalQuestoes: data.totalQuestoes,
        percentual: data.percentual,
        tempoGastoSegundos: totalDurationSecs,
        concluidoEm: Date.now(),
        respostas: data.respostas,
      };
      localStorage.setItem("cursinho_simulados_progress", JSON.stringify(progressMap));
      localStorage.removeItem(draftKey);

      setPhase("result");
    } catch (e) {
      console.error("Erro no auto-submit:", e);
    } finally {
      setIsSubmitting(false);
      setLoading(false);
    }
  };

  // 2. Cronômetro contínuo baseado no targetEndTime
  useEffect(() => {
    if (phase !== "quiz" || !targetEndTime) return;

    timerIntervalRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.floor((targetEndTime - Date.now()) / 1000));
      setSecondsRemaining(remaining);

      if (remaining <= 0) {
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        // Tempo acabou durante a prova aberta -> auto submeter
        setTimeExpiredNotice(true);
        handleFinalizar(true);
      }
    }, 1000);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, targetEndTime, respostas]);

  // Atualiza rascunho no localStorage
  const saveDraft = (newRespostas: Record<number, string>, newIdx: number) => {
    if (!targetEndTime) return;
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          targetEndTime,
          startTime,
          respostas: newRespostas,
          currentIdx: newIdx,
        })
      );
    } catch (e) {}
  };

  const handleSelectAlternative = (letter: string) => {
    const updated = { ...respostas, [currentIdx]: letter };
    setRespostas(updated);
    saveDraft(updated, currentIdx);
  };

  const goToQuestion = (idx: number) => {
    setCurrentIdx(idx);
    saveDraft(respostas, idx);
  };

  const handleFinalizar = async (isAutoExpire = false) => {
    if (isSubmitting || !simulado) return;
    setIsSubmitting(true);
    setShowConfirmModal(false);

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    const tempoGasto = Math.min(
      (simulado.tempoLimiteMinutos || 50) * 60,
      Math.max(1, Math.floor((Date.now() - startTime) / 1000))
    );

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`/api/simulados/${simulado._id}/finalizar`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          respostas,
          tempoGastoSegundos: tempoGasto,
        }),
      });

      const data = await res.json();
      setResultadoFinal(data);

      // Salva no progresso geral
      const progressMap = JSON.parse(localStorage.getItem("cursinho_simulados_progress") || "{}");
      progressMap[simulado._id] = {
        status: "Concluído",
        acertos: data.acertos,
        totalQuestoes: data.totalQuestoes,
        percentual: data.percentual,
        tempoGastoSegundos: tempoGasto,
        concluidoEm: Date.now(),
        respostas: data.respostas,
      };
      localStorage.setItem("cursinho_simulados_progress", JSON.stringify(progressMap));
      localStorage.removeItem(draftKey);

      setPhase("result");
    } catch (err) {
      console.error("Erro ao submeter simulado:", err);
      alert("Houve um problema ao finalizar o simulado. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRefazer = () => {
    if (!simulado) return;
    localStorage.removeItem(draftKey);

    const now = Date.now();
    const durationSecs = (simulado.tempoLimiteMinutos || 50) * 60;
    const newTarget = now + durationSecs * 1000;

    setTargetEndTime(newTarget);
    setStartTime(now);
    setSecondsRemaining(durationSecs);
    setRespostas({});
    setCurrentIdx(0);
    setResultadoFinal(null);
    setTimeExpiredNotice(false);

    localStorage.setItem(
      draftKey,
      JSON.stringify({
        targetEndTime: newTarget,
        startTime: now,
        respostas: {},
        currentIdx: 0,
      })
    );

    setPhase("quiz");
  };

  const questoes = simulado?.questoes || [];
  const qAtiva: SimuladoPublicoQuestao | undefined = questoes[currentIdx];
  const totalRespondidas = Object.keys(respostas).length;
  const isLastQuestion = currentIdx === questoes.length - 1;
  const isTimeCritical = secondsRemaining > 0 && secondsRemaining < 300; // < 5 min

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: "var(--bg)",
        overflowY: "auto",
        color: "var(--text)",
        fontFamily: "var(--font-body)",
      }}
    >
      <style>{SIMULADO_CSS}</style>

      {/* TOP BAR */}
      <div
        style={{
          background: "var(--surface)",
          borderBottom: "1px solid var(--border2)",
          padding: "0 1.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 56,
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <button
          className="sim-hdr-btn"
          onClick={async () => {
            if (phase === "quiz") {
              if (await confirmar({ titulo: "Sair do simulado?", mensagem: "O tempo continua correndo enquanto você estiver fora.", confirmarTexto: "Sair", cancelarTexto: "Continuar no simulado" })) {
                onBack();
              }
            } else {
              onBack();
            }
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Voltar a Simulados
        </button>

        {/* Título & Status */}
        <div style={{ textAlign: "center" }}>
          <span style={{ fontWeight: 600, fontSize: ".95rem", fontFamily: "var(--font-display)" }}>
            {simulado?.titulo || "Simulado"}
          </span>
          {phase === "quiz" && (
            <div style={{ fontSize: ".72rem", color: "var(--text-dim)", fontWeight: 500 }}>
              Respondidas: {totalRespondidas}/{questoes.length}
            </div>
          )}
        </div>

        {/* Cronômetro e Botões de Ação */}
        <div style={{ display: "flex", alignItems: "center", gap: ".75rem" }}>
          {phase === "quiz" && (
            <div
              style={{
                background: isTimeCritical ? "color-mix(in srgb, var(--coral) 15%, transparent)" : "color-mix(in srgb, var(--pen) 10%, transparent)",
                border: `1px solid ${isTimeCritical ? "var(--red, #f74f6e)" : "var(--accent)"}`,
                borderRadius: "8px",
                padding: "6px 12px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: ".85rem",
                fontWeight: 700,
                color: isTimeCritical ? "var(--red, #f74f6e)" : "var(--accent)",
                fontFamily: "var(--font-mono)",
                animation: isTimeCritical ? "simPulse 1.5s infinite" : "none",
              }}
            >
              <IconClock size={16} stroke={2.5} />
              {fmtTime(secondsRemaining)}
            </div>
          )}

          <button
            className="theme-toggle"
            onClick={toggleTheme}
            title={isDark ? "Mudar para claro" : "Mudar para escuro"}
            style={{ flexShrink: 0 }}
          >
            {isDark ? <IconSun size={18} /> : <IconMoon size={18} />}
          </button>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div style={{ maxWidth: 760, margin: "0 auto", padding: "2rem 1rem" }}>
          <Skeleton variant="question" label="Carregando simulado" />
        </div>
      )}

      {/* TELA DE PROVA / QUIZ */}
      {!loading && phase === "quiz" && simulado && qAtiva && (
        <div style={{ maxWidth: 840, margin: "0 auto", padding: "1.5rem 1.5rem 4rem", animation: "simFadeIn .35s ease" }}>
          {/* Alerta de menos de 5 minutos */}
          {isTimeCritical && (
            <div
              style={{
                background: "color-mix(in srgb, var(--coral) 10%, transparent)",
                border: "1px solid var(--red, #f74f6e)",
                borderRadius: "8px",
                padding: "10px 16px",
                marginBottom: "1rem",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: "var(--red, #f74f6e)",
                fontSize: "0.85rem",
                fontWeight: 600,
              }}
            >
              <IconAlertCircle size={18} />
              Faltam menos de 5 minutos para o fim do simulado. O envio será automático.
            </div>
          )}

          {/* Navegador Superior de Questões */}
          <div
            style={{
              background: "var(--surface)",
              borderRadius: "12px",
              border: "1px solid var(--border)",
              padding: "1rem 1.25rem",
              marginBottom: "1.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: ".75rem",
              }}
            >
              <span style={{ fontSize: ".78rem", fontWeight: 700, color: "var(--text-dim)" }}>
                Questão {currentIdx + 1} de {questoes.length}
              </span>
              <span style={{ fontSize: ".75rem", color: "var(--text-dim)", fontFamily: "var(--font-mono)" }}>
                {totalRespondidas} respondida(s)
              </span>
            </div>

            {/* Grid de passos das questões */}
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {questoes.map((_, i) => {
                const isAnswered = respostas[i] !== undefined && respostas[i] !== "";
                const isActive = i === currentIdx;
                let cls = "sim-step";
                if (isActive) cls += " active";
                else if (isAnswered) cls += " answered";

                return (
                  <button key={i} className={cls} onClick={() => goToQuestion(i)} title={`Ir para questão ${i + 1}`}>
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card da Questão */}
          <div
            key={currentIdx}
            style={{
              background: "var(--surface)",
              borderRadius: "14px",
              border: "1px solid var(--border)",
              padding: "2rem 2.2rem",
              animation: "simSlide .3s ease",
            }}
          >
            {/* Header com dificuldade */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
              <span
                style={{
                  fontSize: ".75rem",
                  fontWeight: 700,
                  color: "var(--accent)",
                  background: "color-mix(in srgb, var(--pen) 10%, transparent)",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  border: "1px solid color-mix(in srgb, var(--pen) 25%, transparent)",
                }}
              >
                Questão {currentIdx + 1} · {qAtiva.dificuldade || "Médio"}
              </span>

              {respostas[currentIdx] ? (
                <span style={{ fontSize: ".75rem", color: "var(--green, #3fcf8e)", fontWeight: 600 }}>
                  ✓ Marcada: Opção {respostas[currentIdx]}
                </span>
              ) : (
                <span style={{ fontSize: ".75rem", color: "var(--text-dim)" }}>Pendente de resposta</span>
              )}
            </div>

            {/* Enunciado */}
            <div style={{ fontSize: "1.08rem", lineHeight: 1.7, fontWeight: 500, marginBottom: "2rem", color: "var(--text)" }}>
              <MathText>{qAtiva.enunciado}</MathText>
              {(qAtiva.imagem || qAtiva.imagemEnunciado) && (
                <div style={{ marginTop: "1.5rem", textAlign: "center" }}>
                  <img
                    src={qAtiva.imagem || qAtiva.imagemEnunciado}
                    alt="Figura da questão"
                    style={{
                      maxWidth: "100%",
                      maxHeight: "340px",
                      height: "auto",
                      borderRadius: "8px",
                      border: "1px solid var(--border)",
                    }}
                  />
                </div>
              )}
            </div>

            {/* Alternativas */}
            <div style={{ display: "flex", flexDirection: "column", gap: ".65rem" }}>
              {(["A", "B", "C", "D", "E"] as const).map((letter) => {
                if (!qAtiva.alternativas[letter]) return null;
                const isSelected = respostas[currentIdx] === letter;

                return (
                  <button
                    key={letter}
                    className={`sim-alt-btn ${isSelected ? "selected" : ""}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectAlternative(letter)}
                  >
                    <div className={`sim-alt-circle ${isSelected ? "selected" : ""}`}>{letter}</div>
                    <div className="sim-alt-text">
                      {qAtiva.alternativas[letter] !== letter && <MathText>{qAtiva.alternativas[letter] || ""}</MathText>}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Botões de Ação Inferiores */}
            <div
              style={{
                marginTop: "2.5rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem",
              }}
            >
              <button
                onClick={() => goToQuestion(currentIdx - 1)}
                disabled={currentIdx === 0}
                className="sim-hdr-btn"
                style={{ opacity: currentIdx === 0 ? 0.3 : 1, cursor: currentIdx === 0 ? "default" : "pointer" }}
              >
                ← Anterior
              </button>

              <div style={{ display: "flex", gap: ".75rem" }}>
                {!isLastQuestion ? (
                  <button
                    onClick={() => goToQuestion(currentIdx + 1)}
                    style={{
                      background: "var(--accent)",
                      color: "var(--accent-text)",
                      border: "none",
                      borderRadius: "6px",
                      padding: "10px 22px",
                      fontWeight: 600,
                      fontSize: ".9rem",
                      cursor: "pointer",
                    }}
                  >
                    Próxima Questão →
                  </button>
                ) : (
                  <button
                    onClick={() => setShowConfirmModal(true)}
                    style={{
                      background: "var(--green, #3fcf8e)",
                      color: "#fff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "10px 24px",
                      fontWeight: 700,
                      fontSize: ".9rem",
                      cursor: "pointer",
                    }}
                  >
                    Finalizar Simulado ✓
                  </button>
                )}

                {!isLastQuestion && (
                  <button
                    onClick={() => setShowConfirmModal(true)}
                    style={{
                      background: "transparent",
                      border: "1px solid var(--border)",
                      color: "var(--text-dim)",
                      borderRadius: "6px",
                      padding: "10px 16px",
                      fontSize: ".85rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Entregar Prova
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE ENTREGA */}
      {showConfirmModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1.5rem",
            zIndex: 10001,
            animation: "simFadeIn .2s ease",
          }}
        >
          <div
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "14px",
              padding: "2rem",
              maxWidth: "460px",
              width: "100%",
              textAlign: "center",
            }}
          >
            <h3 style={{ margin: "0 0 8px 0", fontSize: "1.3rem", fontWeight: 700 }}>
              Deseja entregar o simulado?
            </h3>
            <p style={{ color: "var(--text-dim)", fontSize: ".9rem", marginBottom: "1.5rem" }}>
              Você respondeu <strong style={{ color: "var(--text)" }}>{totalRespondidas}</strong> de{" "}
              <strong style={{ color: "var(--text)" }}>{questoes.length}</strong> questões.
              {totalRespondidas < questoes.length && (
                <span style={{ display: "block", color: "var(--accent)", marginTop: "6px" }}>
                  Ainda restam {questoes.length - totalRespondidas} questões em branco!
                </span>
              )}
            </p>

            <div style={{ display: "flex", gap: ".75rem" }}>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="sim-hdr-btn"
                style={{ flex: 1, justifyContent: "center", padding: "12px" }}
              >
                Continuar respondendo
              </button>
              <button
                disabled={isSubmitting}
                onClick={() => handleFinalizar(false)}
                style={{
                  flex: 1,
                  background: "var(--accent)",
                  color: "var(--accent-text)",
                  border: "none",
                  borderRadius: "6px",
                  padding: "12px",
                  fontWeight: 700,
                  cursor: isSubmitting ? "default" : "pointer",
                }}
              >
                {isSubmitting ? "Enviando..." : "Sim, finalizar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TELA DE RESULTADO / REVISÃO COMPLETA */}
      {!loading && phase === "result" && resultadoFinal && (
        <div style={{ maxWidth: 840, margin: "0 auto", padding: "2.5rem 1.5rem 5rem", animation: "simPop .4s ease" }}>
          {/* Card Resumo do Desempenho */}
          <div
            style={{
              background: "var(--surface)",
              borderRadius: "14px",
              border: "1px solid var(--border)",
              padding: "2.5rem 2rem",
              textAlign: "center",
              marginBottom: "2rem",
            }}
          >
            {timeExpiredNotice && (
              <div
                style={{
                  background: "color-mix(in srgb, var(--coral) 10%, transparent)",
                  border: "1px solid var(--red, #f74f6e)",
                  borderRadius: "8px",
                  padding: "8px 14px",
                  marginBottom: "1.5rem",
                  color: "var(--red, #f74f6e)",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  display: "inline-block",
                }}
              >
                Tempo esgotado. O simulado foi finalizado com as respostas marcadas.
              </div>
            )}


            <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.8rem", fontWeight: 600, margin: "0 0 6px 0" }}>
              {resultadoFinal.percentual >= 70
                ? "Excelente desempenho"
                : resultadoFinal.percentual >= 40
                ? "Bom treino, siga evoluindo"
                : "Foque nos pontos de melhoria"}
            </h2>

            <p style={{ color: "var(--text-dim)", margin: "0 0 2rem 0", fontSize: ".92rem" }}>
              Simulado: <strong style={{ color: "var(--text)" }}>{simulado?.titulo}</strong>
            </p>

            {/* Métricas Principais */}
            <div style={{ display: "flex", justifyContent: "center", gap: "3rem", marginBottom: "2rem", flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: "2.2rem", fontWeight: 600, color: "var(--accent)", fontFamily: "var(--font-mono)" }}>
                  {resultadoFinal.acertos}/{resultadoFinal.totalQuestoes}
                </div>
                <div style={{ fontSize: ".72rem", color: "var(--text-dim)", fontWeight: 700, }}>
                  Acertos
                </div>
              </div>

              <div style={{ width: 1, background: "var(--border)" }} />

              <div>
                <div
                  style={{
                    fontSize: "2.2rem",
                    fontWeight: 600,
                    color: resultadoFinal.percentual >= 70 ? "var(--green, #3fcf8e)" : "var(--accent)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {resultadoFinal.percentual}%
                </div>
                <div style={{ fontSize: ".72rem", color: "var(--text-dim)", fontWeight: 700, }}>
                  Aproveitamento
                </div>
              </div>

              <div style={{ width: 1, background: "var(--border)" }} />

              <div>
                <div style={{ fontSize: "2.2rem", fontWeight: 600, color: "var(--text)", fontFamily: "var(--font-mono)" }}>
                  {fmtTime(resultadoFinal.tempoGastoSegundos)}
                </div>
                <div style={{ fontSize: ".72rem", color: "var(--text-dim)", fontWeight: 700, }}>
                  Tempo Gasto
                </div>
              </div>
            </div>

            {/* Ações pós-resultado */}
            <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
              <button
                onClick={handleRefazer}
                className="sim-hdr-btn"
                style={{ borderRadius: "8px", padding: "10px 20px" }}
              >
                <IconRotate size={16} />
                Refazer Simulado
              </button>

              <button
                onClick={onBack}
                style={{
                  background: "var(--accent)",
                  color: "var(--accent-text)",
                  border: "none",
                  borderRadius: "8px",
                  padding: "10px 24px",
                  fontWeight: 600,
                  fontSize: ".9rem",
                  cursor: "pointer",
                }}
              >
                Voltar à Lista de Simulados
              </button>
            </div>
          </div>

          {/* Seção de Revisão Questão a Questão */}
          <div style={{ marginBottom: "1.5rem" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "1rem" }}>
              Revisão com Gabarito Comentado
            </h3>

            {/* Seletor de Questões para Revisão */}
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "1.5rem" }}>
              {resultadoFinal.respostas.map((r, i) => (
                <button
                  key={i}
                  className={`sim-step-result ${r.correta ? "correct" : "wrong"}`}
                  onClick={() => setRevisaoIdx(i)}
                  style={{
                    outline: revisaoIdx === i ? "2px solid var(--accent)" : "none",
                    transform: revisaoIdx === i ? "scale(1.1)" : "none",
                  }}
                  title={`Questão ${i + 1}: ${r.correta ? "Correta" : "Incorreta"}`}
                >
                  {r.correta ? "✓" : "✗"}
                </button>
              ))}
            </div>

            {/* Detalhe da Questão em Revisão */}
            {(() => {
              const r = resultadoFinal.respostas[revisaoIdx];
              const qOriginal = questoes[revisaoIdx];
              if (!r || !qOriginal) return null;

              return (
                <div
                  key={revisaoIdx}
                  style={{
                    background: "var(--surface)",
                    borderRadius: "14px",
                    border: "1px solid var(--border)",
                    padding: "2rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                    <span style={{ fontWeight: 700, fontSize: ".85rem", color: "var(--accent)" }}>
                      Questão {revisaoIdx + 1} de {resultadoFinal.respostas.length}
                    </span>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: "6px",
                        fontSize: ".75rem",
                        fontWeight: 700,
                        background: r.correta ? "color-mix(in srgb, var(--mint) 15%, transparent)" : "color-mix(in srgb, var(--coral) 15%, transparent)",
                        color: r.correta ? "var(--green, #3fcf8e)" : "var(--red, #f74f6e)",
                      }}
                    >
                      {r.correta ? "✓ Resposta Correta" : "✗ Resposta Incorreta"}
                    </span>
                  </div>

                  {/* Enunciado */}
                  <div style={{ fontSize: "1.05rem", lineHeight: 1.7, marginBottom: "1.5rem" }}>
                    <MathText>{qOriginal.enunciado}</MathText>
                    {(qOriginal.imagem || qOriginal.imagemEnunciado) && (
                      <div style={{ marginTop: "1rem", textAlign: "center" }}>
                        <img
                          src={qOriginal.imagem || qOriginal.imagemEnunciado}
                          alt="Figura da questão"
                          style={{ maxWidth: "100%", maxHeight: "300px", borderRadius: "8px", border: "1px solid var(--border)" }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Alternativas com indicação da certa e marcada */}
                  <div style={{ display: "flex", flexDirection: "column", gap: ".6rem", marginBottom: "1.5rem" }}>
                    {(["A", "B", "C", "D", "E"] as const).map((letter) => {
                      if (!qOriginal.alternativas[letter]) return null;
                      const isCorreta = r.respostaCorreta === letter;
                      const isMarcada = r.alternativaMarcada === letter;

                      let cls = "sim-alt-btn";
                      if (isCorreta) cls += " correct-ans";
                      else if (isMarcada && !isCorreta) cls += " wrong-ans";

                      const circCls = `sim-alt-circle ${isCorreta ? "correct-c" : isMarcada ? "wrong-c" : ""}`;

                      return (
                        <div key={letter} className={cls}>
                          <div className={circCls}>{letter}</div>
                          <div className="sim-alt-text">
                            {qOriginal.alternativas[letter] !== letter && <MathText>{qOriginal.alternativas[letter] || ""}</MathText>}
                          </div>
                          {isCorreta && (
                            <span style={{ color: "var(--green, #3fcf8e)", fontWeight: 700, fontSize: ".8rem" }}>
                              (Gabarito Oficial)
                            </span>
                          )}
                          {isMarcada && !isCorreta && (
                            <span style={{ color: "var(--red, #f74f6e)", fontWeight: 700, fontSize: ".8rem" }}>
                              (Sua escolha)
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Explicação / Gabarito Comentado */}
                  <div
                    style={{
                      background: "color-mix(in srgb, var(--pen) 6%, transparent)",
                      border: "1px solid color-mix(in srgb, var(--pen) 20%, transparent)",
                      borderRadius: "10px",
                      padding: "1.25rem 1.5rem",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: ".6rem" }}>
                      <span style={{ color: "var(--accent)", display: "inline-flex" }}><IconBulb size={18} stroke={1.5} aria-hidden="true" /></span>
                      <strong style={{ color: "var(--accent)", fontSize: ".9rem", fontWeight: 600 }}>
                        Resolução comentada
                      </strong>
                    </div>
                    <div style={{ fontSize: ".92rem", lineHeight: 1.7, color: "var(--text)" }}>
                      <MathText>{r.explicacao || "Nenhuma explicação cadastrada para esta questão."}</MathText>
                      {r.imagemExplicacao && (
                        <div style={{ marginTop: "1rem", textAlign: "center" }}>
                          <img
                            src={r.imagemExplicacao}
                            alt="Imagem da explicação"
                            style={{ maxWidth: "100%", maxHeight: "300px", borderRadius: "8px" }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
      {dialogo}
    </div>
  );
}
