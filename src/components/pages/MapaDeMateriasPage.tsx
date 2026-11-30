"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../AuthContext";
import AreaIcon from "../AreaIcon";
import ProgressRing from "../ProgressRing";
import PlanoCard from "../plano/PlanoCard";
import type { AreaIconKey } from "@/data/areas";
import type { EstadoDominio } from "@/lib/dominio";
import { ESTADO_LABEL } from "@/lib/dominio";
import { Skeleton } from "@/components/Loading";

interface AreaResumo {
  id: string;
  titulo: string;
  icone: AreaIconKey;
  nota?: string;
  moduloCount: number;
  percentual: number;
  estado: EstadoDominio;
}

interface MapaResponse {
  areas: AreaResumo[];
  progresso: { aulasConcluidas: number; totalAulas: number };
}

const ACAO_POR_ESTADO: Record<EstadoDominio, string> = {
  dominado: "Revisar",
  andamento: "Continuar",
  nao_iniciado: "Começar",
};

export default function MapaDeMateriasPage() {
  const router = useRouter();
  const { token } = useAuth();
  const [dados, setDados] = useState<MapaResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [areasDaSemana, setAreasDaSemana] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelado = false;
    const fetchAreas = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/areas", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error("erro-api");
        const data: MapaResponse = await res.json();
        if (!cancelado) setDados(data);
      } catch {
        if (!cancelado) setDados(null);
      } finally {
        if (!cancelado) setLoading(false);
      }
    };
    fetchAreas();
    return () => {
      cancelado = true;
    };
  }, [token]);

  const pctGeral = dados && dados.progresso.totalAulas > 0
    ? Math.round((dados.progresso.aulasConcluidas / dados.progresso.totalAulas) * 100)
    : 0;

  return (
    <div className="page mapa-materias">
      <section style={{ maxWidth: 760, margin: "0 auto" }}>
        <div className="mm-header">
          <div className="section-tag">Trilha completa · ENEM &amp; concursos</div>
          <h1 className="section-title" style={{ fontSize: "2rem", margin: "0.2rem 0 0.8rem" }}>
            Mapa de matérias
          </h1>
          <div className="mm-progress-row">
            <div className="progress-bar progress-bar-bg mm-progress-track">
              <div className="progress-fill" style={{ width: `${pctGeral}%`, background: "var(--accent)" }} />
            </div>
            <span className="mm-progress-label">
              {dados?.progresso.aulasConcluidas ?? 0}/{dados?.progresso.totalAulas ?? 0} aulas
            </span>
          </div>
        </div>

        <PlanoCard onAreasDaSemana={setAreasDaSemana} />

        {loading ? (
          <Skeleton variant="cards" label="Carregando mapa de matérias" />
        ) : !dados || dados.areas.length === 0 ? (
          <div className="mm-loading">Não foi possível carregar as áreas no momento.</div>
        ) : (
          <div className="mm-areas-lista">
            {dados.areas.map((area) => (
              <div
                key={area.id}
                className={`mm-area-row${area.estado === "andamento" ? " mm-area-row-ativa" : ""}`}
                onClick={() => router.push(`/cursos/areas/${area.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && router.push(`/cursos/areas/${area.id}`)}
              >
                <div className="mm-area-icone" data-estado={area.estado}>
                  <AreaIcon icone={area.icone} color={area.estado === "andamento" ? "var(--accent)" : area.estado === "dominado" ? "var(--green)" : "var(--text-dim)"} />
                </div>
                <div className="mm-area-info">
                  <div className="mm-area-titulo">
                    {area.titulo}
                    {area.nota && <span className="mm-area-nota">{area.nota}</span>}
                    {areasDaSemana.has(area.id) && <span className="mm-area-plano">nesta semana</span>}
                  </div>
                  <div className="mm-area-sub" style={{ color: area.estado === "andamento" ? "var(--accent)" : area.estado === "dominado" ? "var(--green)" : "var(--text-dim)" }}>
                    {area.moduloCount} {area.moduloCount === 1 ? "módulo" : "módulos"} · {ESTADO_LABEL[area.estado]}
                  </div>
                </div>
                <ProgressRing percentual={area.percentual} estado={area.estado} size={40} />
                <div className="mm-area-acao">{ACAO_POR_ESTADO[area.estado]}</div>
                <svg className="mm-area-seta" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="9 6 15 12 9 18" />
                </svg>
              </div>
            ))}
          </div>
        )}
      </section>

      <style>{`
        .mm-header { margin-bottom: 1.5rem; }
        .mm-progress-row {
          display: flex;
          align-items: center;
          gap: .75rem;
        }
        .mm-progress-track { flex: 1; height: 6px; }
        .mm-progress-label {
          font-size: .8rem;
          color: var(--text-dim);
          flex-shrink: 0;
          white-space: nowrap;
        }
        .mm-loading {
          padding: 3rem 1.5rem;
          text-align: center;
          background: var(--surface);
          border: 1px dashed var(--border);
          border-radius: 10px;
          color: var(--text-dim);
        }
        .mm-areas-lista {
          display: flex;
          flex-direction: column;
          gap: .65rem;
          padding-bottom: 2rem;
        }
        .mm-area-row {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem 1.1rem;
          border-radius: 14px;
          background: var(--surface);
          border: 1px solid var(--border);
          cursor: pointer;
          transition: border-color .15s, background .15s;
        }
        .mm-area-row:hover {
          border-color: var(--accent);
        }
        .mm-area-row-ativa {
          border-color: var(--accent);
        }
        .mm-area-icone {
          width: 46px;
          height: 46px;
          flex-shrink: 0;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg3);
        }
        .mm-area-icone[data-estado="andamento"] {
          background: color-mix(in srgb, var(--accent) 16%, transparent);
        }
        .mm-area-icone[data-estado="dominado"] {
          background: color-mix(in srgb, var(--green) 14%, transparent);
        }
        .mm-area-info {
          flex: 1;
          min-width: 0;
        }
        .mm-area-titulo {
          font-size: 1rem;
          font-weight: 700;
          color: var(--text);
        }
        .mm-area-nota {
          font-size: .75rem;
          font-weight: 700;
          color: var(--blue);
          background: color-mix(in srgb, var(--blue) 14%, transparent);
          border: 1px solid color-mix(in srgb, var(--blue) 45%, transparent);
          border-radius: 6px;
          padding: 2px 8px;
          margin-left: 8px;
          vertical-align: 2px;
          white-space: nowrap;
        }
        .mm-area-plano {
          font-size: .75rem;
          font-weight: 600;
          color: var(--accent);
          background: color-mix(in srgb, var(--accent) 12%, transparent);
          border-radius: 5px;
          padding: 1px 6px;
          margin-left: 8px;
          vertical-align: 2px;
        }
        .mm-area-sub {
          font-size: .78rem;
          margin-top: 2px;
        }
        .mm-area-acao {
          flex-shrink: 0;
          padding: .55rem 1.1rem;
          border-radius: 9px;
          border: 1px solid var(--border);
          color: var(--text);
          font-size: .82rem;
          font-weight: 600;
          white-space: nowrap;
        }

        .mm-area-seta {
          flex-shrink: 0;
          display: none;
        }

        @media (max-width: 767px) {
          .mm-area-acao { display: none; }
          .mm-area-seta { display: block; }
        }
      `}</style>
    </div>
  );
}
