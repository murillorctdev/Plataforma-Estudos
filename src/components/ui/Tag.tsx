import type { HTMLAttributes } from 'react';
import { cx } from './icon';

export type TagTone = 'neutral' | 'ok' | 'error' | 'warning';

/** Rótulo curto de estado. Texto em caixa normal. */
export function Tag({ tone = 'neutral', className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: TagTone }) {
  return <span className={cx('ui-tag', className)} data-tone={tone} {...rest} />;
}
