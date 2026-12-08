'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ICON } from '@/components/ui/icon';
import { NAV_CELULAR, NAV_CONTA, NAV_PRINCIPAL, itemAtivo, type NavItem } from './nav';

const TODOS = [...NAV_PRINCIPAL, ...NAV_CONTA];

function Itens({ itens, ativo }: { itens: NavItem[]; ativo: string | null }) {
  return (
    <ul className="aluno-nav-list">
      {itens.map(({ href, label, icon: Icone }) => (
        <li key={href}>
          <Link href={href} className="aluno-nav-item" aria-current={href === ativo ? 'page' : undefined}>
            <Icone {...ICON} />
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Menu da barra lateral. Só ele precisa saber a rota atual. */
export function AlunoNav() {
  const ativo = itemAtivo(usePathname() ?? '', TODOS);
  return (
    <nav className="aluno-nav" aria-label="Área do aluno">
      <Itens itens={NAV_PRINCIPAL} ativo={ativo} />
      <h2 className="aluno-nav-sec" id="aluno-nav-conta">
        Sua conta
      </h2>
      <div role="group" aria-labelledby="aluno-nav-conta">
        <Itens itens={NAV_CONTA} ativo={ativo} />
      </div>
    </nav>
  );
}

/** Barra inferior do celular e do tablet. */
export function AlunoBottomNav() {
  const ativo = itemAtivo(usePathname() ?? '', NAV_CELULAR);
  return (
    <nav className="aluno-bnav" aria-label="Área do aluno">
      <ul>
        {NAV_CELULAR.map(({ href, label, icon: Icone }) => (
          <li key={href}>
            <Link href={href} aria-current={href === ativo ? 'page' : undefined}>
              <Icone {...ICON} />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
