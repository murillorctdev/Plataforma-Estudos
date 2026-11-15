"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "../AuthContext";
import type { Categoria, ConteudoComProgresso, Page } from "@/types";
import { CONTEUDOS_SEED } from "@/data/conteudos";
import { getBroadModuleCategoria, getModuleSlugByCategory, MODULES, type ModuleMetadata } from "@/data/modules";
import type { ConteudoCard } from "../CourseCard";

interface Props {
  onNavigate: (p: Page) => void;
  onOpenAuth: (tab: "login" | "register") => void;
  onOpenUpgrade?: () => void;
}

function buildFromSeed(): ConteudoCard[] {
  return CONTEUDOS_SEED.map((s, idx) => ({
    _id: `seed_${idx}`,
    nome: s.nome,
    categoria: s.categoria,
    tipoAcesso: s.categoria === "Fundamentos" ? "free" : "premium",
    descricao: s.descricao,
    icone: s.icone,
    totalAulas: s.totalAulas,
    aulasGratuitas: s.aulasGratuitas,
    totalmenteGratuito: s.totalmenteGratuito === true,
    aulasConcluidasCount: 0,
    percentual: 0,
    status: "Não iniciado",
  }));
}

interface ModuleCardProps {
  module: ModuleMetadata;
  conteudos: ConteudoCard[];
  isPremium: boolean;
  contentId?: string;
  volumeModule?: number;
}

function ModuleCardItem({ module, conteudos, isPremium, contentId, volumeModule }: ModuleCardProps) {
  const [hovered, setHovered] = useState(false);

  // Filtra os conteúdos pertencentes a este módulo
  const childItems = contentId
    ? conteudos.filter((c) => c.moduloPaiId === contentId)
    : [];
  const items = childItems.length > 0
    ? childItems
    : volumeModule !== undefined
    ? conteudos.filter((c) => c.moduloVolume === volumeModule && !c.moduloPaiId)
    : contentId
    ? conteudos.filter((c) => c._id === contentId)
    : conteudos.filter((c) => {
        const broad = getBroadModuleCategoria(c.categoria).toLowerCase();
        return broad === module.categoria.toLowerCase() || broad === module.nome.toLowerCase();
      });

  const totalConteudos = items.length;
  const totalAulas = items.reduce((acc, c) => acc + (c.totalAulas || 0), 0);
  const aulasConcluidas = items.reduce((acc, c) => acc + (c.aulasConcluidasCount || 0), 0);

  // Progresso ponderado pelo número de aulas de cada conteúdo
  const pct = totalAulas > 0 ? Math.round((aulasConcluidas / totalAulas) * 100) : 0;

  // Verifica se o módulo está 100% bloqueado para o usuário
  const hasAnyFree = module.tipoAcesso === "free" || items.some(
    (c) => c.tipoAcesso === "free" || c.totalmenteGratuito || (c.aulasGratuitas !== undefined && c.aulasGratuitas > 0)
  );
  const isAllLocked = !isPremium && !hasAnyFree;

  return (
    <Link
      href={volumeModule ? `/cursos/volume-1/modulo-${volumeModule}` : contentId ? `/cursos/${module.slug}/${contentId}` : `/cursos/${module.slug}`}
      style={{ textDecoration: "none", color: "inherit", display: "block" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className="module-card"
        style={{
          background: "var(--surface)",
          border: `1px solid ${hovered ? "var(--accent)" : "var(--border)"}`,
          borderRadius: "10px",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          minHeight: 0,
          boxShadow: "none",
          transition: "border-color 0.2s ease, transform 0.2s ease",
          transform: hovered ? "translateY(-2px)" : "none",
          cursor: "pointer",
        }}
      >
        <div>
          {/* Topo do Card: Ícone 38px + Metadados */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            {/* Ícone do Módulo em quadrado de 38px */}
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: "8px",
                border: "1.5px solid var(--accent)",
                background: "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 600,
                fontSize: "17px",
                color: "var(--accent)",
                flexShrink: 0,
              }}
            >
              {module.glyph}
            </div>

            {/* Metadados à direita */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {isAllLocked && (
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    color: "var(--text-dim)",
                    border: "1px solid var(--border)",
                    borderRadius: "4px",
                    padding: "2px 6px",
                    letterSpacing: "0.02em",
                  }}
                >
                  🔒 Premium
                </span>
              )}
              <span
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: "12px",
                  color: "var(--text-dim)",
                  fontWeight: 500,
                }}
              >
                {totalConteudos} conteúdos · {totalAulas} aulas
              </span>
            </div>
          </div>

          {/* Nome do Módulo */}
          <h3
            className="module-card-title"
            style={{
              fontFamily: "inherit",
              fontWeight: 600,
              fontSize: "1.22rem",
              color: "var(--text)",
              margin: "0 0 6px 0",
              letterSpacing: "-0.3px",
              lineHeight: 1.3,
            }}
          >
            {module.nome}
          </h3>

          {/* Descrição Curta */}
          <p
            style={{
              fontSize: "0.85rem",
              color: "var(--text-dim)",
              lineHeight: 1.5,
              margin: 0,
            }}
          >
            {module.descricao}
          </p>
        </div>

        {/* Rodapé: Barra de Progresso e Botão Indicador */}
        <div style={{ marginTop: "auto", paddingTop: "22px" }}>
          {/* Linha de Progresso */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "6px",
              fontSize: "11px",
            }}
          >
            <span style={{ color: "var(--text-dim)", fontWeight: 500 }}>Progresso</span>
            <span
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontWeight: 600,
                color: pct > 0 ? "var(--accent)" : "var(--text-dim)",
              }}
            >
              {pct}%
            </span>
          </div>

          {/* Barra Fina 4px */}
          <div
            style={{
              height: "4px",
              background: "var(--border)",
              borderRadius: "2px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${pct}%`,
                background: "var(--accent)",
                borderRadius: "2px",
                transition: "width 0.4s ease",
              }}
            />
          </div>

          {/* Botão Indicador 'Ver módulo →' (Sem tag <button> para evitar aninhamento dentro do <Link>) */}
          <div style={{ marginTop: "16px", display: "flex", justifyContent: "flex-end" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "7px 14px",
                borderRadius: "6px",
                border: `1px solid ${hovered ? "var(--accent)" : "var(--border)"}`,
                color: hovered ? "var(--accent)" : "var(--text)",
                fontSize: "13px",
                fontWeight: 500,
                transition: "all 0.2s ease",
                background: "transparent",
              }}
            >
              Ver módulo →
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function CoursesPage({ onNavigate, onOpenAuth, onOpenUpgrade }: Props) {
  const { token, isPremium, isLoggedIn } = useAuth();
  const [conteudos, setConteudos] = useState<ConteudoCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConteudos = async () => {
      try {
        const res = await fetch("/api/conteudos", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data: ConteudoCard[] = await res.json();
          if (data.length === 0) {
            setConteudos(buildFromSeed());
          } else {
            const enriched = data.map((c) => {
              const seed = CONTEUDOS_SEED.find((s) => s.nome === c.nome);
              return {
                ...c,
                totalmenteGratuito: seed?.totalmenteGratuito === true,
              };
            });
            setConteudos(enriched);
          }
        } else {
          setConteudos(buildFromSeed());
        }
      } catch {
        setConteudos(buildFromSeed());
      } finally {
        setLoading(false);
      }
    };
    fetchConteudos();

    window.addEventListener("activityCompleted", fetchConteudos);
    return () => window.removeEventListener("activityCompleted", fetchConteudos);
  }, [token]);

  const volumeContents = conteudos.filter((content) => content.moduloVolume !== undefined && content.moduloVolume !== null);
  const displayedContents = volumeContents.length > 0 ? volumeContents : conteudos;
  const totalAulas = displayedContents.reduce((s, c) => s + (c.totalAulas || 0), 0);
  const totalConteudos = displayedContents.length;
    const volumeParents = conteudos
      .filter((content) => !content.moduloPaiId && typeof content.moduloVolume === "number")
      .sort((a, b) => (a.moduloVolume ?? 0) - (b.moduloVolume ?? 0));

    const displayedModules = volumeParents.length > 0
      ? volumeParents.map((content) => ({
          content,
          contentId: content._id,
          volumeModule: content.moduloVolume,
          module: {
            categoria: content.categoria as Categoria,
            nome: content.nome,
            slug: getModuleSlugByCategory(content.categoria),
            glyph: content.icone || "📚",
            tipoAcesso: content.tipoAcesso || (content.categoria === "Fundamentos" ? "free" : "premium"),
            descricao: content.descricao,
          } satisfies ModuleMetadata,
        }))
      : MODULES.map((module) => ({ module, content: undefined, volumeModule: undefined, contentId: undefined }));

  if (loading) {
    return (
      <div
        className="page"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "80vh",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            border: "2px solid var(--border)",
            borderTopColor: "var(--accent)",
            animation: "spin 0.8s linear infinite",
          }}
        />
        <div
          style={{
            color: "var(--text-dim)",
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: "0.9rem",
          }}
        >
          Carregando módulos...
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div className="page">
      <section>
        {/* Cabeçalho */}
        <div style={{ marginBottom: "2.5rem" }}>
          <div className="section-tag">Trilha completa · ENEM &amp; Concursos</div>
          <h2 className="section-title" style={{ fontSize: "2.2rem", letterSpacing: "-0.5px" }}>
            Módulos de Matemática
          </h2>
          <p className="section-sub" style={{ marginBottom: "1.8rem", maxWidth: 600 }}>
            Estrutura organizada em {displayedModules.length} módulos fundamentais. Escolha um módulo para explorar suas aulas.
          </p>

          {/* 3 chips de estatística */}
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.65rem",
                padding: "0.6rem 1.1rem",
                borderRadius: "8px",
                background: "var(--surface)",
                border: "1px solid var(--border)",
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "6px",
                  border: "1px solid var(--border)",
                  background: "var(--surface2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.95rem",
                }}
              >
                🗂️
              </div>
              <div>
                <div
                  style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontWeight: 700,
                    fontSize: "1.05rem",
                    color: "var(--text)",
                    lineHeight: 1,
                  }}
                >
                  {displayedModules.length}
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-dim)", marginTop: 2 }}>
                  Módulos
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.65rem",
                padding: "0.6rem 1.1rem",
                borderRadius: "8px",
                background: "var(--surface)",
                border: "1px solid var(--border)",
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "6px",
                  border: "1px solid var(--border)",
                  background: "var(--surface2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.95rem",
                }}
              >
                📚
              </div>
              <div>
                <div
                  style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontWeight: 700,
                    fontSize: "1.05rem",
                    color: "var(--text)",
                    lineHeight: 1,
                  }}
                >
                  {totalConteudos}
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-dim)", marginTop: 2 }}>
                  Conteúdos
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.65rem",
                padding: "0.6rem 1.1rem",
                borderRadius: "8px",
                background: "var(--surface)",
                border: "1px solid var(--border)",
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "6px",
                  border: "1px solid var(--border)",
                  background: "var(--surface2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.95rem",
                }}
              >
                🎬
              </div>
              <div>
                <div
                  style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontWeight: 700,
                    fontSize: "1.05rem",
                    color: "var(--text)",
                    lineHeight: 1,
                  }}
                >
                  {totalAulas}+
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-dim)", marginTop: 2 }}>
                  Aulas em vídeo
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Status de acesso para plano gratuito */}
        {isLoggedIn && !isPremium && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              padding: "0.85rem 1.25rem",
              borderRadius: "8px",
              marginBottom: "2rem",
              background: "var(--surface2)",
              border: "1px solid var(--border)",
            }}
          >
            <span style={{ fontSize: "1.2rem" }}>💡</span>
            <div>
              <span style={{ color: "var(--accent)", fontWeight: 600, fontSize: "0.88rem" }}>
                Você está no plano gratuito.{" "}
              </span>
              <span style={{ color: "var(--text-dim)", fontSize: "0.88rem" }}>
                Acesse conteúdos gratuitos ou faça upgrade para liberar todas as aulas de todos os módulos.
              </span>
            </div>
            <button
              className="btn btn-secondary"
              onClick={() => onNavigate("planos")}
              style={{
                marginLeft: "auto",
                flexShrink: 0,
                fontSize: "0.82rem",
                padding: "6px 12px",
              }}
            >
              Ver planos
            </button>
          </div>
        )}

        {/* Grid de Módulos (2 colunas) */}
        <div className="modules-grid">
          {displayedModules.map(({ module: m, content, volumeModule }) => (
            <ModuleCardItem
              key={content?._id || m.slug}
              module={m}
              conteudos={conteudos}
              isPremium={isPremium}
              contentId={content?._id}
              volumeModule={volumeModule}
            />
          ))}
        </div>
      </section>

      <style>{`
        .modules-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 24px 28px;
          width: 100%;
        }
        @media (max-width: 768px) {
          .modules-grid {
            grid-template-columns: 1fr;
            gap: 20px;
          }
        }
      `}</style>
    </div>
  );
}
