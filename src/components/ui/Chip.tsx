import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { cx } from './icon';

export type Area = 'linguagens' | 'humanas' | 'natureza' | 'matematica' | 'redacao';

/** Ponto com a cor da área do conhecimento. Decorativo: o nome da área vem no texto. */
export function AreaDot({ area, className }: { area?: Area; className?: string }) {
  return <span className={cx('ui-dot', className)} data-area={area} aria-hidden="true" />;
}

type ChipProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> & {
  area?: Area;
  /** Filtro ligado. */
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  children: ReactNode;
};

/** Filtro que liga e desliga (aria-pressed). Para um rótulo sem clique, use ChipLabel. */
export function Chip({ area, pressed, onPressedChange, className, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      className={cx('ui-chip', className)}
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      {...rest}
    >
      {area && <AreaDot area={area} />}
      {children}
    </button>
  );
}

/** Rótulo em formato de chip, sem interação. */
export function ChipLabel({ area, className, children, ...rest }: HTMLAttributes<HTMLSpanElement> & { area?: Area }) {
  return (
    <span className={cx('ui-chip', className)} {...rest}>
      {area && <AreaDot area={area} />}
      {children}
    </span>
  );
}
