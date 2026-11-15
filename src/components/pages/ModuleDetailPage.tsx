"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../AuthContext";
import type { Page } from "@/types";
import { CONTEUDOS_SEED } from "@/data/conteudos";
import { getBroadModuleCategoria, type ModuleMetadata } from "@/data/modules";
import CourseCard, { type ConteudoCard } from "../CourseCard";

interface Props {
  module: ModuleMetadata;
  volumeModule?: number;
  volumeParentId?: string;
  onNavigate: (p: Page) => void;
  onOpenAuth: (tab: "login" | "register") => void;
  onOpenUpgrade?: () => void;
}

export default function ModuleDetailPage({
  module,
  volumeModule,
  volumeParentId,
  onNavigate,
  onOpenAuth,
  onOpenUpgrade,
}: Props) {
  const router = useRouter();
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
          const filtered = data.filter((c) => {
            if (volumeParentId) return c.moduloPaiId === volumeParentId;
            if (volumeModule !== undefined) return c.moduloVolume === volumeModule && !c.moduloPaiId;
            const broad = getBroadModuleCategoria(c.categoria).toLowerCase();
            return broad === module.categoria.toLowerCase() || broad === module.nome.toLowerCase();
          });

          const sorted = [...filtered].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
          const enriched = sorted.map((c) => {
            const seed = CONTEUDOS_SEED.find((s) => s.nome === c.nome);
            return {
              ...c,
              totalmenteGratuito: seed?.totalmenteGratuito === true,
            };
          });
          setConteudos(enriched);
        } else {
          setConteudos([]);
        }
      } catch {
        setConteudos([]);
      } finally {
        setLoading(false);
      }
    };

    fetchConteudos();
    window.addEventListener("activityCompleted", fetchConteudos);
    return () => window.removeEventListener("activityCompleted", fetchConteudos);
  }, [token, module, volumeModule, volumeParentId]);

  const handleSelectConteudo = (conteudoId: string) => {
    router.push(`/cursos/${module.slug}/${conteudoId}`);
  };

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
          Carregando conteúdos do módulo...
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div className="page">
      <section>
        {/* Breadcrumb no topo */}
        <div style={{ marginBottom: "1.5rem" }}>
          <Link
            href="/cursos"
            style={{
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.85rem",
              fontWeight: 500,
              color: "var(--text-dim)",
              transition: "color 0.15s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-dim)")}
          >
            <span>←</span>
            <span>Voltar para cursos</span>
          </Link>
        </div>

        {/* Cabeçalho do Módulo */}
        <div style={{ marginBottom: "2.5rem" }}>
          <div className="section-tag">
            Módulo · {conteudos.length} {conteudos.length === 1 ? "conteúdo" : "conteúdos"}
          </div>
          <h1
            className="section-title"
            style={{ fontSize: "2.2rem", letterSpacing: "-0.5px", margin: "0.2rem 0 0.6rem 0" }}
          >
            {module.nome}
          </h1>
          <p className="section-sub" style={{ margin: 0, maxWidth: 650 }}>
            {module.descricao}
          </p>
        </div>

        {/* Grid de Conteúdos (3 colunas) */}
        {conteudos.length > 0 ? (
          <div className="conteudos-grid">
            {conteudos.map((c) => (
              <CourseCard
                key={c._id || c.nome}
                c={c}
                canAccess={isPremium}
                isLoggedIn={isLoggedIn}
                onSelectConteudo={handleSelectConteudo}
                onNavigate={onNavigate}
                onOpenAuth={onOpenAuth}
                onOpenUpgrade={onOpenUpgrade}
              />
            ))}
          </div>
        ) : (
          <div
            style={{
              padding: "3rem 1.5rem",
              textAlign: "center",
              background: "var(--surface)",
              border: "1px dashed var(--border)",
              borderRadius: "10px",
              color: "var(--text-dim)",
            }}
          >
            <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>📚</div>
            <h3 style={{ fontSize: "1.1rem", color: "var(--text)", marginBottom: "0.3rem" }}>
              Nenhum conteúdo disponível neste módulo no momento
            </h3>
            <p style={{ fontSize: "0.85rem", maxWidth: 450, margin: "0 auto" }}>
              Novas aulas para este módulo serão disponibilizadas em breve.
            </p>
          </div>
        )}
      </section>

      <style>{`
        .conteudos-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          width: 100%;
        }
        @media (max-width: 992px) {
          .conteudos-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (max-width: 640px) {
          .conteudos-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
