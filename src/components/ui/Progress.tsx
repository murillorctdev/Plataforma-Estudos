import type { ReactNode } from 'react';
import { cx } from './icon';

const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max);

type ProgressBarProps = {
  value: number;
  max?: number;
  /** Nome acessível, por exemplo "Progresso do módulo". */
  label: string;
  /** "marker": preenchimento de marca-texto, para metas e conquistas. */
  tone?: 'pen' | 'marker';
  /** Linha opcional acima da barra (rótulo à esquerda, valor à direita). */
  children?: ReactNode;
  className?: string;
};

export function ProgressBar({ value, max = 100, label, tone = 'pen', children, className }: ProgressBarProps) {
  const v = clamp(value, max);
  const pct = max ? (v / max) * 100 : 0;
  return (
    <div className={cx('ui-progress', className)} data-tone={tone}>
      {children && <div className="ui-progress-head">{children}</div>}
      <div
        className="ui-progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={v}
        aria-valuetext={`${Math.round(pct)}%`}
      >
        <span className="ui-progress-fill" style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
    </div>
  );
}

type ProgressRingProps = {
  value: number;
  max?: number;
  label: string;
  size?: 'md' | 'sm';
  /** Número no centro (fonte mono). Ex.: 41 */
  number: ReactNode;
  /** Legenda curta abaixo do número. Ex.: "de 60 min" */
  caption?: ReactNode;
};

/** Anel da meta do dia, com número mono no centro. */
export function ProgressRing({ value, max = 100, label, size = 'md', number, caption }: ProgressRingProps) {
  const v = clamp(value, max);
  const px = size === 'sm' ? 88 : 120;
  const stroke = size === 'sm' ? 9 : 12;
  const r = (px - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - (max ? v / max : 0));
  return (
    <div
      className="ui-ring"
      data-size={size}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={v}
    >
      <svg width={px} height={px} viewBox={`0 0 ${px} ${px}`} aria-hidden="true">
        <circle className="ui-ring-track" cx={px / 2} cy={px / 2} r={r} fill="none" strokeWidth={stroke} />
        <circle
          className="ui-ring-value"
          cx={px / 2}
          cy={px / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ opacity: v > 0 ? 1 : 0 }}
        />
      </svg>
      <span className="ui-ring-center">
        <span className="ui-ring-number">{number}</span>
        {caption && size === 'md' && <span className="ui-ring-caption">{caption}</span>}
      </span>
    </div>
  );
}
