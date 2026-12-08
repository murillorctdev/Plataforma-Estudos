'use client';
import Link from 'next/link';
import { IconArrowRight } from '@tabler/icons-react';
import { siteConfig } from '@/config/site';
import DisciplineGrid from '@/components/marketing/DisciplineGrid';
import TeacherSection from '@/components/marketing/TeacherSection';
import StudentPreview from '@/components/marketing/StudentPreview';
import { useAuth } from '../AuthContext';
import { ButtonLink } from '@/components/ui';
export interface Curso { nome: string; modulo: string; moduloNome: string; conteudoId: string; total: number; concluidas: number; percentual: number; proximaAula: { titulo: string; duracao?: string; ordem: number } | null; ultimoAcesso: string | null; ultimaAula: { id: string; titulo: string; concluida: boolean } | null; }
export default function HomePage() {
 const { isLoggedIn } = useAuth();
 return <div className="sc-home"><section className="sc-hero sc-approved-hero">
  <div className="sc-hero-copy">
    <h1>Prepare-se para o ENEM e vestibulares</h1>
    <p>Estude com aulas, pratique com exercícios e teste seus conhecimentos com simulados.</p>
    <div className="sc-actions">
      <ButtonLink variant="primary" href="#disciplinas">Explorar disciplinas <IconArrowRight size={19} /></ButtonLink>
      <Link className="sc-text-link" href={isLoggedIn ? '/dashboard' : '/login'}>Já sou aluno ↗</Link>
    </div>
  </div>
  <StudentPreview />
</section>
<section className="sc-section sc-opening-subjects" id="disciplinas" aria-labelledby="disciplines-title">
  <div className="sc-section-heading"><h2 id="disciplines-title">Explore as disciplinas</h2><Link className="sc-text-link" href="/cursos">Todas as disciplinas →</Link></div>
  <DisciplineGrid grouped />
</section>
<section className="sc-journey"><div><span className="sc-eyebrow">MENOS PROCURA. MAIS APRENDIZADO.</span><h2>Um lugar para<br />conectar seus estudos.</h2><p>As ferramentas acompanham você, da escolha da matéria à revisão do que aprendeu.</p><Link className="sc-text-link" href="/cursos">Conheça seu espaço de estudos →</Link></div><ol>{[
 ['Encontre sua matéria', 'Navegue pelas disciplinas e escolha os conteúdos que fazem sentido para sua preparação.'],
 ['Aprenda e coloque em prática', 'Acesse as aulas publicadas e os materiais disponibilizados pelos professores. Explore também exercícios e simulados.'],
 ['Veja sua evolução', 'Entre na sua conta para retomar aulas e acompanhar o progresso dos seus estudos.'],
 ].map(([title, desc], i) => <li key={title}><span>{String(i+1).padStart(2,'0')}</span><div><h3>{title}</h3><p>{desc}</p></div></li>)}</ol></section><TeacherSection />
 <section className="sc-final-cta"><div><span className="sc-eyebrow">UM NOVO COMEÇO, TODOS OS DIAS</span><h2>Seu futuro tem<br />muito para descobrir.</h2><p>{siteConfig.name}: um espaço para aprender e seguir em frente.</p></div><ButtonLink href="/cursos" variant="secondary" size="lg" className="sc-button-light">Encontre sua próxima matéria <IconArrowRight size={19} /></ButtonLink></section></div>;
}
