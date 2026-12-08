"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import type { Exercicio, Questao } from "@/types";
import { useAuth } from "../AuthContext";
import { useTheme } from "../ThemeContext";
import { IconSun, IconMoon, IconBulb } from "@tabler/icons-react";
import MathText from "../MathText";
import { Skeleton } from "@/components/Loading";

import { Button } from '@/components/ui';
/* ── Animações ─────────────────────────────────────────── */
const GLOBAL_CSS = `
@keyframes exPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.03)}}
@keyframes exFadeIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes exSlide{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:translateX(0)}}
@keyframes exCorrect{0%{transform:scale(1)}40%{transform:scale(1.025)}100%{transform:scale(1)}}
@keyframes exWrong{0%,100%{transform:translateX(0)}20%{transform:translateX(-5px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(3px)}}
@keyframes exSpin{to{transform:rotate(360deg)}}
@keyframes exPop{0%{transform:scale(.85);opacity:0}60%{transform:scale(1.04)}100%{transform:scale(1);opacity:1}}
@keyframes exShine{0%{left:-100%}100%{left:200%}}
.ex-step{width:28px;height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:.75rem;font-weight:700;cursor:pointer;transition: color .2s, background-color .2s, border-color .2s, box-shadow .2s, opacity .2s, transform .2s;border:1px solid var(--border);background:var(--surface);color:var(--text-dim);font-family:var(--font-mono)}
.ex-step.active{border-color:var(--accent);background:var(--accent);color:var(--accent-text);transform:scale(1.1);box-shadow:none}
.ex-step.correct{border-color:var(--green);background:var(--green);color:#fff}
.ex-step.wrong{border-color:var(--red);background:var(--red);color:#fff}
.ex-step:hover{border-color:var(--accent)}
.ex-hdr-btn{background:var(--surface2);border:1px solid var(--border);border-radius:6px;padding:8px 16px;cursor:pointer;font-family:inherit;font-size:.82rem;font-weight:600;display:flex;align-items:center;gap:6px;transition: color .2s, background-color .2s, border-color .2s, box-shadow .2s, opacity .2s, transform .2s;color:var(--text-dim);box-shadow:none}
.ex-hdr-btn:hover{border-color:var(--accent);color:var(--accent);background:var(--surface)}
.ex-hdr-btn.danger{border-color:var(--border);color:var(--red)}
.ex-hdr-btn.danger:hover{background:color-mix(in srgb, var(--coral) 8%, transparent);border-color:var(--red)}
.ex-alt-btn{display:flex;align-items:flex-start;gap:1rem;padding:1rem 1.2rem;border-radius:8px;border:1px solid var(--border);background:var(--surface);cursor:pointer;text-align:left;transition: color .2s, background-color .2s, border-color .2s, box-shadow .2s, opacity .2s, transform .2s;color:var(--text);font-family:inherit;font-size:.94rem;width:100%;box-shadow:none}
.ex-alt-btn:not([disabled]):hover{border-color:var(--accent);background:var(--surface2)}
.ex-alt-btn[disabled]{cursor:default}
.ex-alt-btn.selected{border-color:var(--accent);background:var(--surface2)}
.ex-alt-btn.correct-ans{border-color:var(--green)!important;background:color-mix(in srgb, var(--mint) 10%, transparent)!important;animation:exCorrect .4s ease}
.ex-alt-btn.wrong-ans{border-color:var(--red)!important;background:color-mix(in srgb, var(--coral) 10%, transparent)!important;animation:exWrong .4s ease}
.ex-alt-text{flex:1;min-width:0;color:var(--text);line-height:1.6;padding-top:3px}
.ex-alt-circle{flex-shrink:0;min-width:30px;height:30px;border-radius:6px;display:flex;align-items:center;justify-content:center;background:var(--surface2);border:1px solid var(--border);color:var(--text-dim);font-weight:700;font-size:.78rem;font-family:var(--font-mono);transition: color .2s, background-color .2s, border-color .2s, box-shadow .2s, opacity .2s, transform .2s}
.ex-alt-circle.selected{background:var(--accent);border-color:var(--accent);color:var(--accent-text)}
.ex-alt-circle.correct-c{background:var(--green);border-color:var(--green);color:#fff}
.ex-alt-circle.wrong-c{background:var(--red);border-color:var(--red);color:#fff}
.ex-retry{display:flex;align-items:center;justify-content:space-between;gap:.8rem 1.2rem;flex-wrap:wrap;padding:1rem 1.2rem;border-radius:12px;border:1px solid color-mix(in srgb,var(--red) 35%,var(--border));background:color-mix(in srgb,var(--red) 6%,var(--surface))}
.ex-retry-txt{font-size:.9rem;font-weight:500;color:var(--text);flex:1 1 16rem}
.ex-retry-acoes{display:flex;gap:.55rem;flex-wrap:wrap}
.ex-retry-btn{display:flex;align-items:center;gap:6px;padding:10px 16px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-family:inherit;font-size:.85rem;font-weight:600;cursor:pointer;transition:border-color .2s,color .2s}
.ex-retry-btn:hover{border-color:var(--accent);color:var(--accent)}
.ex-retry-btn.primario{background:var(--accent);border-color:var(--accent);color:var(--accent-text)}
.ex-retry-btn.primario:hover{filter:brightness(1.05);color:var(--accent-text)}
.ex-retry-btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.ex-module-card{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:1.8rem 1.5rem;cursor:pointer;text-align:left;transition: color .2s, background-color .2s, border-color .2s, box-shadow .2s, opacity .2s, transform .2s;font-family:inherit;color:var(--text);width:100%;box-shadow:none}
.ex-module-card:hover{border-color:var(--accent);transform:translateY(-2px);box-shadow:none}
.ex-list-btn{display:flex;align-items:center;justify-content:space-between;padding:1.1rem 1.4rem;background:var(--surface);border:1px solid var(--border);border-radius:8px;cursor:pointer;transition: color .2s, background-color .2s, border-color .2s, box-shadow .2s, opacity .2s, transform .2s;text-align:left;font-family:inherit;color:var(--text);width:100%;box-shadow:none}
.ex-list-btn:hover{border-color:var(--accent);transform:translateY(-1px);box-shadow:none}
.ex-result-card{background:var(--surface);border-radius:12px;padding:3rem;text-align:center;border:1px solid var(--border);box-shadow:none}
`;

interface ModuleGroup { id: string; nome: string; categoria: string; icone: string; count: number; exercicios: any[] }
type Phase = "select-module" | "select-exercise" | "quiz" | "result";
interface Props { exerciseId?: string | null; onBack: () => void }

export default function ExerciseResolutionPage({ exerciseId, onBack }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [phase, setPhase] = useState<Phase>(exerciseId ? "quiz" : "select-module");
  const [modules, setModules] = useState<ModuleGroup[]>([]);
  const [selectedModule, setSelectedModule] = useState<ModuleGroup | null>(null);
  const [exercise, setExercise] = useState<Exercicio | null>(null);
  const [loading, setLoading] = useState(true);
  const { token, isInitialized } = useAuth();
  // Exercício premium aberto por quem não tem premium: o servidor não entrega as questões
  const [bloqueio, setBloqueio] = useState<{ titulo?: string; conteudo?: { nome?: string } | null; totalQuestoes?: number } | null>(null);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAlt, setSelectedAlt] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showExplicacao, setShowExplicacao] = useState(false);
  // Errou: a alternativa correta só aparece quando o aluno pede ("Ver resposta"),
  // para que "Tentar de novo" faça sentido.
  const [revelar, setRevelar] = useState(false);
  const [respostas, setRespostas] = useState<{ idx: number; acerto: boolean; tempoSegundos: number; alternativaMarcada?: string }[]>([]);
  const [isVerifying, setIsVerifying] = useState(false);

  // ── Timer por questão ─────────────────────────────────
  const temposPorQuestaoRef = useRef<number[]>([]);
  const [segundosAtual, setSegundosAtual] = useState(0);
  const segundosAtualRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [exerciseKey, setExerciseKey] = useState(0);

  /* ── Tema ── */
  const { isDark, toggleTheme } = useTheme();
  const T = {
    accent: "var(--accent)",
    accent2: "var(--accent-2)",
    green: "var(--mint)",
    red: isDark ? "#f74f6e" : "#d43055",
    gold: "var(--accent)",
    accentRgb: isDark ? "201,162,39" : "168,121,26",
    progressTrack: "var(--border)",
    verifyDisabled: "var(--border)",
    verifyDisabledText: "var(--text-dim)",
  };

  const getDiffColor = (d?: string) =>
    d === "Fácil" ? T.green : d === "Médio" ? T.gold : T.red;

  const getDiffLabel = (d?: string) =>
    d === "Fácil" ? "Fácil" : d === "Médio" ? "Médio" : d === "Difícil" ? "Difícil" : null;

  const fmtTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  // ── Para o timer e persiste o tempo gasto ─────────────
  const stopTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return segundosAtualRef.current;
  }, []);

  const saveTempoQuestao = useCallback((idx: number, tempo: number) => {
    temposPorQuestaoRef.current[idx] = tempo;
  }, []);

  // ── Inicia timer — re-executa quando questão ou exercício mudam ──
  useEffect(() => {
    if (phase !== "quiz" || !exercise) return;

    // Limpa timer anterior
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // Restaura tempo já salvo para esta questão (ao revisitar)
    const jaGasto = temposPorQuestaoRef.current[currentIdx] ?? 0;
    segundosAtualRef.current = jaGasto;
    setSegundosAtual(jaGasto);

    // Só inicia contagem se a questão ainda não foi respondida
    const jaRespondeu = respostas.some(r => r.idx === currentIdx);
    if (jaRespondeu) return; // mostra tempo salvo, não conta mais

    intervalRef.current = setInterval(() => {
      segundosAtualRef.current += 1;
      setSegundosAtual(s => s + 1);
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
    // exerciseKey garante re-execução quando novo exercício carrega
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIdx, phase, exerciseKey]);

  const fmtTime_ = fmtTime; // alias

  // Carrega lista de módulos
  useEffect(() => {
    fetch("/api/exercicios").then(r => r.json()).then(data => {
      if (!Array.isArray(data)) return;
      const map = new Map<string, ModuleGroup>();
      data.forEach((ex: any) => {
        const mid = ex.conteudo_id?._id || "other";
        if (!map.has(mid)) map.set(mid, { id: mid, nome: ex.conteudo_id?.nome || "Geral", categoria: ex.conteudo_id?.categoria || "", icone: ex.conteudo_id?.icone || "📘", count: 0, exercicios: [] });
        const g = map.get(mid)!; g.count++; g.exercicios.push(ex);
      });
      setModules(Array.from(map.values()));
    }).catch(console.error);
  }, []);

  const loadExercise = useCallback(async (id: string) => {
    setLoading(true);
    // Para timer atual
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    try {
      const res = await fetch(`/api/exercicios/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (res.status === 403 && data.code === "premium_required") {
        setBloqueio({ titulo: data.titulo, conteudo: data.conteudo, totalQuestoes: data.totalQuestoes });
        setExercise(null);
        return;
      }
      setBloqueio(null);

      // Restaura respostas já dadas (salvas no banco via /responder) — sem
      // isso, recarregar a página fazia o exercício parecer "reiniciado":
      // a marcação ✓/✗ na barra de questões sumia e a pergunta atual
      // voltava a aparecer em branco mesmo já tendo sido respondida.
      let respostasSalvas: { idx: number; acerto: boolean; tempoSegundos: number; alternativaMarcada?: string }[] = [];
      if (token && Array.isArray(data.questoes)) {
        try {
          const respRes = await fetch(`/api/exercicios/${id}/respostas`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const respData = await respRes.json();
          if (Array.isArray(respData.respostas)) {
            for (const r of respData.respostas) {
              if (data.questoes[r.questaoIndex]) {
                data.questoes[r.questaoIndex] = {
                  ...data.questoes[r.questaoIndex],
                  respostaCorreta: r.respostaCorreta,
                  explicacao: r.explicacao,
                };
              }
            }
            respostasSalvas = respData.respostas.map((r: any) => ({
              idx: r.questaoIndex,
              acerto: r.correta,
              tempoSegundos: 0,
              alternativaMarcada: r.alternativaMarcada,
            }));
          }
        } catch (e) {
          console.error("[ExerciseResolutionPage] falha ao restaurar respostas salvas", e);
        }
      }

      setExercise(data);

      // Determina a questão inicial com base no query param ?q=
      const qParam = searchParams.get("q");
      let initialIdx = 0;
      if (qParam && Array.isArray(data.questoes) && data.questoes.length > 0) {
        const parsed = parseInt(qParam, 10);
        if (!isNaN(parsed) && parsed >= 1 && parsed <= data.questoes.length) {
          initialIdx = parsed - 1;
        }
      }

      const respostaDaInicial = respostasSalvas.find(r => r.idx === initialIdx);

      setCurrentIdx(initialIdx);
      setSelectedAlt(respostaDaInicial?.alternativaMarcada ?? null);
      setShowFeedback(!!respostaDaInicial);
      setShowExplicacao(false);
      setRespostas(respostasSalvas);
      // Reseta tempos
      temposPorQuestaoRef.current = [];
      segundosAtualRef.current = 0;
      setSegundosAtual(0);
      // Incrementa chave para forçar re-execução do useEffect do timer
      setExerciseKey(k => k + 1);
      setPhase("quiz");
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [searchParams, token]);

  // Sincroniza a questão atual com a URL (?q=X) usando router.replace (sem poluir histórico)
  useEffect(() => {
    if (phase === "quiz" && exercise && (exercise.questoes?.length || 0) > 0) {
      const currentQ = searchParams.get("q");
      const targetQ = String(currentIdx + 1);
      if (currentQ !== targetQ) {
        const params = new URLSearchParams(searchParams.toString());
        params.set("q", targetQ);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      }
    }
  }, [currentIdx, phase, exercise, pathname, searchParams, router]);

  useEffect(() => {
    // Espera o login carregar: sem o token, um aluno premium veria o bloqueio por um instante
    if (!isInitialized) return;
    if (exerciseId) loadExercise(exerciseId);
    else setLoading(false);
  }, [exerciseId, loadExercise, isInitialized]);

  // Salva conclusão no localStorage
  useEffect(() => {
    if (phase === "result" && exercise) {
      try {
        const total = exercise.questoes?.length || 0;
        const acertosCount = respostas.filter(r => r.acerto).length;
        const perc = total ? Math.round((acertosCount / total) * 100) : 0;
        const tempoTotal = temposPorQuestaoRef.current.reduce((a, b) => a + b, 0);
        const map = JSON.parse(localStorage.getItem("cursinho_exercise_progress") || "{}");
        const now = Date.now();
        map[exercise._id] = { 
          questoesRespondidas: total, 
          totalQuestoes: total, 
          acertos: acertosCount,
          percentual: perc,
          status: "Concluído", 
          tempoTotalSegundos: tempoTotal,
          concluidoEm: now
        };
        localStorage.setItem("cursinho_exercise_progress", JSON.stringify(map));
        try {
          sessionStorage.setItem("cursinho_just_completed_exercise", exercise._id);
        } catch (e) {}
        if (token) {
          fetch("/api/user/activity", { method: "POST", headers: { Authorization: `Bearer ${token}` } })
            .then(r => r.json()).then(data => {
              if (data.success) window.dispatchEvent(new CustomEvent("activityCompleted", { detail: { streak: data.streakAtual } }));
            }).catch(console.error);
        }
      } catch (e) { }
    }
  }, [phase, exercise, token, respostas]);

  const questoes = exercise?.questoes || [];
  const qAtiva = questoes[currentIdx] as Questao | undefined;
  const progress = questoes.length ? ((currentIdx + (showFeedback ? 1 : 0)) / questoes.length) * 100 : 0;
  const acertos = respostas.filter(r => r.acerto).length;
  const tempoTotal = temposPorQuestaoRef.current.reduce((a, b) => a + b, 0);

  const handleVerify = async () => {
    if (!selectedAlt || !qAtiva || !exercise) return;
    setIsVerifying(true);
    // Para e salva timer desta questão
    const tempoGasto = stopTimer();
    saveTempoQuestao(currentIdx, tempoGasto);
    try {
      const res = await fetch(`/api/exercicios/${exercise._id}/responder`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ questaoIndex: currentIdx, alternativa: selectedAlt, tempoSegundos: tempoGasto })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setExercise((prev: any) => {
        if (!prev) return prev;
        const updated = { ...prev, questoes: [...prev.questoes] };
        updated.questoes[currentIdx] = { ...updated.questoes[currentIdx], respostaCorreta: data.respostaCorreta, explicacao: data.explicacao };
        return updated;
      });
      setRespostas(p => [
        ...p.filter(r => r.idx !== currentIdx),
        { idx: currentIdx, acerto: data.acerto, tempoSegundos: tempoGasto, alternativaMarcada: selectedAlt },
      ]);
      setShowFeedback(true); setShowExplicacao(false); setRevelar(false);
    } catch (e) {
      console.error(e);
      alert("Erro ao verificar resposta. Tente novamente.");
    } finally {
      setIsVerifying(false);
    }
  };

  // Ao entrar numa questão que já tem resposta salva, restaura a seleção e o
  // feedback (em vez de mostrar em branco) — questão respondida continua
  // respondida ao navegar entre elas, não só na barra de progresso.
  const irParaQuestao = (i: number) => {
    const existente = respostas.find(r => r.idx === i);
    setCurrentIdx(i);
    setSelectedAlt(existente?.alternativaMarcada ?? null);
    setShowFeedback(!!existente);
    setShowExplicacao(false);
    setRevelar(false);
  };

  // Errou: limpa a resposta desta questão e deixa responder de novo
  // (a nova resposta substitui a anterior no banco, via /responder).
  const tentarDeNovo = () => {
    stopTimer();
    setRespostas(p => p.filter(r => r.idx !== currentIdx));
    setSelectedAlt(null);
    setShowFeedback(false);
    setShowExplicacao(false);
    setRevelar(false);
    setExerciseKey(k => k + 1); // volta a contar o tempo desta questão
  };

  const goNext = () => {
    const t = stopTimer(); saveTempoQuestao(currentIdx, t);
    if (currentIdx < questoes.length - 1) {
      irParaQuestao(currentIdx + 1);
    } else { setPhase("result"); }
  };
  const goPrev = () => {
    const t = stopTimer(); saveTempoQuestao(currentIdx, t);
    if (currentIdx > 0) { irParaQuestao(currentIdx - 1); }
  };
  const goToQ = (i: number) => {
    const t = stopTimer(); saveTempoQuestao(currentIdx, t);
    irParaQuestao(i);
  };
  const refazerExercicio = () => {
    stopTimer();
    temposPorQuestaoRef.current = [];
    segundosAtualRef.current = 0;
    setSegundosAtual(0);
    setCurrentIdx(0); setSelectedAlt(null); setShowFeedback(false); setShowExplicacao(false); setRevelar(false);
    setRespostas([]);
    setExerciseKey(k => k + 1);
    setPhase("quiz");
  };

  const getStepClass = (i: number) => {
    const r = respostas.find(x => x.idx === i);
    if (i === currentIdx) return "ex-step active";
    if (r) return r.acerto ? "ex-step correct" : "ex-step wrong";
    return "ex-step";
  };

  const moduleName = selectedModule?.nome || (exercise as any)?.conteudo_id?.nome || "";

  // Timer display: se já respondeu, mostra o tempo salvo; senão mostra contagem ao vivo
  const jaRespondeuAtual = respostas.some(r => r.idx === currentIdx);
  const respostaAtual = respostas.find(r => r.idx === currentIdx);
  const errouAtual = showFeedback && !!respostaAtual && !respostaAtual.acerto;
  // Acertou: mostra a correta na hora. Errou: só depois de "Ver resposta".
  const mostrarCorreta = showFeedback && (!errouAtual || revelar);
  const timerDisplay = jaRespondeuAtual
    ? (temposPorQuestaoRef.current[currentIdx] ?? segundosAtual)
    : segundosAtual;

  /* ── Exercício premium sem acesso ── */
  if (bloqueio) {
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "var(--bg)", overflowY: "auto", color: "var(--text)", display: "grid", placeItems: "center", padding: 16 }}>
        <div style={{ width: "100%", maxWidth: 440, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: "2rem 1.6rem", textAlign: "center" }}>
          <div style={{ width: 52, height: 52, margin: "0 auto 1rem", borderRadius: 14, display: "grid", placeItems: "center", background: "color-mix(in srgb, var(--accent) 14%, transparent)", color: "var(--accent)" }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: ".75rem", color: "var(--accent)", fontWeight: 600 }}>Exclusivo do Premium</div>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.3rem", margin: ".5rem 0 .4rem", color: "var(--text)" }}>{bloqueio.titulo || "Este exercício"}</h2>
          <p style={{ margin: "0 0 1.4rem", fontSize: ".9rem", lineHeight: 1.6, color: "var(--text-dim)" }}>
            {bloqueio.totalQuestoes ? `São ${bloqueio.totalQuestoes} questões comentadas` : "As questões comentadas"}{bloqueio.conteudo?.nome ? ` de ${bloqueio.conteudo.nome}` : ""}, liberadas para quem assina o Premium.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: ".6rem" }}>
            <Button variant="primary" size="lg" onClick={() => router.push("/planos")}>Ver planos</Button>
            <Button variant="secondary" size="lg" onClick={() => { stopTimer(); onBack(); }}>Voltar</Button>
          </div>
        </div>
      </div>
    );
  }

  /* ── RENDER ── */
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "var(--bg)", overflowY: "auto", color: "var(--text)", fontFamily: "var(--font-body)" }}>
      <style>{GLOBAL_CSS}</style>

      {/* TOP BAR */}
      <div style={{ background: "var(--surface)", borderBottom: "1px solid var(--border2)", padding: "0 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", height: 56 }}>
        <button className="ex-hdr-btn" onClick={
          phase === "select-exercise" ? () => setPhase("select-module") :
            phase === "quiz" || phase === "result" ? () => { stopTimer(); onBack(); } :
              onBack
        }>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          Voltar
        </button>
        <div style={{ textAlign: "center" }}>
          <span style={{ fontWeight: 600, fontSize: ".95rem", fontFamily: "var(--font-display)" }}>Exercícios</span>
          {moduleName && phase === "quiz" && <div style={{ fontSize: ".75rem", color: "var(--text3)", fontWeight: 600 }}>{moduleName}</div>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: ".5rem" }}>
          <button className="theme-toggle" onClick={toggleTheme} title={isDark ? "Mudar para claro" : "Mudar para escuro"} style={{ flexShrink: 0 }}>
            {isDark ? <IconSun size={18} /> : <IconMoon size={18} />}
          </button>
          <button className="ex-hdr-btn danger" onClick={onBack}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
            Sair
          </button>
        </div>
      </div>

      {/* Loading */}
      {loading && <div style={{ maxWidth: 760, margin: "0 auto", padding: "2rem 1rem" }}><Skeleton variant="question" label="Carregando exercício" /></div>}

      {/* SELECT MODULE */}
      {!loading && phase === "select-module" && (
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "3rem 2rem", animation: "exFadeIn .4s ease" }}>
          <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
            <div style={{ fontSize: ".72rem", fontWeight: 700, color: "var(--accent)", marginBottom: 6 }}>Escolha um módulo</div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.8rem", fontWeight: 600, color: "var(--text)" }}>Praticar Exercícios</h2>
            <p style={{ color: "var(--text2)", marginTop: 6 }}>Selecione o módulo para ver os exercícios disponíveis</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: "1.25rem" }}>
            {modules.map(m => (
              <button key={m.id} className="ex-module-card" onClick={() => { setSelectedModule(m); setPhase("select-exercise"); }}>
                <div style={{ fontSize: "2rem", marginBottom: ".75rem" }}>{m.icone}</div>
                <div style={{ fontWeight: 600, fontSize: "1.05rem", marginBottom: 4, color: "var(--text)" }}>{m.nome}</div>
                <div style={{ fontSize: ".78rem", color: "var(--text2)" }}>{m.count} exercício(s)</div>
                {m.categoria && <div style={{ marginTop: ".75rem", fontSize: ".75rem", fontWeight: 700, color: "var(--accent)", background: `rgba(${T.accentRgb},.08)`, padding: "3px 10px", borderRadius: 6, display: "inline-block" }}>{m.categoria}</div>}
              </button>
            ))}
          </div>
          {modules.length === 0 && <p style={{ textAlign: "center", color: "var(--text3)", marginTop: "3rem" }}>Nenhum exercício cadastrado ainda.</p>}
        </div>
      )}

      {/* SELECT EXERCISE */}
      {!loading && phase === "select-exercise" && selectedModule && (
        <div style={{ maxWidth: 700, margin: "0 auto", padding: "3rem 2rem", animation: "exFadeIn .4s ease" }}>
          <div style={{ textAlign: "center", marginBottom: "2rem" }}>
            <span style={{ fontSize: "2rem" }}>{selectedModule.icone}</span>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: 600, marginTop: 6, color: "var(--text)" }}>{selectedModule.nome}</h2>
            <p style={{ color: "var(--text2)", fontSize: ".88rem" }}>{selectedModule.count} exercício(s) disponível(is)</p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: ".75rem" }}>
            {selectedModule.exercicios.map((ex: any) => (
              <button key={ex._id} className="ex-list-btn" onClick={() => loadExercise(ex._id)}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: ".95rem", marginBottom: 4, color: "var(--text)" }}>{ex.titulo}</div>
                  <div style={{ display: "flex", gap: ".75rem", fontSize: ".78rem", color: "var(--text2)" }}>
                    {(() => {
                      const qs = ex.questoes || [];
                      const f = qs.filter((q: any) => q.dificuldade === "Fácil").length;
                      const m = qs.filter((q: any) => q.dificuldade === "Médio").length;
                      const d = qs.filter((q: any) => q.dificuldade === "Difícil").length;
                      return (f + m + d) > 0 ? (
                        <>
                          {f > 0 && <span style={{ color: T.green, fontWeight: 700 }}>{f}F</span>}
                          {m > 0 && <span style={{ color: T.gold, fontWeight: 700 }}>{m}M</span>}
                          {d > 0 && <span style={{ color: T.red, fontWeight: 700 }}>{d}D</span>}
                        </>
                      ) : null;
                    })()}
                    <span>{ex.questoes?.length || 0} questões</span>
                  </div>
                </div>
                <span style={{ fontSize: "1.2rem", color: "var(--accent)" }}>→</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* QUIZ */}
      {!loading && phase === "quiz" && exercise && qAtiva && (
        <div style={{ maxWidth: 780, margin: "0 auto", padding: "1.5rem 2rem", animation: "exFadeIn .35s ease" }}>

          {/* Header card */}
          <div style={{ background: "var(--surface)", borderRadius: 16, border: "1px solid var(--border2)", padding: "1.25rem 1.5rem", marginBottom: "1.5rem", boxShadow: isDark ? "0 2px 12px rgba(0,0,0,.3)" : "0 2px 12px rgba(0,0,0,.03)" }}>
            {/* Título */}
            <div style={{ marginBottom: "1rem" }}>
              <div style={{ fontWeight: 600, fontSize: "1.05rem", fontFamily: "var(--font-display)", color: "var(--text)" }}>{exercise.titulo}</div>
              {moduleName && <div style={{ fontSize: ".75rem", color: "var(--text3)", marginTop: 2 }}>{moduleName}</div>}
            </div>
            {/* Barra de progresso */}
            <div style={{ display: "flex", alignItems: "center", gap: ".75rem", marginBottom: "1rem" }}>
              <div style={{ flex: 1, height: 10, background: T.progressTrack, borderRadius: 10, overflow: "hidden", position: "relative" }}>
                <div style={{ width: `${progress}%`, height: "100%", background: T.accent, borderRadius: 10, transition: "width .6s cubic-bezier(.4,0,.2,1)", position: "relative", overflow: "hidden" }}>
                </div>
              </div>
              <span style={{ fontSize: ".78rem", fontWeight: 600, color: "var(--accent)", minWidth: 40, textAlign: "right" }}>{Math.round(progress)}%</span>
            </div>
            {/* Step indicators */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <span style={{ fontSize: ".72rem", fontWeight: 700, color: "var(--text3)", marginRight: 4 }}>Questão {currentIdx + 1}/{questoes.length}</span>
              {questoes.map((_, i) => (
                <button key={i} className={getStepClass(i)} onClick={() => goToQ(i)} title={`Questão ${i + 1}`}>
                  {respostas.find(r => r.idx === i) ? (respostas.find(r => r.idx === i)!.acerto ? "✓" : "✗") : (i + 1)}
                </button>
              ))}
            </div>
          </div>

          {/* Question Card */}
          <div key={currentIdx} style={{ background: "var(--surface)", borderRadius: 18, border: "1px solid var(--border2)", padding: "2rem 2.5rem 2.5rem", boxShadow: isDark ? "0 4px 24px rgba(0,0,0,.25)" : "0 4px 24px rgba(0,0,0,.04)", animation: "exSlide .4s ease" }}>

            {/* Badge dificuldade + Timer — topo do card da questão */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
              {/* Badge de dificuldade (esquerda) */}
              {(() => {
                const diff = getDiffLabel(qAtiva?.dificuldade);
                const color = getDiffColor(qAtiva?.dificuldade);
                return diff ? (
                  <span style={{
                    fontSize: ".75rem", fontWeight: 600,
                    padding: "4px 12px", borderRadius: 20,
                    background: `${color}18`,
                    color: color,
                    border: `1px solid ${color}45`,
                    transition: "color .35s ease, background-color .35s ease, border-color .35s ease, box-shadow .35s ease, opacity .35s ease, transform .35s ease"
                  }}>
                    {diff}
                  </span>
                ) : (
                  // Fallback: questão sem dificuldade definida (dados legados)
                  <span style={{ fontSize: ".75rem", color: "var(--text3)", fontStyle: "italic" }}>
                    —
                  </span>
                );
              })()}

              {/* Timer por questão (direita) */}
              <div style={{
                background: `rgba(${T.accentRgb},.08)`,
                border: `1px solid rgba(${T.accentRgb},.22)`,
                borderRadius: 10, padding: "5px 12px",
                display: "flex", alignItems: "center", gap: 5,
                fontSize: ".75rem", fontWeight: 700, color: "var(--accent)"
              }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
                </svg>
                {fmtTime(timerDisplay)}
              </div>
            </div>

            {/* Enunciado */}
            <div style={{ fontSize: "1.12rem", lineHeight: 1.7, fontWeight: 500, marginBottom: "2rem", color: "var(--text)" }}>
              <MathText>{qAtiva.enunciado}</MathText>
              {/* Imagem entre enunciado e alternativas (campo `imagem` ou legado `imagemEnunciado`) */}
              {(qAtiva.imagem || qAtiva.imagemEnunciado) && (
                <div style={{ marginTop: "1.5rem", textAlign: "center" }}>
                  <img
                    src={qAtiva.imagem || qAtiva.imagemEnunciado}
                    alt="Figura da questão"
                    style={{
                      maxWidth: "100%",
                      maxHeight: "none",
                      height: "auto",
                      borderRadius: "10px",
                      border: "1px solid var(--border2)",
                      objectFit: "contain",
                    }}
                  />
                </div>
              )}
            </div>

            {/* Alternativas */}
            <div style={{ display: "flex", flexDirection: "column", gap: ".65rem" }}>
              {(["A", "B", "C", "D", "E"] as const).map(letter => {
                if (!qAtiva.alternativas[letter]) return null;
                const isSel = selectedAlt === letter, isCorr = mostrarCorreta && qAtiva.respostaCorreta === letter;
                let cls = "ex-alt-btn";
                if (showFeedback) { if (isCorr) cls += " correct-ans"; else if (isSel) cls += " wrong-ans"; }
                else if (isSel) { cls += " selected"; }
                const circCls = "ex-alt-circle" + (showFeedback ? (isCorr ? " correct-c" : isSel ? " wrong-c" : "") : (isSel ? " selected" : ""));
                return (
                  <button key={letter} className={cls} aria-pressed={isSel} disabled={showFeedback} onClick={() => setSelectedAlt(letter)}>
                    <div className={circCls}>{letter}</div>
                    <div className="ex-alt-text">
                      {qAtiva.alternativas[letter] !== letter && <MathText>{qAtiva.alternativas[letter] || ""}</MathText>}
                    </div>
                    {showFeedback && isCorr && <span style={{ color: "var(--green)", fontWeight: 600, fontSize: "1.1rem" }}>✓</span>}
                    {showFeedback && isSel && !isCorr && <span style={{ color: "var(--red)", fontWeight: 600, fontSize: "1.1rem" }}>✗</span>}
                  </button>
                );
              })}
            </div>

            {/* Explicação */}
            {errouAtual && (
              <div style={{ marginTop: "1.5rem" }}>
                {!revelar ? (
                  <div className="ex-retry">
                    <span className="ex-retry-txt">Não foi dessa vez. Quer tentar de novo antes de ver a resposta?</span>
                    <div className="ex-retry-acoes">
                      <button className="ex-retry-btn primario" onClick={tentarDeNovo} id="tentar-de-novo">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>
                        Tentar de novo
                      </button>
                      <button className="ex-retry-btn" onClick={() => setRevelar(true)} id="ver-resposta">Ver resposta</button>
                    </div>
                  </div>
                ) : !showExplicacao ? (
                  <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
                    <button onClick={() => setShowExplicacao(true)}
                      style={{ display: "flex", alignItems: "center", gap: 6, background: isDark ? "rgba(247,201,79,.10)" : "rgba(212,168,0,.08)", border: `1px solid ${isDark ? "rgba(247,201,79,.30)" : "rgba(212,168,0,.30)"}`, borderRadius: 12, padding: "10px 18px", cursor: "pointer", fontFamily: "inherit", fontSize: ".84rem", fontWeight: 700, color: T.gold, transition: "color .2s, background-color .2s, border-color .2s, box-shadow .2s, opacity .2s, transform .2s" }}>
                      <IconBulb size={18} stroke={1.5} aria-hidden="true" /> Ver explicação
                    </button>
                    <button className="ex-retry-btn" onClick={tentarDeNovo}>Refazer questão</button>
                  </div>
                ) : (
                  <div style={{ background: isDark ? "rgba(247,201,79,.07)" : "rgba(212,168,0,.06)", border: `1px solid ${isDark ? "rgba(247,201,79,.20)" : "rgba(212,168,0,.20)"}`, borderRadius: 14, padding: "1.25rem 1.5rem", animation: "exFadeIn .3s ease" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: ".75rem" }}>
                      <span style={{ color: T.gold, display: "inline-flex" }}><IconBulb size={18} stroke={1.5} aria-hidden="true" /></span>
                      <span style={{ fontWeight: 600, fontSize: ".9rem", color: T.gold }}>Gabarito comentado</span>
                      <button onClick={() => setShowExplicacao(false)} style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: T.gold, fontSize: "1.1rem", lineHeight: 1 }}>×</button>
                    </div>
                    {qAtiva?.explicacao ? (
                      <div style={{ margin: 0, lineHeight: 1.7, color: "var(--text)", fontSize: ".9rem" }}>
                        <MathText>{qAtiva.explicacao}</MathText>
                        {qAtiva.imagemExplicacao && (
                          <div style={{ marginTop: "1.25rem", textAlign: "center" }}>
                            <img
                              src={qAtiva.imagemExplicacao}
                              alt="Imagem da explicação"
                              style={{ maxWidth: "100%", height: "auto", borderRadius: "8px", border: "1px solid var(--border2)" }}
                            />
                          </div>
                        )}
                      </div>
                    ) : (
                      <p style={{ margin: 0, color: "var(--text3)", fontSize: ".85rem", fontStyle: "italic" }}>Nenhuma explicação cadastrada para esta questão.</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Action buttons */}
            <div style={{ marginTop: "2.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              {!showFeedback ? (<><div /><button disabled={!selectedAlt || isVerifying} onClick={handleVerify}
                style={{
                  background: selectedAlt ? "var(--accent)" : T.verifyDisabled,
                  color: selectedAlt ? "var(--accent-text)" : T.verifyDisabledText,
                  border: "none", borderRadius: 8, padding: "14px 36px", fontWeight: 600, fontSize: ".95rem",
                  cursor: selectedAlt && !isVerifying ? "pointer" : "default", fontFamily: "inherit",
                  display: "flex", alignItems: "center", gap: 8, transition: "opacity .2s",
                  boxShadow: "none",
                  opacity: isVerifying ? 0.7 : 1
                }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                {isVerifying ? "Verificando..." : "Verificar Resposta"}
              </button></>) : (
                <><button onClick={goPrev} disabled={currentIdx === 0} className="ex-hdr-btn" style={{ opacity: currentIdx === 0 ? .4 : 1, cursor: currentIdx === 0 ? "default" : "pointer" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M15 18l-6-6 6-6" /></svg>Anterior
                </button>
                  <button onClick={goNext} style={{ background: "var(--accent)", color: "var(--accent-text)", border: "none", borderRadius: 8, padding: "14px 36px", fontWeight: 600, fontSize: ".95rem", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 8, boxShadow: "none" }}>
                    {currentIdx === questoes.length - 1 ? "Ver Resultado" : "Próxima Questão"}
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M9 18l6-6-6-6" /></svg>
                  </button></>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RESULT */}
      {phase === "result" && exercise && (() => {
        const total = questoes.length, perc = total ? Math.round((acertos / total) * 100) : 0;
        return (
          <div style={{ maxWidth: 560, margin: "0 auto", padding: "4rem 2rem", animation: "exPop .5s ease" }}>
            <div className="ex-result-card">
              <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.8rem", fontWeight: 600, marginBottom: ".4rem", color: "var(--text)" }}>
                {perc >= 70 ? "Excelente resultado" : perc >= 40 ? "Bom caminho" : "Vale revisar este tema"}
              </h2>
              <p style={{ color: "var(--text2)", marginBottom: "2rem" }}>Você completou <strong style={{ color: "var(--text)" }}>{exercise.titulo}</strong></p>
              <p style={{ color: "var(--accent)", fontWeight: 700, marginBottom: "1.5rem", fontSize: ".9rem" }}>Tempo total: {fmtTime(tempoTotal)}</p>
              <div style={{ display: "flex", justifyContent: "center", gap: "2.5rem", marginBottom: "2.5rem" }}>
                <div>
                  <div style={{ fontSize: "2rem", fontWeight: 600, color: "var(--accent)" }}>{acertos}/{total}</div>
                  <div style={{ fontSize: ".72rem", color: "var(--text3)", fontWeight: 700, }}>Acertos</div>
                </div>
                <div style={{ width: 1, background: "var(--border2)" }} />
                <div>
                  <div style={{ fontSize: "2rem", fontWeight: 600, color: perc >= 70 ? T.green : T.gold }}>{perc}%</div>
                  <div style={{ fontSize: ".72rem", color: "var(--text3)", fontWeight: 700, }}>Desempenho</div>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: "2rem", flexWrap: "wrap" }}>
                {questoes.map((_, i) => { const r = respostas.find(x => x.idx === i); return <div key={i} className={r ? (r.acerto ? "ex-step correct" : "ex-step wrong") : "ex-step"} style={{ cursor: "default" }}>{r ? (r.acerto ? "✓" : "✗") : (i + 1)}</div>; })}
              </div>
              <div style={{ display: "flex", gap: ".75rem", flexWrap: "wrap" }}>
                <button onClick={refazerExercicio} className="ex-hdr-btn" style={{ flex: 1, justifyContent: "center", borderRadius: 14, padding: 14, minWidth: 140 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1 4v6h6" /><path d="M23 20v-6h-6" /><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15" /></svg>
                  Refazer exercício
                </button>
                <button onClick={onBack} className="ex-hdr-btn" style={{ flex: 1, justifyContent: "center", borderRadius: 8, padding: 14, minWidth: 140 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 12h18M3 6h18M3 18h18" /></svg>
                  Outro Exercício
                </button>
                <button onClick={onBack} style={{ flex: 1, padding: 14, borderRadius: 8, border: "none", background: "var(--accent)", color: "var(--accent-text)", cursor: "pointer", fontWeight: 600, fontFamily: "inherit", fontSize: ".9rem", boxShadow: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, minWidth: 140 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3" /></svg>
                  Voltar à Plataforma
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
