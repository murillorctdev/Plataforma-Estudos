"use client";

import React from "react";
import { siteConfig } from '@/config/site';
import type { PlanType } from "@/types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelectPlan: (plan: PlanType) => void;
}

export default function UpgradeModal({ isOpen, onClose, onSelectPlan }: Props) {
  if (!isOpen) return null;
  if (siteConfig.demo) return <div className="sc-modal-backdrop" onClick={e=>{if(e.target===e.currentTarget)onClose()}}><div role="dialog" aria-modal="true" aria-labelledby="demo-plan-title" className="sc-demo-dialog"><button onClick={onClose} aria-label="Fechar" className="sc-dialog-close">×</button><span className="sc-pill">Demonstração comercial</span><h2 id="demo-plan-title">Conheça os planos do cursinho</h2><p>Os planos apresentados são exemplos. A equipe definirá os valores e os conteúdos incluídos. Nenhuma cobrança será criada nesta demonstração.</p><button className="sc-button" onClick={()=>onSelectPlan('mensal')}>Explorar os planos →</button></div></div>;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.6)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "20px",
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="upgrade-modal-container"
        style={{
          maxWidth: "760px",
          width: "100%",
          backgroundColor: "var(--surface)",
          borderRadius: "12px",
          border: "1px solid var(--border)",
          padding: "36px",
          position: "relative",
          boxShadow: "none",
          color: "var(--text)",
          display: "flex",
          flexDirection: "column",
          gap: "28px",
          boxSizing: "border-box",
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: "16px",
            right: "16px",
            background: "none",
            border: "none",
            fontSize: "1.25rem",
            cursor: "pointer",
            color: "var(--text-dim)",
            zIndex: 10,
            transition: "color 0.15s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text)")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-dim)")}
        >
          ✕
        </button>

        {/* Header */}
        <div style={{ textAlign: "center" }}>
          <div className="section-tag centered" style={{ marginBottom: "8px" }}>Upgrade</div>
          <h2
            style={{
              fontSize: "1.75rem",
              fontWeight: 700,
              margin: "0 0 8px 0",
              fontFamily: "'Space Grotesk', sans-serif",
              color: "var(--text)",
              letterSpacing: "-0.4px",
            }}
          >
            Escolha seu Plano Premium
          </h2>
          <p style={{ fontSize: "0.95rem", color: "var(--text-dim)", margin: 0, lineHeight: 1.5 }}>
            Desbloqueie acesso ilimitado a todas as videoaulas, exercícios e resoluções completas.
          </p>
        </div>

        {/* Plans Grid */}
        <div className="plans-grid">
          {/* Plano Mensal */}
          <div
            className="plan-card-mensal"
            style={{
              flex: 1,
              backgroundColor: "var(--surface2, var(--surface))",
              border: "1px solid var(--border)",
              borderRadius: "10px",
              padding: "26px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              transition: "border-color 0.2s ease, transform 0.2s ease",
              cursor: "pointer",
              position: "relative",
              boxSizing: "border-box",
            }}
            onClick={() => onSelectPlan("mensal")}
          >
            <div>
              <h3
                style={{
                  margin: "0 0 6px 0",
                  fontSize: "1.2rem",
                  fontWeight: 600,
                  fontFamily: "'Space Grotesk', sans-serif",
                  color: "var(--text)",
                }}
              >
                Plano Mensal
              </h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-dim)", margin: "0 0 20px 0", lineHeight: 1.4 }}>
                Ideal para experimentar e estudar no seu próprio ritmo.
              </p>

              <div style={{ display: "flex", alignItems: "baseline", marginBottom: "24px" }}>
                <span style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--text-dim)", marginRight: "4px" }}>R$</span>
                <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "2rem", fontWeight: 700, color: "var(--text)" }}>39</span>
                <span style={{ fontSize: "0.85rem", color: "var(--text-dim)", marginLeft: "4px" }}>/mês</span>
              </div>

              <ul
                style={{
                  margin: 0,
                  padding: 0,
                  listStyle: "none",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  borderTop: "1px solid var(--border)",
                  paddingTop: "18px",
                  marginBottom: "26px",
                }}
              >
                {[
                  "200+ videoaulas liberadas",
                  "Exercícios práticos com correção",
                  "Simulados completos do ENEM",
                  "Cancele quando quiser",
                ].map((feat, idx) => (
                  <li
                    key={idx}
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--text)",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <span style={{ color: "var(--accent)", fontWeight: "bold" }}>✓</span>
                    {feat}
                  </li>
                ))}
              </ul>
            </div>

            <button
              className="btn btn-secondary"
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "6px",
                border: "1px solid var(--border)",
                background: "transparent",
                color: "var(--text)",
                fontWeight: 600,
                fontSize: "0.9rem",
                cursor: "pointer",
                transition: "color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease, transform 0.15s ease",
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPlan("mensal");
              }}
            >
              Assinar Plano Mensal
            </button>
          </div>

          {/* Plano Anual */}
          <div
            className="plan-card-anual"
            style={{
              flex: 1,
              backgroundColor: "var(--surface)",
              border: "1.5px solid var(--accent)",
              borderRadius: "10px",
              padding: "26px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              transition: "transform 0.2s ease",
              cursor: "pointer",
              position: "relative",
              boxSizing: "border-box",
            }}
            onClick={() => onSelectPlan("anual")}
          >
            {/* Badge Destaque */}
            <div
              style={{
                position: "absolute",
                top: "-12px",
                left: "50%",
                transform: "translateX(-50%)",
                backgroundColor: "var(--accent)",
                color: "var(--accent-text)",
                fontSize: "0.75rem",
                fontWeight: 600,
                fontFamily: "'Space Grotesk', sans-serif",
                padding: "3px 12px",
                borderRadius: "6px",
                whiteSpace: "nowrap",
              }}
            >
              Melhor valor · Economize 26%
            </div>

            <div>
              <h3
                style={{
                  margin: "0 0 6px 0",
                  fontSize: "1.2rem",
                  fontWeight: 600,
                  fontFamily: "'Space Grotesk', sans-serif",
                  color: "var(--text)",
                }}
              >
                Plano Anual
              </h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-dim)", margin: "0 0 20px 0", lineHeight: 1.4 }}>
                Acesso completo de longo prazo e melhor custo-benefício.
              </p>

              <div style={{ fontSize: "0.8rem", color: "var(--text-dim)" }}>
                De <s style={{ textDecorationColor: "var(--red)" }}>R$ 468,00</s>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", marginBottom: "6px" }}>
                <span style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--text-dim)", marginRight: "4px" }}>R$</span>
                <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "2rem", fontWeight: 700, color: "var(--text)" }}>29</span>
                <span style={{ fontSize: "0.85rem", color: "var(--text-dim)", marginLeft: "4px" }}>/mês</span>
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-dim)", marginBottom: "20px" }}>
                R$ 348,00 à vista ou em até 12x de R$ 29,00 no cartão
              </div>

              <ul
                style={{
                  margin: 0,
                  padding: 0,
                  listStyle: "none",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  borderTop: "1px solid var(--border)",
                  paddingTop: "18px",
                  marginBottom: "26px",
                }}
              >
                {[
                  "Tudo do Plano Mensal incluído",
                  "Economia de R$ 120 no ano",
                  "Simulados completos do ENEM",
                  "Acesso prioritário a novidades",
                ].map((feat, idx) => (
                  <li
                    key={idx}
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--text)",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <span style={{ color: "var(--accent)", fontWeight: "bold" }}>✓</span>
                    {feat}
                  </li>
                ))}
              </ul>
            </div>

            <button
              className="btn btn-primary"
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "6px",
                border: "none",
                background: "var(--accent)",
                color: "var(--accent-text)",
                fontWeight: 600,
                fontSize: "0.9rem",
                cursor: "pointer",
                boxShadow: "none",
                transition: "opacity 0.15s ease",
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPlan("anual");
              }}
            >
              Assinar Plano Anual
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .plans-grid {
          display: flex;
          gap: 20px;
          width: 100%;
        }
        .plan-card-mensal:hover {
          border-color: var(--accent) !important;
          transform: translateY(-2px);
        }
        .plan-card-anual:hover {
          transform: translateY(-2px);
        }
        @media (max-width: 640px) {
          .upgrade-modal-container {
            padding: 28px 18px 20px 18px !important;
            gap: 20px !important;
            max-height: 95vh;
            overflow-y: auto;
          }
          .plans-grid {
            flex-direction: column;
            gap: 16px;
          }
        }
      `}</style>
    </div>
  );
}

