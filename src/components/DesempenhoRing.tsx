"use client";

interface Props {
  /** Questões já respondidas e total de questões disponíveis. */
  feitas: number;
  total: number;
  size?: number;
}

/**
 * Anel de progresso nas telas do Mapa de Desempenho (Questões & Simulados):
 * mostra a % de questões FEITAS (respondidas ÷ disponíveis). O % de acerto
 * aparece no texto ao lado. Dourado em andamento, verde quando todas foram
 * feitas, traço quando o tópico ainda não tem questões.
 */
export default function DesempenhoRing({ feitas, total, size = 36 }: Props) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const semQuestoes = total <= 0;
  const percentual = semQuestoes ? 0 : Math.min(100, Math.round((feitas / total) * 100));
  const offset = c - (percentual / 100) * c;
  const cor = semQuestoes || feitas === 0 ? "var(--text-dim)" : percentual >= 100 ? "var(--green)" : "var(--accent)";

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" style={{ flexShrink: 0 }} role="img" aria-label={semQuestoes ? "Sem questões" : `${percentual}% das questões feitas`}>
      <circle cx="18" cy="18" r={r} fill="none" stroke="var(--border)" strokeWidth="3" />
      {percentual > 0 && (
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
      <text x="18" y="21.5" textAnchor="middle" fontSize="10" fill={cor} fontWeight="700">
        {semQuestoes ? "–" : `${percentual}%`}
      </text>
    </svg>
  );
}
