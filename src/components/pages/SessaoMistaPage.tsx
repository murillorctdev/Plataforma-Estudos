"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../AuthContext";
import MathText from "../MathText";
import { IconSearch } from "@tabler/icons-react";

interface QuestaoMista {
  exercicioId: string;
  questaoIndex: number;
  enunciado: string;
  alternativas: Record<string, string>;
  imagem?: string;
  /** Revisão do plano: banca da questão ("FUVEST", "ENEM", "sem banca"...). */
  banca?: string;
}

interface RespostaDada {
  acerto: boolean;
}

interface Props {
  areaId: string;
  /** Rota de "voltar" — default é a tela "Questões da área". Simulado
   * personalizado (que sorteia de TODAS as áreas) usa "/exercicios/simulados". */
  voltarHref?: string;
  /** Dia de revisão/correção do Plano de Estudos (key do item): as questões vêm do plano. */
  revisaoKey?: string;
  /** Caderno de erros: query string da sessão ("area=...&n=12" ou "exercicioId=...&q=3"). */
  cadernoQuery?: string;
}

/**
 * "Sessão de prática mista": sorteia N questões dentre TODOS os tópicos de
 * uma área e resolve uma a uma. Cada resposta ainda passa pelo mesmo
 * `/api/exercicios/[id]/responder` de sempre — conta pro % de acerto real
 * do tópico de origem, não é um modo "à parte".
 */
export default function SessaoMistaPage({ areaId, voltarHref, revisaoKey, cadernoQuery }: Props) {
  const doCaderno = cadernoQuery !== undefined;
  const router = useRouter();
  const { token, isInitialized } = useAuth();
  const backHref = voltarHref || (doCaderno ? "/exercicios/caderno" : revisaoKey ? "/cursos/plano" : `/exercicios/areas/${areaId}`);

  const [areaTitulo, setAreaTitulo] = useState("");
  const [questoes, setQuestoes] = useState<QuestaoMista[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(false);
  const [soPremium, setSoPremium] = useState(false);
  const [aviso, setAviso] = useState("");

  const [idx, setIdx] = useState(0);
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [respostaCorreta, setRespostaCorreta] = useState<string | null>(null);
  const [verificando, setVerificando] = useState(false);
  const [respostas, setRespostas] = useState<RespostaDada[]>([]);
  const [finalizado, setFinalizado] = useState(false);

  useEffect(() => {
    if (!isInitialized) return;
    let cancelado = false;
    const carregar = async () => {
      setLoading(true);
      setErro(false);
      try {
        const url = doCaderno
          ? `/api/exercicios/caderno/sessao?${cadernoQuery}`
          : revisaoKey
          ? `/api/plano/revisao?key=${encodeURIComponent(revisaoKey)}`
          : `/api/exercicios/sessao-mista/${areaId}?n=10`;
        const res = await fetch(url, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error("erro-api");
        const data = await res.json();
        if (cancelado) return;
        setAviso(data.aviso || "");
        if (!data.questoes || data.questoes.length === 0) {
          setSoPremium((data.exerciciosPremiumBloqueados || 0) > 0);
          setErro(true);
        } else {
          setAreaTitulo(data.area?.titulo || "");
          setQuestoes(data.questoes);
        }
      } catch {
        if (!cancelado) setErro(true);
      } finally {
        if (!cancelado) setLoading(false);
      }
    };
    carregar();
    return () => {
      cancelado = true;
    };
  }, [areaId, revisaoKey, cadernoQuery, doCaderno, token, isInitialized]);

  const qAtiva = questoes[idx];
  const showFeedback = respostaCorreta !== null;

  const handleVerificar = async () => {
    if (!selecionada || !qAtiva) return;
    setVerificando(true);
    try {
      const res = await fetch(`/api/exercicios/${qAtiva.exercicioId}/responder`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ questaoIndex: qAtiva.questaoIndex, alternativa: selecionada }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setRespostaCorreta(data.respostaCorreta);
      setRespostas((prev) => [...prev, { acerto: data.acerto }]);
    } catch {
      alert("Erro ao verificar resposta. Tente novamente.");
    } finally {
      setVerificando(false);
    }
  };

  const handleProxima = () => {
    if (idx < questoes.length - 1) {
      setIdx((i) => i + 1);
      setSelecionada(null);
      setRespostaCorreta(null);
    } else {
      setFinalizado(true);
    }
  };

  if (loading) {
    return <div className="page sm-loading">Sorteando questões...</div>;
  }

  if (erro || questoes.length === 0) {
    return (
      <div className="page">
        <section style={{ maxWidth: 760, margin: "0 auto" }}>
          <div className="sm-vazio">
            <div style={{ color: "var(--text-dim)", marginBottom: ".5rem" }}><IconSearch size={32} stroke={1.5} aria-hidden="true" /></div>
            <h3 style={{ fontSize: "1.1rem", color: "var(--text)", marginBottom: ".3rem" }}>
              {soPremium
                ? "As questões desta área são exclusivas do Premium"
                : aviso || (doCaderno ? "Seu caderno de erros está vazio" : revisaoKey ? "Esta revisão ainda não tem questões" : "Ainda não há questões suficientes nesta área")}
            </h3>
            {soPremium && (
              <button className="btn btn-primary" onClick={() => router.push("/planos")} style={{ marginTop: "1rem", marginRight: ".5rem" }}>
                Ver planos
              </button>
            )}
            <button className="btn btn-secondary" onClick={() => router.push(backHref)} style={{ marginTop: "1rem" }}>
              ← Voltar
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (finalizado) {
    const acertos = respostas.filter((r) => r.acerto).length;
    const pct = Math.round((acertos / respostas.length) * 100);
    return (
      <div className="page">
        <section style={{ maxWidth: 760, margin: "0 auto" }}>
          <div className="sm-resultado">
            <div className="sm-resultado-pct">{pct}%</div>
            <h2 style={{ margin: "0.5rem 0" }}>Sessão concluída</h2>
            <p style={{ color: "var(--text-dim)", marginBottom: "1.5rem" }}>
              {acertos} de {respostas.length} {revisaoKey || doCaderno ? "questões" : "questões mistas de"} {revisaoKey || doCaderno ? `· ${areaTitulo}` : areaTitulo}
            </p>
            <div style={{ display: "flex", gap: ".75rem", justifyContent: "center" }}>
              {revisaoKey || doCaderno ? (
                <button className="btn btn-primary" onClick={() => router.push(backHref)}>
                  {doCaderno ? "Voltar ao caderno" : "Voltar ao plano"}
                </button>
              ) : (
                <>
                  <button className="btn btn-secondary" onClick={() => router.push(backHref)}>
                    Voltar para {areaTitulo}
                  </button>
                  <button className="btn btn-primary" onClick={() => window.location.reload()}>
                    Praticar mais 10
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page sessao-mista">
      <section style={{ maxWidth: 760, margin: "0 auto" }}>
        <div className="sm-header">
          <a onClick={() => router.push(backHref)} style={{ cursor: "pointer" }}>
            ← {doCaderno ? "Caderno de erros" : revisaoKey ? "Plano de estudos" : areaTitulo}
          </a>
          <span className="sm-header-contador">
            Questão {idx + 1} de {questoes.length}
          </span>
        </div>

        <div className="progress-bar progress-bar-bg sm-progress-track">
          <div className="progress-fill" style={{ width: `${(idx / questoes.length) * 100}%`, background: "var(--accent)" }} />
        </div>

        <div className="sm-card">
          {qAtiva.banca && <span className="sm-banca">{qAtiva.banca === "sem banca" ? "Sem banca" : qAtiva.banca}</span>}
          <div className="sm-enunciado">
            <MathText>{qAtiva.enunciado}</MathText>
            {qAtiva.imagem && (
              <div style={{ marginTop: "1.5rem", textAlign: "center" }}>
                <img src={qAtiva.imagem} alt="Figura da questão" style={{ maxWidth: "100%", maxHeight: "none", borderRadius: 10, border: "1px solid var(--border)" }} />
              </div>
            )}
          </div>

          <div className="sm-alternativas">
            {(["A", "B", "C", "D", "E"] as const).map((letter) => {
              if (!qAtiva.alternativas[letter]) return null;
              const isSel = selecionada === letter;
              const isCorr = respostaCorreta === letter;
              let cls = "sm-alt-btn";
              if (showFeedback) {
                if (isCorr) cls += " sm-alt-correct";
                else if (isSel) cls += " sm-alt-wrong";
              } else if (isSel) {
                cls += " sm-alt-selected";
              }
              return (
                <button key={letter} className={cls} aria-pressed={isSel} disabled={showFeedback} onClick={() => setSelecionada(letter)}>
                  <span className="sm-alt-circle">{letter}</span>
                  <span className="sm-alt-texto">{qAtiva.alternativas[letter] !== letter && <MathText>{qAtiva.alternativas[letter]}</MathText>}</span>
                  {showFeedback && isCorr && <span className="sm-alt-mark sm-alt-mark-correct">✓</span>}
                  {showFeedback && isSel && !isCorr && <span className="sm-alt-mark sm-alt-mark-wrong">✗</span>}
                </button>
              );
            })}
          </div>

          <div className="sm-acoes">
            {!showFeedback ? (
              <button className="btn btn-primary" disabled={!selecionada || verificando} onClick={handleVerificar}>
                {verificando ? "Verificando..." : "Verificar resposta"}
              </button>
            ) : (
              <button className="btn btn-primary" onClick={handleProxima}>
                {idx < questoes.length - 1 ? "Próxima questão →" : "Ver resultado →"}
              </button>
            )}
          </div>
        </div>
      </section>

      <style>{`
        .sm-loading { padding: 4rem 1.5rem; text-align: center; color: var(--text-dim); }
        .sm-vazio, .sm-resultado {
          padding: 3rem 1.5rem;
          text-align: center;
          background: var(--surface);
          border: 1px dashed var(--border);
          border-radius: 10px;
          color: var(--text-dim);
        }
        .sm-resultado-pct {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 2.5rem;
          font-weight: 700;
          color: var(--accent);
        }
        .sm-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: .85rem;
          color: var(--text-dim);
          margin-bottom: .75rem;
        }
        .sm-header a:hover { color: var(--accent); }
        .sm-header-contador { font-family: 'IBM Plex Mono', monospace; }
        .sm-progress-track { height: 5px; margin-bottom: 1.5rem; }
        .sm-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 14px;
          padding: 1.75rem;
        }
        .sm-banca {
          display: inline-block;
          margin-bottom: .8rem;
          padding: 3px 9px;
          border-radius: 6px;
          font-family: 'IBM Plex Mono', monospace;
          font-size: .75rem;
          font-weight: 600;
          color: var(--accent);
          background: color-mix(in srgb, var(--accent) 12%, transparent);
        }
        .sm-enunciado {
          font-size: 1.05rem;
          line-height: 1.7;
          color: var(--text);
          margin-bottom: 1.5rem;
        }
        .sm-alternativas {
          display: flex;
          flex-direction: column;
          gap: .6rem;
        }
        .sm-alt-btn {
          display: flex;
          align-items: flex-start;
          gap: .8rem;
          width: 100%;
          text-align: left;
          padding: .8rem 1rem;
          border-radius: 10px;
          border: 1px solid var(--border);
          background: var(--bg3);
          color: var(--text);
          cursor: pointer;
          font-family: inherit;
          font-size: .92rem;
          transition: border-color .15s;
        }
        .sm-alt-btn:disabled { cursor: default; }
        .sm-alt-selected { border-color: var(--accent); }
        .sm-alt-correct { border-color: var(--green); background: color-mix(in srgb, var(--green) 10%, var(--bg3)); }
        .sm-alt-wrong { border-color: var(--red); background: color-mix(in srgb, var(--red) 10%, var(--bg3)); }
        .sm-alt-circle {
          flex-shrink: 0;
          width: 26px;
          height: 26px;
          border-radius: 50%;
          border: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: .78rem;
          font-weight: 700;
        }
        .sm-alt-texto { flex: 1; min-width: 0; line-height: 1.6; padding-top: 1px; }
        .sm-alt-mark { font-weight: 600; font-size: 1.05rem; }
        .sm-alt-mark-correct { color: var(--green); }
        .sm-alt-mark-wrong { color: var(--red); }
        .sm-acoes { margin-top: 1.5rem; display: flex; justify-content: flex-end; }
      `}</style>
    </div>
  );
}
