'use client';

import type { HTMLAttributes, ReactNode } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { ICON, cx } from './icon';

/** Lista de tarefas. Cada filho deve ser um CheckItem. */
export function Checklist({ className, ...rest }: HTMLAttributes<HTMLUListElement>) {
  return <ul className={cx('ui-checklist', className)} {...rest} />;
}

type CheckItemProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  /** CheckItem.Title, CheckItem.Detail e CheckItem.Aside */
  children: ReactNode;
};

/** A linha inteira é o rótulo: clicar em qualquer ponto marca a caixa. */
function CheckItemRoot({ checked, onCheckedChange, disabled, children }: CheckItemProps) {
  return (
    <li>
      <label className="ui-check">
        <input
          type="checkbox"
          className="ui-check-input"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onCheckedChange(e.target.checked)}
        />
        <span className="ui-check-box" aria-hidden="true">
          <IconCheck {...ICON} />
        </span>
        {children}
      </label>
    </li>
  );
}

/** Título e detalhe ficam juntos numa coluna; o Aside vai à direita. */
function CheckItemContent({ children }: { children: ReactNode }) {
  return <span className="ui-check-content">{children}</span>;
}

function CheckItemTitle({ children }: { children: ReactNode }) {
  return <span className="ui-check-title">{children}</span>;
}

function CheckItemDetail({ children }: { children: ReactNode }) {
  return <span className="ui-check-detail">{children}</span>;
}

function CheckItemAside({ children }: { children: ReactNode }) {
  return <span className="ui-check-aside">{children}</span>;
}

export const CheckItem = Object.assign(CheckItemRoot, {
  Content: CheckItemContent,
  Title: CheckItemTitle,
  Detail: CheckItemDetail,
  Aside: CheckItemAside,
});
