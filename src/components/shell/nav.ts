import {
  IconCalendar, IconChartBar, IconClock, IconHelpCircle, IconHome, IconNotebook, IconPencil,
  IconPlayerPlay, IconSettings, IconStar, IconUser, type Icon,
} from '@tabler/icons-react';

export type NavItem = {
  href: string;
  label: string;
  icon: Icon;
  /** Prefixos de rota que acendem o item. Vence o prefixo mais longo entre todos os itens. */
  match: string[];
};

export const NAV_PRINCIPAL: NavItem[] = [
  { href: '/area-do-aluno', label: 'Início', icon: IconHome, match: ['/area-do-aluno'] },
  { href: '/cursos', label: 'Aulas', icon: IconPlayerPlay, match: ['/cursos'] },
  { href: '/exercicios', label: 'Questões', icon: IconPencil, match: ['/exercicios'] },
  { href: '/exercicios/simulados', label: 'Simulados', icon: IconClock, match: ['/exercicios/simulados'] },
  { href: '/cursos/plano', label: 'Plano', icon: IconCalendar, match: ['/cursos/plano'] },
  { href: '/exercicios/caderno', label: 'Caderno de erros', icon: IconNotebook, match: ['/exercicios/caderno'] },
  { href: '/exercicios/desempenho', label: 'Desempenho', icon: IconChartBar, match: ['/exercicios/desempenho'] },
];

export const NAV_CONTA: NavItem[] = [
  // Ainda não há tela própria de conquistas: o link leva a /dashboard ("Seu progresso"),
  // mas o item não acende lá. Quando /conquistas existir, troque href e match.
  { href: '/dashboard', label: 'Conquistas', icon: IconStar, match: [] },
  { href: '/configuracoes', label: 'Configurações', icon: IconSettings, match: ['/configuracoes'] },
  { href: '/ajuda', label: 'Ajuda', icon: IconHelpCircle, match: ['/ajuda'] },
];

/** Barra inferior do celular: cinco destinos, agrupando o resto. */
export const NAV_CELULAR: NavItem[] = [
  { href: '/area-do-aluno', label: 'Início', icon: IconHome, match: ['/area-do-aluno'] },
  { href: '/cursos', label: 'Aulas', icon: IconPlayerPlay, match: ['/cursos'] },
  { href: '/exercicios', label: 'Questões', icon: IconPencil, match: ['/exercicios'] },
  { href: '/cursos/plano', label: 'Plano', icon: IconCalendar, match: ['/cursos/plano'] },
  { href: '/configuracoes', label: 'Perfil', icon: IconUser, match: ['/configuracoes'] },
];

const dentro = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(prefix + '/');

/** href do item ativo: o de prefixo mais longo que casa com a rota. */
export function itemAtivo(pathname: string, itens: NavItem[]): string | null {
  let melhor: { href: string; len: number } | null = null;
  for (const item of itens) {
    for (const p of item.match) {
      if (dentro(pathname, p) && (!melhor || p.length > melhor.len)) melhor = { href: item.href, len: p.length };
    }
  }
  return melhor?.href ?? null;
}
