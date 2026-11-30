"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../AuthContext";
import AreaIcon from "../AreaIcon";
import DesempenhoRing from "../DesempenhoRing";
import type { AreaIconKey } from "@/data/areas";
import type { FaixaDesempenho } from "@/lib/desempenho";
import { IconSparkles } from "@tabler/icons-react";
import { Skeleton } from "@/components/Loading";

interface TopicoResumo {
  slug: string;
  nome: string;
  glyph: string;
  questoesRespondidas: number;
  acertos: number;
  percentual: number;
  faixa: FaixaDesempenho;
  totalQuestoesDisponiveis: number;
  percentualFeito: number;
}

interface AreaQuestoesResponse {
  area: {
    id: string;
    titulo: string;
    icone: AreaIconKey;
    percentual: number;
    questoesRespondidas: number;
    faixa: FaixaDesempenho;
  };
  topicos: TopicoResumo[];
}

interface Props {
  areaId: string;
}

export default function QuestoesDaAreaPage({ areaId }: Props) {
  const router = useRouter();
  const { token } = useAuth();
  const [dados, setDados] = useState<AreaQuestoesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let cancelado = false;
    const fetchTopicos = async () => {
      setLoading(true);
      setErro(false);
      try {
        const res = await fetch(`/api/desempenho/areas/${areaId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error("erro-api");
        const data: AreaQuestoesResponse = await res.json();
        if (!cancelado) setDados(data);
      } catch {
        if (!cancelado) setErro(true);
      } finally {
        if (!cancelado) setLoading(false);
      }
    };
    fetchTopicos();
    return () => {
      cancelado = true;
    };
  }, [areaId, token]);

  const handleTopicoClick = (topico: TopicoResumo) => {
    router.push(`/exercicios/${topico.slug}`);
  };

  return (
    <div className="page questoes-area">
      <section style={{ maxWidth: 760, margin: "0 auto" }}>
        <div className="qa-breadcrumb">
          <a onClick={() => router.push("/exercicios")} style={{ cursor: "pointer" }}>
            ← Questões &amp; Simulados
          </a>
        </div>

        {dados && (
          <div className="qa-header">
            <div className="qa-header-titulo-row">
              <AreaIcon icone={dados.area.icone} size={20} color="var(--accent)" />
              <h1 className="section-title" style={{ fontSize: "1.6rem", margin: 0 }}>{dados.area.titulo}</h1>
            </div>
            <div className="qa-progress-row">
              {dados.area.questoesRespondidas > 0
                ? `${dados.area.questoesRespondidas} de ${dados.topicos.reduce((s, t) => s + t.totalQuestoesDisponiveis, 0)} questões feitas · ${dados.area.percentual}% de acerto`
                : `${dados.topicos.reduce((s, t) => s + t.totalQuestoesDisponiveis, 0)} questões disponíveis · nenhuma feita ainda`}
            </div>
          </div>
        )}

        {loading ? (
          <Skeleton variant="rows" count={6} label="Carregando questões da área" />
        ) : erro || !dados ? (
          <div className="qa-loading">Área não encontrada.</div>
        ) : (
          <>
            <div className="qa-topicos-lista">
              {dados.topicos.map((topico) => (
                <div
                  key={topico.slug}
                  className="qa-topico-row"
                  onClick={() => handleTopicoClick(topico)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && handleTopicoClick(topico)}
                >
                  <DesempenhoRing feitas={topico.questoesRespondidas} total={topico.totalQuestoesDisponiveis} size={34} />
                  <div className="qa-topico-info">
                    <div className="qa-topico-titulo">{topico.nome}</div>
                    <div className="qa-topico-sub">
                      {topico.questoesRespondidas > 0
                        ? `${topico.questoesRespondidas} de ${topico.totalQuestoesDisponiveis} questões · ${topico.percentual}% de acerto`
                        : topico.totalQuestoesDisponiveis > 0
                        ? `${topico.totalQuestoesDisponiveis} questões disponíveis`
                        : "sem questões cadastradas ainda"}
                    </div>
                  </div>
                  <div className="qa-topico-acao">
                    {topico.questoesRespondidas > 0 ? "Praticar" : "Começar"}
                  </div>
                  <svg className="qa-topico-seta" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="9 6 15 12 9 18" />
                  </svg>
                </div>
              ))}
            </div>

            <div
              className="qa-mista-cta"
              onClick={() => router.push(`/exercicios/areas/${areaId}/sessao-mista`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && router.push(`/exercicios/areas/${areaId}/sessao-mista`)}
            >
              <IconSparkles size={20} stroke={1.8} />
              <span>Praticar 10 questões mistas de {dados.area.titulo}</span>
            </div>
          </>
        )}
      </section>

      <style>{`
        .qa-breadcrumb {
          font-size: .82rem;
          color: var(--text-dim);
          margin-bottom: 1rem;
        }
        .qa-breadcrumb a:hover { color: var(--accent); }
        .qa-header { margin-bottom: 1.5rem; }
        .qa-header-titulo-row {
          display: flex;
          align-items: center;
          gap: .6rem;
          margin-bottom: .5rem;
        }
        .qa-progress-row {
          font-size: .82rem;
          color: var(--text-dim);
        }
        .qa-loading {
          padding: 3rem 1.5rem;
          text-align: center;
          background: var(--surface);
          border: 1px dashed var(--border);
          border-radius: 10px;
          color: var(--text-dim);
        }
        .qa-topicos-lista {
          display: flex;
          flex-direction: column;
          gap: .5rem;
          margin-bottom: 1.25rem;
        }
        .qa-topico-row {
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
        .qa-topico-row:hover { border-color: var(--accent); }
        .qa-topico-info { flex: 1; min-width: 0; }
        .qa-topico-titulo {
          font-size: .92rem;
          font-weight: 600;
          color: var(--text);
        }
        .qa-topico-sub {
          font-size: .75rem;
          color: var(--text-dim);
          margin-top: 2px;
        }
        .qa-topico-acao {
          flex-shrink: 0;
          padding: .5rem 1rem;
          border-radius: 9px;
          border: 1px solid var(--border);
          color: var(--text);
          font-size: .78rem;
          font-weight: 600;
          white-space: nowrap;
        }
        .qa-topico-seta { flex-shrink: 0; display: none; }

        .qa-mista-cta {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: .6rem;
          padding: 1rem 1.1rem;
          border-radius: 14px;
          background: color-mix(in srgb, var(--accent) 10%, var(--surface));
          border: 1px dashed var(--accent);
          color: var(--accent);
          font-size: .9rem;
          font-weight: 700;
          cursor: pointer;
          margin-bottom: 2rem;
          text-align: center;
        }
        .qa-mista-cta:hover { background: color-mix(in srgb, var(--accent) 16%, var(--surface)); }

        @media (max-width: 767px) {
          .qa-topico-acao { display: none; }
          .qa-topico-seta { display: block; }
        }
      `}</style>
    </div>
  );
}
