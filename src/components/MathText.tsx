"use client";

/**
 * MathText — renderiza strings com LaTeX usando KaTeX.
 *
 * Uso:
 *   <MathText>{"Resolva $x^2 - 5x + 6 = 0$ usando Bhaskara."}</MathText>
 *   <MathText>{"$$\\frac{-b \\pm \\sqrt{\\Delta}}{2a}$$"}</MathText>
 *
 * Delimitadores suportados:
 *   $$...$$  → bloco (displayMode)
 *   $...$    → inline
 *   \(...\)  → inline (alternativo)
 *   \[...\]  → bloco (alternativo)
 */

import React from "react";
import { InlineMath, BlockMath } from "react-katex";

interface MathTextProps {
  children: string;
  className?: string;
  style?: React.CSSProperties;
}

type Segment =
  | { type: "text"; content: string }
  | { type: "inline"; content: string }
  | { type: "block"; content: string };

/**
 * Divide uma string em segmentos de texto puro e LaTeX.
 * Ordem de precedência: $$ antes de $, \[..\] antes de \(..\)
 */
/** `\$` no texto = cifrão literal (ex.: "R\$ 4,50"), sem abrir fórmula. */
const CIFRAO = "\u0000";

function parseSegments(original: string): Segment[] {
  const text = original.replace(/\\\$/g, CIFRAO);
  const segments: Segment[] = [];
  // Regex que captura: $$...$$, $...$, \[...\], \(...\)
  // Grupo 1 = bloco $$  Grupo 2 = inline $  Grupo 3 = bloco \[  Grupo 4 = inline \(
  const regex = /\$\$([\s\S]*?)\$\$|\$([^$\n]+?)\$|\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    // Texto antes do match
    if (match.index > lastIndex) {
      segments.push({ type: "text", content: text.slice(lastIndex, match.index) });
    }

    if (match[1] !== undefined) {
      segments.push({ type: "block", content: match[1] });
    } else if (match[2] !== undefined) {
      segments.push({ type: "inline", content: match[2] });
    } else if (match[3] !== undefined) {
      segments.push({ type: "block", content: match[3] });
    } else if (match[4] !== undefined) {
      segments.push({ type: "inline", content: match[4] });
    }

    lastIndex = match.index + match[0].length;
  }

  // Texto restante após o último match
  if (lastIndex < text.length) {
    segments.push({ type: "text", content: text.slice(lastIndex) });
  }

  // Devolve o cifrão: literal no texto, \$ dentro da fórmula (KaTeX)
  return segments.map((seg) => ({
    ...seg,
    content: seg.content.split(CIFRAO).join(seg.type === "text" ? "$" : "\\$"),
  }));
}

function SafeInlineMath({ tex }: { tex: string }) {
  try {
    return <InlineMath math={tex} />;
  } catch {
    return <code style={{ color: "var(--red, #f74f6e)", fontSize: "0.85em" }}>{`$${tex}$`}</code>;
  }
}

function SafeBlockMath({ tex }: { tex: string }) {
  try {
    return <BlockMath math={tex} />;
  } catch {
    return <code style={{ color: "var(--red, #f74f6e)", fontSize: "0.85em" }}>{`$$${tex}$$`}</code>;
  }
}

export default function MathText({ children, className, style }: MathTextProps) {
  if (!children) return null;

  const segments = parseSegments(children);

  // Se nenhum LaTeX encontrado, retorna texto puro sem wrapper extra
  const hasMath = segments.some((s) => s.type !== "text");

  if (!hasMath) {
    return (
      <span className={className} style={style}>
        {segments.map((s) => s.content).join("")}
      </span>
    );
  }

  return (
    <span className={className} style={{ display: "inline", ...style }}>
      {segments.map((seg, i) => {
        if (seg.type === "text") {
          // Preserva quebras de linha
          return (
            <span key={i} style={{ whiteSpace: "pre-wrap" }}>
              {seg.content}
            </span>
          );
        }
        if (seg.type === "inline") {
          return <SafeInlineMath key={i} tex={seg.content} />;
        }
        // block
        return (
          <span key={i} style={{ display: "block", textAlign: "center", margin: "0.75rem 0" }}>
            <SafeBlockMath tex={seg.content} />
          </span>
        );
      })}
    </span>
  );
}
