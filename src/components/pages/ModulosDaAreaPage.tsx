"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../AuthContext";
import AreaIcon from "../AreaIcon";
import ProgressRing from "../ProgressRing";
import type { AreaIconKey } from "@/data/areas";
import type { EstadoDominio } from "@/lib/dominio";
import { Skeleton } from "@/components/Loading";

interface ModuloResumo {
  slug: string;
  nome: string;
  glyph: string;
  totalAulas: number;
  aulasConcluidas: number;
  percentual: number;
  estado: EstadoDominio;
}

interface AreaModulosResponse {
  area: { id: string; titulo: string; icone: AreaIconKey; percentual: number; estado: EstadoDominio };
  modulos: ModuloResumo[];
}

const ACAO_POR_ESTADO: Record<EstadoDominio, string> = {
  dominado: "Revisar",
  andamento: "Continuar",
  nao_iniciado: "Começar",
};

interface Props {
  areaId: string;
}

export default function ModulosDaAreaPage({ areaId }: Props) {
  const router = useRouter();
  const { token } = useAuth();
  const [dados, setDados] = useState<AreaModulosResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let cancelado = false;
    const fetchModulos = async () => {
      setLoading(true);
      setErro(false);
      try {
        const res = await fetch(`/api/areas/${areaId}/modulos`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error("erro-api");
        const data: AreaModulosResponse = await res.json();
        if (!cancelado) setDados(data);
      } catch {
        if (!cancelado) setErro(true);
      } finally {
        if (!cancelado) setLoading(false);
      }
    };
    fetchModulos();
    return () => {
      cancelado = true;
    };
  }, [areaId, token]);

  const handleModuloClick = (modulo: ModuloResumo) => {
    router.push(`/cursos/${modulo.slug}`);
  };

  return (
    <div className="page modulos-area">
      <section style={{ maxWidth: 760, margin: "0 auto" }}>
        <div className="ma-breadcrumb">
          <a onClick={() => router.push("/cursos")} style={{ cursor: "pointer" }}>
            ← Matemática
          </a>
        </div>

        {dados && (
          <div className="ma-header">
            <div className="ma-header-titulo-row">
              <AreaIcon icone={dados.area.icone} size={20} color="var(--accent)" />
              <h1 className="section-title" style={{ fontSize: "1.6rem", margin: 0 }}>{dados.area.titulo}</h1>
            </div>
            <div className="ma-progress-row">
              <span className="ma-progress-label">
                {dados.modulos.length} {dados.modulos.length === 1 ? "módulo" : "módulos"} · {dados.area.percentual}% concluído
              </span>
            </div>
            <div className="progress-bar progress-bar-bg ma-progress-track">
              <div className="progress-fill" style={{ width: `${dados.area.percentual}%`, background: "var(--accent)" }} />
            </div>
          </div>
        )}

        {loading ? (
          <Skeleton variant="cards" label="Carregando módulos" />
        ) : erro || !dados ? (
          <div className="ma-loading">Área não encontrada.</div>
        ) : (
          <div className="ma-modulos-lista">
            {dados.modulos.map((modulo) => (
              <div
                key={modulo.slug}
                className={`ma-modulo-row${modulo.estado === "andamento" ? " ma-modulo-ativo" : ""}`}
                onClick={() => handleModuloClick(modulo)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && handleModuloClick(modulo)}
              >
                <ProgressRing percentual={modulo.percentual} estado={modulo.estado} size={34} />
                <div className="ma-modulo-info">
                  <div className="ma-modulo-titulo">{modulo.nome}</div>
                  <div className="ma-modulo-sub">
                    {modulo.totalAulas} {modulo.totalAulas === 1 ? "aula" : "aulas"}
                    {modulo.estado === "andamento" ? ` · ${modulo.percentual}%` : ""}
                  </div>
                </div>
                <div className="ma-modulo-acao">{ACAO_POR_ESTADO[modulo.estado]}</div>
                <svg className="ma-modulo-seta" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="9 6 15 12 9 18" />
                </svg>
              </div>
            ))}
          </div>
        )}
      </section>

      <style>{`
        .ma-breadcrumb {
          font-size: .82rem;
          color: var(--text-dim);
          margin-bottom: 1rem;
        }
        .ma-breadcrumb a:hover { color: var(--accent); }
        .ma-header { margin-bottom: 1.5rem; }
        .ma-header-titulo-row {
          display: flex;
          align-items: center;
          gap: .6rem;
          margin-bottom: .6rem;
        }
        .ma-progress-row {
          font-size: .8rem;
          color: var(--text-dim);
          margin-bottom: .5rem;
        }
        .ma-progress-track { height: 5px; }
        .ma-loading {
          padding: 3rem 1.5rem;
          text-align: center;
          background: var(--surface);
          border: 1px dashed var(--border);
          border-radius: 10px;
          color: var(--text-dim);
        }
        .ma-modulos-lista {
          display: flex;
          flex-direction: column;
          gap: .5rem;
          padding-bottom: 2rem;
        }
        .ma-modulo-row {
          display: flex;
          align-items: center;
          gap: .8rem;
          padding: .85rem 1rem;
          border-radius: 13px;
          background: var(--surface);
          border: 1px solid transparent;
          cursor: pointer;
          transition: border-color .15s;
        }
        .ma-modulo-row:hover {
          border-color: var(--accent);
        }
        .ma-modulo-ativo {
          border-color: var(--accent);
        }
        .ma-modulo-info { flex: 1; min-width: 0; }
        .ma-modulo-titulo {
          font-size: .92rem;
          font-weight: 600;
          color: var(--text);
        }
        .ma-modulo-sub {
          font-size: .75rem;
          color: var(--text-dim);
          margin-top: 2px;
        }
        .ma-modulo-acao {
          flex-shrink: 0;
          padding: .5rem 1rem;
          border-radius: 9px;
          border: 1px solid var(--border);
          color: var(--text);
          font-size: .78rem;
          font-weight: 600;
          white-space: nowrap;
        }

        .ma-modulo-seta {
          flex-shrink: 0;
          display: none;
        }

        @media (max-width: 767px) {
          .ma-modulo-acao { display: none; }
          .ma-modulo-seta { display: block; }
        }
      `}</style>
    </div>
  );
}
