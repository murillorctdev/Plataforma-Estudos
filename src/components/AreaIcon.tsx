"use client";

import type { AreaIconKey } from "@/data/areas";

interface Props {
  icone: AreaIconKey;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/**
 * Ícones SVG (stroke, não emoji) por área — desenhados a partir do
 * protótipo de referência do "Mapa de Matérias":
 * reta numérica (Aritmética), curva de parábola (Álgebra), triângulo
 * (Geometria), gráfico de barras (Estatística), onda senoidal (Trigonometria).
 */
export default function AreaIcon({ icone, size = 21, color = "currentColor", strokeWidth = 2 }: Props) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none" as const,
    stroke: color,
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (icone) {
    case "aritmetica":
      return (
        <svg {...common}>
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="6" y1="8" x2="6" y2="16" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="18" y1="8" x2="18" y2="16" />
        </svg>
      );
    case "algebra":
      return (
        <svg {...common}>
          <path d="M4 18 Q12 3 20 18" />
        </svg>
      );
    case "funcoes":
      // eixos com uma curva crescente
      return (
        <svg {...common}>
          <path d="M4 4 V20 H20" />
          <path d="M7 17 C11 16 14 11 19 6" />
        </svg>
      );
    case "analitica":
      // plano cartesiano com uma circunferência
      return (
        <svg {...common}>
          <path d="M4 4 V20 H20" />
          <circle cx="14" cy="10" r="4" />
        </svg>
      );
    case "matrizes":
      // colchetes com as entradas de uma matriz 2×2
      return (
        <svg {...common}>
          <path d="M8 4 H5 V20 H8" />
          <path d="M16 4 H19 V20 H16" />
          <circle cx="10" cy="9" r="1" fill={color} />
          <circle cx="14" cy="9" r="1" fill={color} />
          <circle cx="10" cy="15" r="1" fill={color} />
          <circle cx="14" cy="15" r="1" fill={color} />
        </svg>
      );
    case "polinomios":
      // plano complexo: vetor a partir da origem
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 12 L17 7" />
          <circle cx="17" cy="7" r="1.3" fill={color} />
        </svg>
      );
    case "calculo":
      // sinal de integral
      return (
        <svg {...common}>
          <path d="M15 4 C13 4 12.5 5.5 12.5 7.5 V16.5 C12.5 18.5 12 20 10 20" />
        </svg>
      );
    case "geometria":
      return (
        <svg {...common}>
          <polygon points="12 4 21 19 3 19" />
        </svg>
      );
    case "estatistica":
      return (
        <svg {...common} fill={color} stroke="none">
          <rect x="4" y="12" width="4" height="8" />
          <rect x="10" y="7" width="4" height="13" />
          <rect x="16" y="3" width="4" height="17" />
        </svg>
      );
    case "trigonometria":
      return (
        <svg {...common}>
          <path d="M2 12 C5 4 9 4 12 12 C15 20 19 20 22 12" />
        </svg>
      );
    default:
      return null;
  }
}
