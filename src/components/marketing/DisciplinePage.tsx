'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Discipline, siteConfig } from '@/config/site';
import { useAuth } from '@/components/AuthContext';
import { getModuleSlugByConteudoId } from '@/data/modules';
import ModulosDemo from './ModulosDemo';

import { Button } from '@/components/ui';
export default function DisciplinePage({ discipline: d }: { discipline: Discipline }) {
  const { token } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [status, setStatus] = useState<'loading'|'ready'|'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    fetch('/api/conteudos', { signal: controller.signal, headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(rows => { if (!Array.isArray(rows)) throw Error(); setCourses(rows.filter(c => d.categories.includes(c.categoria))); setStatus('ready'); })
      .catch(e => { if (e.name !== 'AbortError') setStatus('error'); });
    return () => controller.abort();
  }, [d, token, attempt]);
  return <div className="sc-page">
    <div className="sc-breadcrumb"><Link href="/cursos">Disciplinas</Link><span>/</span><span>{d.name}</span></div>
    <section className="sc-page-intro"><span className="sc-subject-icon sc-large-symbol" aria-hidden="true">{d.symbol}</span><span className="sc-eyebrow">SEU PRÓXIMO PASSO</span><h1>{d.name}</h1><p>{d.description}</p></section>
    <section className="sc-section"><div className="sc-section-heading"><div><span className="sc-eyebrow">SEU CONTEÚDO, BEM ORGANIZADO</span><h2>Aulas e materiais</h2></div></div>
      {status === 'loading' && <p role="status">Buscando os cursos disponíveis…</p>}
      {status === 'error' && !siteConfig.demo && <div className="sc-empty" role="alert"><p>Não foi possível carregar os cursos agora.</p><Button variant="secondary" onClick={() => setAttempt(a => a + 1)}>Tentar novamente</Button></div>}
      {status === 'ready' && courses.length > 0 && <div className="sc-subject-grid">{courses.map(c => <Link className="sc-subject" key={c._id} href={`/cursos/${getModuleSlugByConteudoId(c.nome) || d.slug}/${c._id}`}><span className="sc-eyebrow">{c.totalAulas || 0} AULAS</span><h3>{c.nome}</h3><p>{c.descricao || 'Veja as aulas e os materiais deste curso.'}</p><span className="sc-subject-link">Acessar curso ↗</span></Link>)}</div>}
      {status === 'ready' && courses.length === 0 && <p className="sc-empty">As aulas desta disciplina ainda não foram publicadas. {siteConfig.demo ? 'Abaixo você pode explorar uma amostra da organização do conteúdo.' : 'Volte em breve para conferir as novidades.'}</p>}
      {siteConfig.demo && !(status === 'ready' && courses.length > 0) && <ModulosDemo slug={d.slug} nome={d.name} />}
    </section><div className="sc-bottom-link"><Link href="/cursos">← Explorar outras disciplinas</Link><Link href="/dashboard">Ir para a área do aluno ↗</Link></div>
  </div>;
}
