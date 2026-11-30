"use client";

import React, { useState } from "react";
import type { ConteudoComProgresso, Page } from "@/types";
import { IconLock } from "@tabler/icons-react";

export interface ConteudoCard extends ConteudoComProgresso {
  totalmenteGratuito?: boolean;
}

export interface CourseCardProps {
  c: ConteudoCard;
  cor?: string;
  canAccess: boolean;
  isLoggedIn: boolean;
  onSelectConteudo: (id: string, nome: string) => void;
  onNavigate: (p: Page) => void;
  onOpenAuth?: (tab: "login" | "register") => void;
  onOpenUpgrade?: () => void;
}

export default function CourseCard({
  c,
  cor,
  canAccess,
  isLoggedIn,
  onSelectConteudo,
  onNavigate,
  onOpenAuth,
  onOpenUpgrade,
}: CourseCardProps) {
  const [hovered, setHovered] = useState(false);

  const isFullFree = c.tipoAcesso === "free"
    || c.totalmenteGratuito
    || (c.aulasGratuitas !== undefined && c.aulasGratuitas >= c.totalAulas);
  const isSubscriber = canAccess;
  const hasUnlimitedAccess = isSubscriber || isFullFree;
  const freeLessonsCount = c.tipoAcesso === "premium" ? 0 : (c.aulasGratuitas ?? 0);

  // Cálculo de progresso baseado nas aulas acessíveis
  let totalAcessivel = c.totalAulas;
  let concluidas = c.aulasConcluidasCount || 0;

  if (!hasUnlimitedAccess) {
    totalAcessivel = freeLessonsCount;
    concluidas = Math.min(c.aulasConcluidasCount || 0, totalAcessivel);
  }

  const pct = totalAcessivel > 0 ? Math.round((concluidas / totalAcessivel) * 100) : 0;
  const isCompleted = pct === 100 && totalAcessivel > 0;

  // Determinar texto, ação e estilo do botão
  let buttonText = "Começar agora";
  let buttonBg = "var(--accent)";
  let buttonColor = "var(--accent-text)";
  let handleAction = () => onSelectConteudo(c._id, c.nome);

  if (hasUnlimitedAccess) {
    if (isCompleted) {
      buttonText = "Refazer aulas";
    } else if (concluidas > 0) {
      buttonText = "Continuar";
    } else {
      buttonText = "Começar agora";
    }
  } else {
    if (freeLessonsCount > 0) {
      buttonText = "Ver aula gratuita";
    } else {
      buttonText = "Assinar para desbloquear";
      handleAction = () => {
        if (!isLoggedIn) {
          onOpenAuth?.("login");
        } else {
          onOpenUpgrade ? onOpenUpgrade() : onNavigate("planos");
        }
      };
    }
  }

  return (
    <div
      className={`course-card ${isCompleted ? "completed" : ""}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={handleAction}
      style={{
        background: "var(--surface)",
        border: `1px solid ${hovered ? "var(--accent)" : "var(--border)"}`,
        borderRadius: "10px",
        padding: "16px",
        cursor: "pointer",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        minHeight: 0,
        transition: "color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease, transform 0.2s ease",
        transform: hovered ? "translateY(-2px)" : "translateY(0)",
        boxShadow: "none",
      }}
    >
      <div>
        {/* 1. Cabeçalho: Ícone do módulo + Título + Subtítulo + Cadeado */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "10px",
            marginBottom: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "8px",
                background: "var(--surface2)",
                border: "1px solid var(--border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.4rem",
                flexShrink: 0,
              }}
            >
              {c.icone}
            </div>

            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                className="course-card-title"
                style={{
                  fontFamily: "inherit",
                  fontWeight: 600,
                  fontSize: "0.98rem",
                  color: "var(--text)",
                  lineHeight: 1.3,
                  letterSpacing: "-0.2px",
                  whiteSpace: "normal",
                  overflow: "visible",
                  overflowWrap: "break-word",
                  wordBreak: "normal",
                }}
                title={c.nome}
              >
                {c.nome}
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-dim)", fontWeight: 500, marginTop: "2px" }}>
                {isFullFree
                  ? `${c.totalAulas} aulas`
                  : freeLessonsCount > 0
                  ? `${c.totalAulas} aulas · ${freeLessonsCount} ${freeLessonsCount === 1 ? "gratuita" : "gratuitas"}`
                  : `${c.totalAulas} aulas`}
              </div>
            </div>
          </div>

          {!hasUnlimitedAccess ? (
            <span
              style={{ fontSize: "12px", opacity: 0.7, flexShrink: 0, marginTop: "2px" }}
              title="Conteúdo exclusivo para assinantes"
            >
              <IconLock size={14} stroke={1.5} aria-hidden="true" />
            </span>
          ) : (
            <i
              className="ti ti-arrow-right"
              style={{ fontSize: "14px", color: "var(--text-dim)", flexShrink: 0, marginTop: "2px" }}
            />
          )}
        </div>

        {/* 2. Descrição */}
        <div
          style={{
            fontSize: "0.78rem",
            color: "var(--text-dim)",
            lineHeight: 1.55,
            marginBottom: "12px",
          }}
        >
          {c.descricao}
        </div>
      </div>

      <div>
        <div style={{ height: "1px", background: "var(--border)", margin: "10px 0 12px 0" }} />

        {/* 3. Progresso */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", minHeight: "20px" }}>
          <span
            style={{
              fontSize: "11px",
              color: isCompleted ? "var(--accent)" : "var(--text-dim)",
              fontWeight: 500,
              flexShrink: 0,
              whiteSpace: "nowrap",
            }}
          >
            {isCompleted ? "✓ Concluído" : `${concluidas}/${totalAcessivel || c.totalAulas} aulas`}
          </span>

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
                width: `${pct}%`,
                background: "var(--accent)",
                borderRadius: "2px",
                transition: "width 0.4s ease",
              }}
            />
          </div>

          <span
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: "11px",
              fontWeight: 600,
              color: pct > 0 ? "var(--accent)" : "var(--text-dim)",
              flexShrink: 0,
              minWidth: "26px",
              textAlign: "right",
            }}
          >
            {pct}%
          </span>
        </div>

        {/* 4. Botão */}
        <button
          className="btn btn-primary"
          style={{
            width: "100%",
            marginTop: "12px",
            background: buttonBg,
            color: buttonColor,
            border: "1px solid transparent",
            fontSize: "0.875rem",
            fontWeight: 600,
            padding: "8px 12px",
            borderRadius: "6px",
            cursor: "pointer",
            boxShadow: "none",
          }}
        >
          {buttonText}
        </button>
      </div>
    </div>
  );
}
