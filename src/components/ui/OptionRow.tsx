'use client';

import type { HTMLAttributes, ReactNode } from 'react';
import { IconCheck, IconX } from '@tabler/icons-react';
import { ICON, cx } from './icon';

export type OptionState = 'idle' | 'selected' | 'right' | 'wrong' | 'struck';

/** Grupo de alternativas de uma questão (escolha única). */
export function OptionGroup({ label, className, ...rest }: HTMLAttributes<HTMLDivElement> & { label: string }) {
  return <div role="group" aria-label={label} className={cx('ui-options', className)} {...rest} />;
}

const STATE_TEXT: Partial<Record<OptionState, string>> = {
  right: 'resposta certa',
  wrong: 'sua resposta, errada',
  struck: 'riscada',
};

type OptionRowProps = {
  /** Letra da alternativa (A–E), em fonte mono. */
  letter: string;
  state?: OptionState;
  /** Sem onSelect (ex.: depois de responder) a alternativa fica só para leitura. */
  onSelect?: () => void;
  children: ReactNode;
};

export function OptionRow({ letter, state = 'idle', onSelect, children }: OptionRowProps) {
  const extra = STATE_TEXT[state];
  return (
    <button
      type="button"
      aria-pressed={state === 'selected' || state === 'wrong'}
      className="ui-option"
      data-state={state}
      disabled={!onSelect}
      onClick={onSelect}
    >
      <span className="ui-option-letter" aria-hidden="true">
        {letter}
      </span>
      <span className="ui-option-text">
        <span className="ui-sr-only">Alternativa {letter}: </span>
        {children}
        {extra && <span className="ui-sr-only"> ({extra})</span>}
      </span>
      {(state === 'right' || state === 'wrong') && (
        <span className="ui-option-mark" aria-hidden="true">
          {state === 'right' ? <IconCheck {...ICON} /> : <IconX {...ICON} />}
        </span>
      )}
    </button>
  );
}
