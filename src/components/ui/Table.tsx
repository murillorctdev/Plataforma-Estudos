import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cx } from './icon';

type Align = 'start' | 'end';

/** Tabela com cabeçalho discreto. A legenda (caption) descreve o conteúdo para leitor de tela. */
function TableRoot({ caption, children, className }: { caption: string; children: ReactNode; className?: string }) {
  return (
    <div className={cx('ui-table-wrap', className)}>
      <table className="ui-table">
        <caption className="ui-sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr>{children}</tr>
    </thead>
  );
}

function TableBody({ children }: { children: ReactNode }) {
  return <tbody>{children}</tbody>;
}

function TableRow({ selected, ...rest }: HTMLAttributes<HTMLTableRowElement> & { selected?: boolean }) {
  return <tr data-selected={selected || undefined} aria-current={selected ? "true" : undefined} {...rest} />;
}

function TableHeaderCell({ align = 'start', ...rest }: Omit<ThHTMLAttributes<HTMLTableCellElement>, 'align'> & { align?: Align }) {
  return <th scope="col" data-align={align} {...rest} />;
}

/** numeric: fonte mono tabular (valores, datas, contagens). */
function TableCell({ align = 'start', numeric, ...rest }: Omit<TdHTMLAttributes<HTMLTableCellElement>, 'align'> & { align?: Align; numeric?: boolean }) {
  return <td data-align={align} data-numeric={numeric || undefined} {...rest} />;
}

export const Table = Object.assign(TableRoot, {
  Head: TableHead,
  Body: TableBody,
  Row: TableRow,
  HeaderCell: TableHeaderCell,
  Cell: TableCell,
});
