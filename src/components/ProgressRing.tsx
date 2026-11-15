"use client";

import type { EstadoDominio } from "@/lib/dominio";

interface Props {
  percentual: number;
  estado: EstadoDominio;
  size?: number;
}

const COR_POR_ESTADO: Record<EstadoDominio, string> = {
  dominado: "var(--green)",
  andamento: "var(--accent)",
  nao_iniciado: "var(--text-dim)",
};

/** Anel de progresso circular usado no Mapa de Matérias e em Módulos da Área. */
export default function ProgressRing({ percentual, estado, size = 36 }: Props) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.max(0, Math.min(100, percentual)) / 100) * c;
  const cor = COR_POR_ESTADO[estado];

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" style={{ flexShrink: 0 }}>
      <circle cx="18" cy="18" r={r} fill="none" stroke="var(--border)" strokeWidth="3" />
      {estado !== "nao_iniciado" && (
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          stroke={cor}
          strokeWidth="3"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 18 18)"
        />
      )}
      {estado === "dominado" ? (
        <svg x="9" y="9" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ) : (
        <text x="18" y="21.5" textAnchor="middle" fontSize="10" fill={cor} fontWeight="700">
          {percentual}%
        </text>
      )}
    </svg>
  );
}
