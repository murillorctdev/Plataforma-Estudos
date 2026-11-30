"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../AuthContext";
import AreaIcon from "../AreaIcon";
import DesempenhoRing from "../DesempenhoRing";
import type { AreaIconKey } from "@/data/areas";
import type { FaixaDesempenho } from "@/lib/desempenho";
import { FAIXA_COR_VAR } from "@/lib/desempenho";
import { IconAlertTriangle, IconClipboardList } from "@tabler/icons-react";
import { Skeleton } from "@/components/Loading";

interface AreaDesempenhoResumo {
  id: string;
  titulo: string;
  icone: AreaIconKey;
  topicoCount: number;
  questoesRespondidas: number;
  percentual: number;
  faixa: FaixaDesempenho;
  totalQuestoes: number;
  percentualFeito: number;
}

interface MapaDesempenhoResponse {
  areas: AreaDesempenhoResumo[];
  areaMaisFracaId: string | null;
  geral: { questoesRespondidas: number; percentual: number; totalQuestoes: number; percentualFeito: number };
}

export default function MapaDeDesempenhoPage() {
  const router = useRouter();
  const { token } = useAuth();
  const [dados, setDados] = useState<MapaDesempenhoResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelado = false;
    const fetchDesempenho = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/desempenho", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error("erro-api");
        const data: MapaDesempenhoResponse = await res.json();
        if (!cancelado) setDados(data);
      } catch {
        if (!cancelado) setDados(null);
      } finally {
        if (!cancelado) setLoading(false);
      }
    };
    fetchDesempenho();
    return () => {
      cancelado = true;
    };
  }, [token]);

  const areaMaisFraca = dados?.areas.find((a) => a.id === dados.areaMaisFracaId) ?? null;

  return (
    <div className="page mapa-desempenho">
      <section style={{ maxWidth: 760, margin: "0 auto" }}>
        <div className="md-header">
          <div className="section-tag">Matemática · questões &amp; simulados</div>
          <h1 className="section-title" style={{ fontSize: "2rem", margin: "0.2rem 0 0.8rem" }}>
            Mapa de desempenho
          </h1>
          <div className="md-progress-row">
            <div className="progress-bar progress-bar-bg md-progress-track">
              <div className="progress-fill" style={{ width: `${dados?.geral.percentualFeito ?? 0}%`, background: "var(--accent)" }} />
            </div>
            <span className="md-progress-label">
              {dados?.geral.questoesRespondidas ?? 0} de {dados?.geral.totalQuestoes ?? 0} questões feitas ({dados?.geral.percentualFeito ?? 0}%)
              {(dados?.geral.questoesRespondidas ?? 0) > 0 && ` · ${dados?.geral.percentual}% de acerto`}
            </span>
          </div>
        </div>

        {loading ? (
          <Skeleton variant="stats" label="Carregando mapa de desempenho" />
        ) : !dados || dados.areas.length === 0 ? (
          <div className="md-loading">Não foi possível carregar o desempenho no momento.</div>
        ) : (
          <>
            {areaMaisFraca && (
              <div
                className="md-reforce-card"
                onClick={() => router.push(`/exercicios/areas/${areaMaisFraca.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && router.push(`/exercicios/areas/${areaMaisFraca.id}`)}
              >
                <IconAlertTriangle size={22} stroke={1.8} className="md-reforce-icon" />
                <div className="md-reforce-info">
                  <div className="md-reforce-titulo">Reforce aqui</div>
                  <div className="md-reforce-sub">
                    {areaMaisFraca.titulo} está com {areaMaisFraca.percentual}% de acerto — sua área mais fraca no momento.
                  </div>
                </div>
                <div className="md-reforce-cta">Praticar →</div>
              </div>
            )}

            <div className="md-areas-lista">
              {dados.areas.map((area) => (
                <div
                  key={area.id}
                  className="md-area-row"
                  onClick={() => router.push(`/exercicios/areas/${area.id}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && router.push(`/exercicios/areas/${area.id}`)}
                >
                  <div className="md-area-icone" data-faixa={area.faixa}>
                    <AreaIcon icone={area.icone} color={FAIXA_COR_VAR[area.faixa]} />
                  </div>
                  <div className="md-area-info">
                    <div className="md-area-titulo">{area.titulo}</div>
                    <div className="md-area-sub">
                      {area.questoesRespondidas > 0
                        ? `${area.questoesRespondidas} de ${area.totalQuestoes} questões · ${area.percentual}% de acerto`
                        : area.totalQuestoes > 0
                        ? `${area.totalQuestoes} questões · nenhuma feita ainda`
                        : `${area.topicoCount} ${area.topicoCount === 1 ? "tópico" : "tópicos"} · sem questões ainda`}
                    </div>
                  </div>
                  <DesempenhoRing feitas={area.questoesRespondidas} total={area.totalQuestoes} size={40} />
                  <svg className="md-area-seta" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="9 6 15 12 9 18" />
                  </svg>
                </div>
              ))}
            </div>

            <div
              className="md-simulados-card"
              onClick={() => router.push("/exercicios/caderno")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && router.push("/exercicios/caderno")}
              style={{ marginBottom: "0.75rem" }}
            >
              <IconClipboardList size={22} stroke={1.8} />
              <div className="md-simulados-info">
                <div className="md-simulados-titulo">Caderno de erros</div>
                <div className="md-simulados-sub">Refaça as questões que você errou até acertar duas vezes seguidas.</div>
              </div>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 6 15 12 9 18" />
              </svg>
            </div>

            <div
              className="md-simulados-card"
              onClick={() => router.push("/exercicios/simulados")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && router.push("/exercicios/simulados")}
            >
              <IconClipboardList size={22} stroke={1.8} />
              <div className="md-simulados-info">
                <div className="md-simulados-titulo">Simulados completos</div>
                <div className="md-simulados-sub">Provas cronometradas misturando todas as áreas de uma vez.</div>
              </div>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 6 15 12 9 18" />
              </svg>
            </div>
          </>
        )}
      </section>

      <style>{`
        .md-header { margin-bottom: 1.5rem; }
        .md-progress-row {
          display: flex;
          align-items: center;
          gap: .75rem;
        }
        .md-progress-track { flex: 1; height: 6px; }
        .md-progress-label {
          font-size: .8rem;
          color: var(--text-dim);
          flex-shrink: 0;
          white-space: nowrap;
        }
        .md-loading {
          padding: 3rem 1.5rem;
          text-align: center;
          background: var(--surface);
          border: 1px dashed var(--border);
          border-radius: 10px;
          color: var(--text-dim);
        }

        .md-reforce-card {
          display: flex;
          align-items: center;
          gap: .9rem;
          padding: 1rem 1.1rem;
          border-radius: 14px;
          background: color-mix(in srgb, var(--fraco) 10%, var(--surface));
          border: 1px solid color-mix(in srgb, var(--fraco) 35%, var(--border));
          cursor: pointer;
          margin-bottom: 1.25rem;
          transition: border-color .15s;
        }
        .md-reforce-card:hover { border-color: var(--fraco); }
        .md-reforce-icon { color: var(--fraco); flex-shrink: 0; }
        .md-reforce-info { flex: 1; min-width: 0; }
        .md-reforce-titulo {
          font-size: .95rem;
          font-weight: 700;
          color: var(--fraco);
        }
        .md-reforce-sub {
          font-size: .8rem;
          color: var(--text-dim);
          margin-top: 2px;
        }
        .md-reforce-cta {
          flex-shrink: 0;
          font-size: .82rem;
          font-weight: 600;
          color: var(--fraco);
          white-space: nowrap;
        }

        .md-areas-lista {
          display: flex;
          flex-direction: column;
          gap: .65rem;
          margin-bottom: 1.25rem;
        }
        .md-area-row {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem 1.1rem;
          border-radius: 14px;
          background: var(--surface);
          border: 1px solid var(--border);
          cursor: pointer;
          transition: border-color .15s;
        }
        .md-area-row:hover { border-color: var(--accent); }
        .md-area-icone {
          width: 46px;
          height: 46px;
          flex-shrink: 0;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg3);
        }
        .md-area-icone[data-faixa="forte"] { background: color-mix(in srgb, var(--green) 14%, transparent); }
        .md-area-icone[data-faixa="medio"] { background: color-mix(in srgb, var(--accent) 16%, transparent); }
        .md-area-icone[data-faixa="fraco"] { background: color-mix(in srgb, var(--fraco) 14%, transparent); }
        .md-area-info { flex: 1; min-width: 0; }
        .md-area-titulo {
          font-size: 1rem;
          font-weight: 700;
          color: var(--text);
        }
        .md-area-sub {
          font-size: .78rem;
          color: var(--text-dim);
          margin-top: 2px;
        }
        .md-area-seta { flex-shrink: 0; display: none; }

        .md-simulados-card {
          display: flex;
          align-items: center;
          gap: .9rem;
          padding: 1rem 1.1rem;
          border-radius: 14px;
          background: var(--surface);
          border: 1px dashed var(--border);
          cursor: pointer;
          margin-bottom: 2rem;
          color: var(--text);
          transition: border-color .15s;
        }
        .md-simulados-card:hover { border-color: var(--accent); }
        .md-simulados-info { flex: 1; min-width: 0; }
        .md-simulados-titulo { font-size: .95rem; font-weight: 700; color: var(--text); }
        .md-simulados-sub { font-size: .8rem; color: var(--text-dim); margin-top: 2px; }

        @media (max-width: 767px) {
          .md-area-seta { display: block; }
        }
      `}</style>
    </div>
  );
}
