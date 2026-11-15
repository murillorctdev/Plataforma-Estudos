import SiteShell from '@/components/SiteShell';
import DisciplineGrid from '@/components/marketing/DisciplineGrid';
import { siteConfig } from '@/config/site';
export const metadata = { title: 'Disciplinas | ' + siteConfig.name };
export default function Page() { return <SiteShell><div className="sc-page"><section className="sc-page-intro"><span className="sc-eyebrow">UM ESPAÇO PARA CADA DESCOBERTA</span><h1>Explore as disciplinas</h1><p>Linguagens, ciências humanas, natureza e matemática. Escolha por onde começar e encontre seu próximo passo.</p></section><section className="sc-section sc-section-first"><DisciplineGrid />{siteConfig.demo && <p className="sc-demo-note">Catálogo de demonstração. As aulas publicadas aparecem dentro de cada disciplina; as trilhas de exemplo são identificadas como demonstrativas.</p>}</section></div></SiteShell>; }
