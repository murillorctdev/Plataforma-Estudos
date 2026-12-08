import type { HTMLAttributes, ReactNode } from 'react';
import { IconFlame, IconLock, IconStar } from '@tabler/icons-react';
import { ICON, cx } from './icon';

const inteiro = new Intl.NumberFormat('pt-BR');

/** Dias seguidos de estudo. */
export function StreakPill({ days, className }: { days: number; className?: string }) {
  const texto = `${inteiro.format(days)} ${days === 1 ? 'dia seguido' : 'dias seguidos'}`;
  return (
    <span className={cx('ui-pill', className)} data-kind="streak" title={texto}>
      <IconFlame {...ICON} />
      <span aria-hidden="true">{inteiro.format(days)}</span>
      <span className="ui-sr-only">{texto}</span>
    </span>
  );
}

/** Pontos de experiência acumulados. */
export function XPPill({ xp, className }: { xp: number; className?: string }) {
  return (
    <span className={cx('ui-pill', className)} data-kind="xp">
      <IconStar {...ICON} />
      {inteiro.format(xp)}&nbsp;XP
    </span>
  );
}

type StickerProps = {
  icon: ReactNode;
  children: ReactNode;
  /** "locked": ainda não conquistado (borda tracejada, sem rotação). */
  state?: 'earned' | 'locked';
  className?: string;
};

/** Adesivo de conquista. */
export function Sticker({ icon, children, state = 'earned', className }: StickerProps) {
  return (
    <span className={cx('ui-sticker', className)} data-state={state}>
      <span className="ui-sticker-icon" aria-hidden="true">
        {state === 'locked' ? <IconLock {...ICON} /> : icon}
      </span>
      {children}
      {state === 'locked' && <span className="ui-sr-only"> (ainda não conquistado)</span>}
    </span>
  );
}

/** Destaque com traço de marca-texto à esquerda. */
export function Callout({ source, className, children, ...rest }: HTMLAttributes<HTMLDivElement> & { source?: ReactNode }) {
  return (
    <div className={cx('ui-callout', className)} {...rest}>
      {children}
      {source && <span className="ui-callout-source">{source}</span>}
    </div>
  );
}

/** Tecla de atalho. */
export function Kbd({ className, ...rest }: HTMLAttributes<HTMLElement>) {
  return <kbd className={cx('ui-kbd', className)} {...rest} />;
}

type SkeletonProps = {
  width?: number | string;
  height?: number | string;
  shape?: 'line' | 'block' | 'circle';
  className?: string;
};

/** Esqueleto no formato final do conteúdo. Envolva a área com aria-busy="true". */
export function Skeleton({ width = '100%', height, shape = 'line', className }: SkeletonProps) {
  return <span className={cx('ui-skeleton', className)} data-shape={shape} style={{ width, height }} aria-hidden="true" />;
}

/** Estado vazio: ícone, título, explicação e uma ação clara. */
function EmptyStateRoot({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('ui-empty', className)} {...rest} />;
}
function EmptyStateIcon({ children }: { children: ReactNode }) {
  return (
    <span className="ui-empty-icon" aria-hidden="true">
      {children}
    </span>
  );
}
function EmptyStateTitle({ children, as: Tag = 'h3' }: { children: ReactNode; as?: 'h2' | 'h3' }) {
  return <Tag className="ui-empty-title">{children}</Tag>;
}
function EmptyStateDescription({ children }: { children: ReactNode }) {
  return <p className="ui-empty-description">{children}</p>;
}
function EmptyStateAction({ children }: { children: ReactNode }) {
  return <div className="ui-empty-action">{children}</div>;
}
export const EmptyState = Object.assign(EmptyStateRoot, {
  Icon: EmptyStateIcon,
  Title: EmptyStateTitle,
  Description: EmptyStateDescription,
  Action: EmptyStateAction,
});
