"use client";

import React, { useState } from "react";
import type { ExercicioComProgresso, Page } from "@/types";
import { IconLock } from "@tabler/icons-react";

export interface ExerciseCardProps {
  ex: ExercicioComProgresso;
  cor?: string;
  hasAccess: boolean;
  isLoggedIn: boolean;
  onOpenAuth?: (tab: "login" | "register") => void;
  onNavigate?: (p: Page) => void;
  onOpenUpgrade?: () => void;
  onStart: (id: string) => void;
}

export default function ExerciseCard({
  ex,
  hasAccess,
  isLoggedIn,
  onOpenAuth,
  onOpenUpgrade,
  onStart,
}: ExerciseCardProps) {
  const [hovered, setHovered] = useState(false);
  const isCompleted = ex.status === "Concluído";

  return (
    <div
      className={`exercise-card ${isCompleted ? "completed" : ""}`}
      style={{
        borderRadius: "10px",
        padding: "16px",
        cursor: "pointer",
        transition: "color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease, transform 0.2s ease",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        minHeight: "190px",
        background: "var(--surface)",
        border: `1px solid ${hovered ? "var(--accent)" : "var(--border)"}`,
        boxShadow: "none",
        transform: hovered ? "translateY(-2px)" : "none",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => {
        if (!hasAccess) {
          if (!isLoggedIn) {
            onOpenAuth?.("login");
          } else {
            onOpenUpgrade?.();
          }
        } else {
          onStart(ex._id);
        }
      }}
    >
      <div>
        {/* Topo do card: badge da categoria e cadeado/seta */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "12px",
          }}
        >
          <span
            style={{
              fontSize: "10px",
              fontWeight: "600",
              background: "var(--surface2)",
              color: "var(--accent)",
              border: "1px solid var(--border)",
              padding: "2px 8px",
              borderRadius: "6px",
            }}
          >
            {ex.conteudo_id || "Matemática"}
          </span>
          {!hasAccess ? (
            <span style={{ display: "inline-flex", color: "var(--text-dim)" }}><IconLock size={14} stroke={1.5} aria-hidden="true" /></span>
          ) : (
            <i className="ti ti-arrow-right" style={{ fontSize: "14px", color: "var(--text-dim)" }} />
          )}
        </div>

        {/* Título do card */}
        <div
          style={{
            fontFamily: "inherit",
            fontSize: "14px",
            fontWeight: "600",
            color: "var(--text)",
            marginBottom: "6px",
            letterSpacing: "-0.2px",
            lineHeight: "1.35",
          }}
        >
          {ex.titulo}
        </div>

        {/* Total de questões */}
        <div style={{ fontSize: "12px", color: "var(--text-dim)", fontWeight: "500" }}>
          <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>{ex.totalQuestoes}</span>{" "}
          {ex.totalQuestoes === 1 ? "questão" : "questões"}
        </div>
      </div>

      <div>
        {/* Divisor interno */}
        <div
          style={{ height: "1px", background: "var(--border)", margin: "14px 0 12px 0" }}
          className="exercise-card-divider"
        />

        {/* Linha de status, barra de progresso e percentual */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", minHeight: "20px" }}>
          {ex.status === "Concluído" ? (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                fontSize: "11px",
                color: "var(--accent)",
                fontWeight: "600",
                flexShrink: 0,
              }}
            >
              <span style={{ fontSize: "11px", fontWeight: "700" }}>✓</span> Concluído
            </div>
          ) : (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "11px",
                color: "var(--text-dim)",
                fontWeight: "500",
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  background: ex.status === "Em andamento" ? "var(--accent)" : "var(--border)",
                }}
              />
              {ex.status}
            </div>
          )}

          {/* Barra de progresso discreta */}
          <div
            style={{
              flex: 1,
              height: "4px",
              background: "var(--border)",
              borderRadius: "2px",
              overflow: "hidden",
              minWidth: "40px",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${ex.status === "Concluído" ? 100 : ex.percentual}%`,
                background: "var(--accent)",
                borderRadius: "2px",
                transition: "width 0.4s ease",
              }}
            />
          </div>

          {/* Percentual */}
          <span
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: "11px",
              fontWeight: "600",
              color: ex.percentual > 0 ? "var(--accent)" : "var(--text-dim)",
              flexShrink: 0,
              minWidth: "26px",
              textAlign: "right",
            }}
          >
            {ex.percentual}%
          </span>
        </div>

        {/* Botão */}
        <button
          className="btn btn-primary"
          style={{
            width: "100%",
            marginTop: "12px",
            padding: "8px 12px",
            fontSize: "0.875rem",
            fontWeight: 600,
            borderRadius: "6px",
            cursor: "pointer",
            boxShadow: "none",
          }}
        >
          {ex.status === "Não iniciado"
            ? "Iniciar exercício"
            : ex.status === "Em andamento"
            ? "Continuar exercício"
            : "Refazer exercício"}
        </button>
      </div>
    </div>
  );
}
