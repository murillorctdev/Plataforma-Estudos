"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import { useAuth } from "../AuthContext";
import MathText from "../MathText";

interface ItemCaderno {
  exercicioId: string;
  questaoIndex: number;
  banca: string | null;
  area: string;
  conteudo: string;
  erros: number;
  quando: string;
  trecho: string;
}

interface Dados {
  resumo: { noCaderno: number; recuperadas: number; areaMaisErra: { titulo: string; qtd: number } | null };
  areas: { id: string; titulo: string; qtd: number }[];
  questoes: ItemCaderno[];
  total: number;
  pagina: number;
  paginas: number;
}

interface Detalhe {
  alternativas: Record<string, string>;
  respostaCorreta: string;
  alternativaMarcada: string;
  explicacao: string | null;
}

const mono = { fontFamily: "'IBM Plex Mono', monospace" } as const;

function quandoTexto(iso: string): string {
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (dias <= 0) return "hoje";
  if (dias === 1) return "ontem";
  return `há ${dias} dias`;
}

function CadernoDeErros() {
  const router = useRouter();
  const { token, isInitialized, isLoggedIn } = useAuth();
  const [area, setArea] = useState<string | null>(null);
  const [pagina, setPagina] = useState(1);
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState("");
  const [abertas, setAbertas] = useState<Record<string, Detalhe | "carregando" | "erro">>({});

  const carregar = useCallback(async () => {
    if (!token) return;
    setErro("");
    try {
      const qs = new URLSearchParams({ pagina: String(pagina), ...(area ? { area } : {}) });
      const res = await fetch(`/api/exercicios/caderno?${qs}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error();
      setDados(await res.json());
    } catch {
      setErro("Não foi possível carregar o seu caderno agora. Tente de novo em instantes.");
    }
  }, [token, area, pagina]);

  useEffect(() => { if (isInitialized) carregar(); }, [isInitialized, carregar]);

  const verExplicacao = async (q: ItemCaderno) => {
    const chave = `${q.exercicioId}:${q.questaoIndex}`;
    if (abertas[chave]) {
      setAbertas((a) => { const n = { ...a }; delete n[chave]; return n; });
      return;
    }
    setAbertas((a) => ({ ...a, [chave]: "carregando" }));
    try {
      const res = await fetch(`/api/exercicios/caderno/detalhe?exercicioId=${q.exercicioId}&q=${q.questaoIndex}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error();
      const detalhe: Detalhe = await res.json();
      setAbertas((a) => ({ ...a, [chave]: detalhe }));
    } catch {
      setAbertas((a) => ({ ...a, [chave]: "erro" }));
    }
  };

  const escolherArea = (id: string | null) => { setArea(id); setPagina(1); };

  if (isInitialized && !isLoggedIn) {
    return (
      <div className="page"><section style={{ maxWidth: 760, margin: "0 auto", textAlign: "center", padding: "4rem 1rem" }}>
        <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.6rem" }}>Entre para ver seu caderno de erros</h1>
        <p style={{ color: "var(--text-dim)" }}>O caderno guarda as questões que você errou para você refazer.</p>
        <Link className="btn btn-primary" href="/login">Entrar</Link>
      </section></div>
    );
  }

  const vazio = dados && dados.resumo.noCaderno === 0;

  return (
    <div className="page cdn">
      <style>{`.cdn .btn{padding:.6rem 1.15rem;border-radius:10px;font-size:.84rem;font-weight:600;cursor:pointer;white-space:nowrap}.cdn .btn:disabled{opacity:.45;cursor:not-allowed}`}</style>
      <section style={{ maxWidth: 1080, margin: "0 auto", display: "flex", flexDirection: "column", gap: "1.4rem" }}>
        <div style={{ display: "flex", gap: 16, alignItems: "flex-end", flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 380px" }}>
            <div style={{ ...mono, fontSize: ".62rem", letterSpacing: ".12em", textTransform: "uppercase", color: "var(--accent)" }}>Exercícios · Caderno de erros</div>
            <h1 style={{ margin: "4px 0 6px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "2rem", fontWeight: 700, letterSpacing: "-.02em", color: "var(--text)" }}>Questões que você errou</h1>
            <p style={{ margin: 0, fontSize: ".92rem", color: "var(--text-dim)", maxWidth: "58ch", lineHeight: 1.6 }}>
              Refazer o que errou é o jeito mais rápido de subir a nota. Acertou duas vezes seguidas, a questão sai do caderno sozinha.
            </p>
          </div>
          {dados && dados.resumo.noCaderno > 0 && (
            <button
              className="btn btn-primary"
              onClick={() => router.push(`/exercicios/caderno/sessao?n=12${area ? `&area=${area}` : ""}`)}
            >
              Refazer {Math.min(12, area ? dados.total : dados.resumo.noCaderno)} {Math.min(12, area ? dados.total : dados.resumo.noCaderno) === 1 ? "questão" : "questões"}
            </button>
          )}
        </div>

        {erro && <div role="alert" style={{ color: "var(--red)", fontSize: ".9rem" }}>{erro}</div>}
        {!dados && !erro && <div style={{ color: "var(--text-dim)", padding: "2rem 0" }}>Carregando seu caderno...</div>}

        {dados && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
              {[
                { r: "No caderno agora", v: String(dados.resumo.noCaderno), n: "Questões esperando revisão" },
                { r: "Já recuperadas", v: String(dados.resumo.recuperadas), n: "Erradas antes, acertadas depois" },
                { r: "Área que mais erra", v: dados.resumo.areaMaisErra?.titulo ?? "—", n: dados.resumo.areaMaisErra ? `${dados.resumo.areaMaisErra.qtd} das ${dados.resumo.noCaderno} questões` : "Nenhum erro pendente" },
              ].map((c) => (
                <div key={c.r} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "16px 18px", display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ ...mono, fontSize: ".6rem", letterSpacing: ".1em", textTransform: "uppercase", color: "var(--text-dim)" }}>{c.r}</span>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: c.v.length > 8 ? "1.3rem" : "1.8rem", fontWeight: 700, letterSpacing: "-.02em", color: "var(--text)" }}>{c.v}</span>
                  <span style={{ fontSize: ".76rem", color: "var(--text-dim)" }}>{c.n}</span>
                </div>
              ))}
            </div>

            {vazio ? (
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "2.5rem 1.5rem", textAlign: "center" }}>
                <h2 style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", color: "var(--text)" }}>Seu caderno está vazio</h2>
                <p style={{ color: "var(--text-dim)", margin: "8px 0 18px" }}>
                  {dados.resumo.recuperadas > 0 ? "Você recuperou todas as questões que errou. Continue praticando!" : "Quando você errar uma questão, ela aparece aqui para refazer depois."}
                </p>
                <Link className="btn btn-primary" href="/exercicios">Praticar exercícios</Link>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {[{ id: null as string | null, titulo: "Todas", qtd: dados.resumo.noCaderno }, ...dados.areas].map((a) => {
                    const ativo = area === a.id;
                    return (
                      <button
                        key={a.id ?? "todas"}
                        onClick={() => escolherArea(a.id)}
                        aria-pressed={ativo}
                        style={{ fontSize: ".8rem", fontWeight: 600, padding: "7px 14px", borderRadius: 20, cursor: "pointer", border: `1px solid ${ativo ? "var(--accent)" : "var(--border)"}`, background: ativo ? "color-mix(in srgb, var(--accent) 14%, transparent)" : "transparent", color: ativo ? "var(--text)" : "var(--text-dim)" }}
                      >
                        {a.titulo} <span style={{ ...mono, fontSize: ".7rem", opacity: 0.8 }}>{a.qtd}</span>
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {dados.questoes.map((q) => {
                    const chave = `${q.exercicioId}:${q.questaoIndex}`;
                    const det = abertas[chave];
                    return (
                      <div key={chave} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "18px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
                        <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
                          <div style={{ flex: "1 1 420px", minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                              <span style={{ ...mono, fontSize: ".6rem", letterSpacing: ".08em", textTransform: "uppercase", color: "var(--accent)", background: "color-mix(in srgb, var(--accent) 14%, transparent)", padding: "3px 8px", borderRadius: 6 }}>{q.banca || "Sem banca"}</span>
                              <span style={{ fontSize: ".76rem", color: "var(--text-dim)" }}>{q.area} · {q.conteudo}</span>
                              <span style={{ fontSize: ".72rem", fontWeight: 600, color: "var(--fraco)" }}>{q.erros === 1 ? "Errou 1 vez" : `Errou ${q.erros} vezes`}</span>
                            </div>
                            <div style={{ fontSize: ".92rem", lineHeight: 1.55, color: "var(--text)" }}><MathText>{q.trecho}</MathText></div>
                            <div style={{ fontSize: ".74rem", color: "var(--text-dim)" }}>Último erro: {quandoTexto(q.quando)}</div>
                          </div>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button className="btn btn-secondary" onClick={() => verExplicacao(q)} aria-expanded={!!det}>{det ? "Esconder" : "Ver explicação"}</button>
                            <button className="btn btn-primary" onClick={() => router.push(`/exercicios/caderno/sessao?exercicioId=${q.exercicioId}&q=${q.questaoIndex}`)}>Refazer</button>
                          </div>
                        </div>
                        {det === "carregando" && <div style={{ fontSize: ".84rem", color: "var(--text-dim)" }}>Carregando...</div>}
                        {det === "erro" && <div style={{ fontSize: ".84rem", color: "var(--red)" }}>Não foi possível carregar a explicação.</div>}
                        {det && typeof det === "object" && (
                          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14, display: "flex", flexDirection: "column", gap: 10, fontSize: ".88rem" }}>
                            <div style={{ color: "var(--text-dim)" }}>
                              Você marcou <b style={{ color: "var(--fraco)" }}>{det.alternativaMarcada}</b> · resposta certa: <b style={{ color: "var(--green)" }}>{det.respostaCorreta}</b>
                            </div>
                            <div style={{ color: "var(--text)" }}>
                              <MathText>{det.alternativas?.[det.respostaCorreta] || ""}</MathText>
                            </div>
                            {det.explicacao && <div style={{ color: "var(--text-dim)", lineHeight: 1.6 }}><MathText>{det.explicacao}</MathText></div>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {dados.paginas > 1 && (
                  <div style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "center", fontSize: ".82rem", color: "var(--text-dim)" }}>
                    <button className="btn btn-secondary" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>Anterior</button>
                    <span>Página {pagina} de {dados.paginas}</span>
                    <button className="btn btn-secondary" disabled={pagina >= dados.paginas} onClick={() => setPagina((p) => p + 1)}>Próxima</button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default function CadernoDeErrosPage() {
  return (
    <SiteShell>
      <CadernoDeErros />
    </SiteShell>
  );
}
