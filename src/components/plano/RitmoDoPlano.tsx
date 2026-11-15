"use client";

import { useMemo, useState } from "react";
import { DIA_LONGO, diaDaSemana, duracao, fmtDia, moverItens, type PlanoUI } from "./util";
import { calcularRitmo, planejarRedistribuicao } from "./ritmo";

interface Props {
  plano: PlanoUI;
  hoje: string;
  token: string | null;
  onAtualizar: () => Promise<void>;
  /** Avisa a tela (com opção de desfazer) depois de replanejar. */
  onReplanejado: (texto: string, desfazer: { keys: string[]; para: string }[]) => void;
}

const mono = { fontFamily: "'IBM Plex Mono', monospace" } as const;

export default function RitmoDoPlano({ plano, hoje, token, onAtualizar, onReplanejado }: Props) {
  const [aberto, setAberto] = useState(false);
  const [aplicando, setAplicando] = useState(false);
  const [erro, setErro] = useState("");

  const itens = useMemo(() => plano.semanas.flatMap((s) => s.itens), [plano]);
  const ritmo = useMemo(() => calcularRitmo(itens, hoje), [itens, hoje]);
  const redistribuicao = useMemo(
    () => planejarRedistribuicao(ritmo.pendentes, hoje, plano.dataProva, plano.diasSemana),
    [ritmo.pendentes, hoje, plano.dataProva, plano.diasSemana],
  );

  if (ritmo.total === 0) return null;

  const atrasado = ritmo.pendentes.length > 0;
  const adiantado = !atrasado && ritmo.pctFeito > ritmo.pctEsperado;
  const status = atrasado
    ? { texto: ritmo.diasAtrasados === 1 ? "1 dia atrás do cronograma" : `${ritmo.diasAtrasados} dias atrás do cronograma`, cor: "var(--accent)", fundo: "color-mix(in srgb, var(--accent) 18%, transparent)" }
    : adiantado
    ? { texto: "Adiantado no cronograma", cor: "var(--green)", fundo: "color-mix(in srgb, var(--green) 16%, transparent)" }
    : { texto: "No ritmo", cor: "var(--green)", fundo: "color-mix(in srgb, var(--green) 16%, transparent)" };

  const aplicar = async () => {
    if (!token || !redistribuicao) return;
    setAplicando(true);
    setErro("");
    const e = await moverItens(token, redistribuicao.movimentos);
    setAplicando(false);
    if (e) { setErro(e); return; }
    await onAtualizar();
    setAberto(false);
    onReplanejado("Atrasos replanejados pelos próximos dias de estudo.", redistribuicao.desfazer);
  };

  const rotuloDia = (d: string) => `${DIA_LONGO[diaDaSemana(d)][0].toUpperCase()}${DIA_LONGO[diaDaSemana(d)].slice(1)}, ${fmtDia(d)}`;

  return (
    <>
      <section className="pl-ritmo" aria-label="Seu ritmo até a prova">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h2 style={{ margin: 0, flex: 1, fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: "1.02rem", color: "var(--text)" }}>Seu ritmo até a prova</h2>
          <span style={{ fontSize: ".74rem", fontWeight: 600, color: status.cor, background: status.fundo, padding: "4px 10px", borderRadius: 20 }}>{status.texto}</span>
        </div>

        <div style={{ position: "relative", height: 10, borderRadius: 6, background: "var(--border)", marginTop: 14 }} role="img" aria-label={`${ritmo.pctFeito}% concluído; o esperado até hoje é ${ritmo.pctEsperado}%`}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${ritmo.pctFeito}%`, background: "var(--accent)", borderRadius: 6 }} />
          {ritmo.pctEsperado > 0 && <div style={{ position: "absolute", left: `${ritmo.pctEsperado}%`, top: -4, bottom: -4, width: 2, background: "var(--text)" }} />}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: ".76rem", color: "var(--text-dim)", marginTop: 8 }}>
          <span><b style={{ color: "var(--accent)" }}>{ritmo.pctFeito}%</b> concluído</span>
          {ritmo.pctEsperado > 0 && <span>Marca branca: onde você deveria estar hoje (<b style={{ color: "var(--text)" }}>{ritmo.pctEsperado}%</b>)</span>}
        </div>

        {atrasado && (
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border)", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ flex: "1 1 260px", fontSize: ".86rem", color: "var(--text-dim)", lineHeight: 1.5 }}>
              Você tem <b style={{ color: "var(--text)" }}>{ritmo.pendentes.length} {ritmo.pendentes.length === 1 ? "item pendente" : "itens pendentes"}</b> de dias que já passaram.
              Dá para espalhar pelos próximos dias, sem mexer na data da prova.
            </span>
            {redistribuicao ? (
              <button className="pl-ghost" id="replanejar-atrasos" onClick={() => setAberto(true)}>Replanejar atrasos</button>
            ) : (
              <span style={{ fontSize: ".78rem", color: "var(--text-dim)" }}>Não há dias de estudo livres antes da prova.</span>
            )}
          </div>
        )}
      </section>

      {aberto && redistribuicao && (
        <div role="dialog" aria-modal="true" aria-label="Replanejar atrasos" className="pl-ritmo-fundo" onClick={() => !aplicando && setAberto(false)}>
          <div className="pl-ritmo-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.15rem", color: "var(--text)" }}>Replanejar meus atrasos</h3>
            <p style={{ margin: "8px 0 14px", fontSize: ".88rem", color: "var(--text-dim)", lineHeight: 1.6 }}>
              {ritmo.pendentes.length} {ritmo.pendentes.length === 1 ? "item passa" : "itens passam"} para os próximos dias de estudo. A data da prova e o que você já fez não mudam.
            </p>
            <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10, maxHeight: 260, overflowY: "auto" }}>
              <div style={{ ...mono, fontSize: ".6rem", letterSpacing: ".1em", textTransform: "uppercase", color: "var(--text-dim)" }}>Como ficaria</div>
              {redistribuicao.dias.map((d) => (
                <div key={d.dia} style={{ display: "flex", gap: 12, fontSize: ".84rem", alignItems: "baseline" }}>
                  <span style={{ minWidth: 110, fontWeight: 600, color: "var(--text)" }}>{rotuloDia(d.dia)}</span>
                  <span style={{ flex: 1, color: "var(--text-dim)" }}>
                    + {d.itens} {d.itens === 1 ? "item" : "itens"}: {d.temas.slice(0, 2).join("; ")}{d.temas.length > 2 ? ` e mais ${d.temas.length - 2}` : ""}
                  </span>
                  <span style={{ ...mono, fontSize: ".7rem", color: "var(--text-dim)", whiteSpace: "nowrap" }}>+{duracao(d.minutos)}</span>
                </div>
              ))}
            </div>
            {erro && <div role="alert" style={{ marginTop: 10, fontSize: ".82rem", color: "var(--red)" }}>{erro}</div>}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16, flexWrap: "wrap" }}>
              <button className="pl-ghost" disabled={aplicando} onClick={() => setAberto(false)}>Agora não</button>
              <button className="pl-cta" disabled={aplicando} onClick={aplicar}>{aplicando ? "Replanejando..." : "Replanejar meus atrasos"}</button>
            </div>
            <div style={{ marginTop: 10, fontSize: ".74rem", color: "var(--text-dim)" }}>Dá para desfazer logo depois.</div>
          </div>
        </div>
      )}
    </>
  );
}
