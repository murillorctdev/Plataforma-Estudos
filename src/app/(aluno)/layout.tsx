import Link from 'next/link';
import type { ReactNode } from 'react';
import { siteConfig } from '@/config/site';
import { LogoSimbolo } from '@/components/Logo';
import { AlunoBottomNav, AlunoNav } from '@/components/shell/AlunoNav';
import { AlunoConta } from '@/components/shell/AlunoConta';
import { AlunoStatus } from '@/components/shell/AlunoStatus';
import { BuscaGlobal } from '@/components/shell/BuscaGlobal';
import { CascaConteudo, CascaModais } from '@/components/shell/contexto';
import '@/components/shell/shell.css';

/**
 * Casca da área do aluno (Server Component). A estrutura é estática; só o
 * menu (rota ativa), a conta, a busca e o status do topo rodam no cliente.
 * Autenticação continua nas telas e nas APIs (id do aluno sempre do token).
 */
export default function AlunoLayout({ children }: { children: ReactNode }) {
  return (
    <div className="aluno-shell">
      <a className="aluno-pular" href="#conteudo">
        Pular para o conteúdo
      </a>

      <aside className="aluno-side">
        <Link href="/area-do-aluno" className="aluno-marca">
          <LogoSimbolo size={28} />
          {siteConfig.name}
        </Link>
        <AlunoNav />
        <AlunoConta />
      </aside>

      <header className="aluno-top">
        <Link href="/area-do-aluno" className="aluno-marca aluno-marca-topo">
          <LogoSimbolo size={28} />
          <span>{siteConfig.name}</span>
        </Link>
        <BuscaGlobal />
        <AlunoStatus />
      </header>

      <main id="conteudo" className="aluno-conteudo" tabIndex={-1}>
        <CascaConteudo>{children}</CascaConteudo>
      </main>

      <AlunoBottomNav />
      <CascaModais />
    </div>
  );
}
