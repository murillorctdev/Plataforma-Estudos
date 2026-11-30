"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../AuthContext";
import { IconSparkles, IconLock } from "@tabler/icons-react";
import { Skeleton } from "@/components/Loading";

interface UltimaTentativa {
  acertos: number;
  totalQuestoes: number;
  percentual: number;
  concluidoEm: string;
}

interface SimuladoResumo {
  _id: string;
  titulo: string;
  descricao: string;
  totalQuestoes: number;
  tempoLimiteMinutos: number;
  premium: boolean;
  ultimaTentativa: UltimaTentativa | null;
}

function faixaCor(pct: number): string {
  if (pct < 40) return "var(--fraco)";
  if (pct <= 75) return "var(--accent)";
  return "var(--green)";
}

function formatarData(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  } catch {
    return "";
  }
}

export default function SimuladosPage() {
  const router = useRouter();
  const { token, isPremium, isLoggedIn } = useAuth();
  const [simulados, setSimulados] = useState<SimuladoResumo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelado = false;
    const fetchSimulados = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/simulados", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = await res.json();
        if (!cancelado && Array.isArray(data)) setSimulados(data);
      } catch {
        if (!cancelado) setSimulados([]);
      } finally {
        if (!cancelado) setLoading(false);
      }
    };
    fetchSimulados();
    return () => {
      cancelado = true;
    };
  }, [token]);

  const handleAbrir = (sim: SimuladoResumo) => {
    if (sim.premium && !isPremium) {
      router.push("/planos");
      return;
    }
    router.push(`/exercicios/simulados/${sim._id}`);
  };

  const handleNovoPersonalizado = () => {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    router.push("/exercicios/simulados/personalizado");
  };

  return (
    <div className="page simulados-page">
      <section style={{ maxWidth: 760, margin: "0 auto" }}>
        <div className="sp-breadcrumb">
          <a onClick={() => router.push("/exercicios")} style={{ cursor: "pointer" }}>
            ← Questões &amp; Simulados
          </a>
        </div>

        <div className="sp-header">
          <div className="section-tag">Matemática · provas cronometradas</div>
          <h1 className="section-title" style={{ fontSize: "1.8rem", margin: "0.2rem 0 0" }}>
            Simulados
          </h1>
        </div>

        <div className="sp-novo-cta" onClick={handleNovoPersonalizado} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && handleNovoPersonalizado()}>
          <IconSparkles size={22} stroke={1.8} />
          <div className="sp-novo-info">
            <div className="sp-novo-titulo">Novo simulado personalizado</div>
            <div className="sp-novo-sub">10 questões sorteadas de todas as áreas, na hora.</div>
          </div>
          <div className="sp-novo-cta-btn">Gerar →</div>
        </div>

        {loading ? (
          <Skeleton variant="rows" label="Carregando simulados" />
        ) : simulados.length === 0 ? (
          <div className="sp-loading">Nenhum simulado disponível no momento.</div>
        ) : (
          <div className="sp-lista">
            {simulados.map((sim) => {
              const feito = !!sim.ultimaTentativa;
              const pct = sim.ultimaTentativa?.percentual ?? 0;
              const locked = sim.premium && !isPremium;
              return (
                <div key={sim._id} className="sp-item" onClick={() => handleAbrir(sim)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && handleAbrir(sim)}>
                  <div className="sp-item-ring" style={{ borderColor: feito ? faixaCor(pct) : "var(--border)" }}>
                    {locked ? <IconLock size={16} /> : feito ? `${pct}%` : "–"}
                  </div>
                  <div className="sp-item-info">
                    <div className="sp-item-titulo">{sim.titulo}</div>
                    <div className="sp-item-sub">
                      {sim.totalQuestoes} questões · {sim.tempoLimiteMinutos} min ·{" "}
                      {feito
                        ? `${sim.ultimaTentativa!.acertos}/${sim.ultimaTentativa!.totalQuestoes} acertos · ${formatarData(sim.ultimaTentativa!.concluidoEm)}`
                        : "ainda não feito"}
                    </div>
                  </div>
                  <div className="sp-item-acao">
                    {locked ? "Premium" : feito ? "Ver revisão" : "Iniciar"}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <style>{`
        .sp-breadcrumb { font-size: .82rem; color: var(--text-dim); margin-bottom: 1rem; }
        .sp-breadcrumb a:hover { color: var(--accent); }
        .sp-header { margin-bottom: 1.25rem; }

        .sp-novo-cta {
          display: flex;
          align-items: center;
          gap: .9rem;
          padding: 1.1rem 1.2rem;
          border-radius: 14px;
          background: color-mix(in srgb, var(--accent) 10%, var(--surface));
          border: 1px solid var(--accent);
          cursor: pointer;
          margin-bottom: 1.5rem;
          transition: background .15s;
        }
        .sp-novo-cta:hover { background: color-mix(in srgb, var(--accent) 16%, var(--surface)); }
        .sp-novo-info { flex: 1; min-width: 0; }
        .sp-novo-titulo { font-size: .98rem; font-weight: 700; color: var(--text); }
        .sp-novo-sub { font-size: .8rem; color: var(--text-dim); margin-top: 2px; }
        .sp-novo-cta-btn { flex-shrink: 0; font-weight: 700; color: var(--accent); font-size: .85rem; }

        .sp-loading {
          padding: 3rem 1.5rem;
          text-align: center;
          background: var(--surface);
          border: 1px dashed var(--border);
          border-radius: 10px;
          color: var(--text-dim);
        }

        .sp-lista { display: flex; flex-direction: column; gap: .55rem; padding-bottom: 2rem; }
        .sp-item {
          display: flex;
          align-items: center;
          gap: .9rem;
          padding: .9rem 1.05rem;
          border-radius: 13px;
          background: var(--surface);
          border: 1px solid transparent;
          cursor: pointer;
          transition: border-color .15s;
        }
        .sp-item:hover { border-color: var(--accent); }
        .sp-item-ring {
          flex-shrink: 0;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: 2px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: .72rem;
          font-weight: 700;
          color: var(--text);
        }
        .sp-item-info { flex: 1; min-width: 0; }
        .sp-item-titulo { font-size: .92rem; font-weight: 600; color: var(--text); }
        .sp-item-sub { font-size: .75rem; color: var(--text-dim); margin-top: 2px; }
        .sp-item-acao {
          flex-shrink: 0;
          padding: .5rem 1rem;
          border-radius: 9px;
          border: 1px solid var(--border);
          color: var(--text);
          font-size: .78rem;
          font-weight: 600;
          white-space: nowrap;
        }

        @media (max-width: 767px) {
          .sp-item-acao { display: none; }
        }
      `}</style>
    </div>
  );
}
