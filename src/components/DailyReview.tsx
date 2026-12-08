'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { disciplines, siteConfig } from '@/config/site';
import { demoExercises } from '@/config/demo-exercises';
import { useAuth } from './AuthContext';
import MathText from './MathText';
import { Skeleton } from "@/components/Loading";

import { Button, ButtonLink } from '@/components/ui';
interface Course { _id: string; nome: string; categoria: string; percentual: number }
interface Exercise {
  _id: string;
  titulo: string;
  conteudo_id: { categoria?: string } | null;
  questoes: { enunciado?: string; alternativas?: Record<string, string>; imagem?: string }[];
}
interface Resolution { acerto: boolean; respostaCorreta: string; explicacao: string | null }

export default function DailyReview() {
  const { token, isInitialized } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [summary, setSummary] = useState<Record<string, { respondidas: number }>>({});
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState('');
  const [resolution, setResolution] = useState<Resolution | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isInitialized) return;
    const controller = new AbortController();
    const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
    const read = async (url: string) => {
      const response = await fetch(url, { headers, signal: controller.signal });
      if (!response.ok) throw new Error();
      return response.json();
    };
    setStatus('loading');
    setSelected('');
    setResolution(null);
    setError('');
    Promise.all([read('/api/conteudos'), read('/api/exercicios'), read('/api/exercicios/respostas-resumo')])
      .then(([contents, exercises, progress]) => {
        if (!Array.isArray(contents) || !Array.isArray(exercises)) throw new Error();
        setCourses(contents);
        const accessible = exercises.filter((item: Exercise) => item.questoes?.[0]?.enunciado && item.questoes[0].alternativas);
        // Prefer a block with unanswered questions, while respecting API access restrictions.
        setExercise(accessible.find((item: Exercise) => (progress.resumo?.[item._id]?.respondidas || 0) < item.questoes.length) || accessible[0] || null);
        setSummary(progress.resumo || {});
        setStatus('ready');
      })
      .catch(e => { if (e.name !== 'AbortError') setStatus('error'); });
    return () => controller.abort();
  }, [token, isInitialized, attempt]);

  const isDemo = status === 'ready' && !exercise && siteConfig.demo;
  const demoDiscipline = disciplines.find(d => demoExercises[d.slug]);
  const demo = demoDiscipline ? demoExercises[demoDiscipline.slug] : null;
  const question = exercise?.questoes[0];
  const title = question?.enunciado || (isDemo ? demo?.question : '');
  const alternatives = question?.alternativas || (isDemo && demo ? Object.fromEntries(demo.options.map((text, index) => [String.fromCharCode(65 + index), text])) : {});
  const completed = exercise ? summary[exercise._id]?.respondidas || 0 : 0;
  const total = exercise?.questoes.length || 0;
  const percentage = total ? Math.round(completed / total * 100) : 0;
  const subject = disciplines.find(d => d.categories.includes(exercise?.conteudo_id?.categoria || ''));
  const nextCourses = courses.filter(course => (course.percentual || 0) < 100).filter((course, index, pending) => {
    const discipline = disciplines.find(d => d.categories.includes(course.categoria))?.slug || course.categoria;
    return pending.findIndex(item => (disciplines.find(d => d.categories.includes(item.categoria))?.slug || item.categoria) === discipline) === index;
  }).slice(0, 3);

  async function reveal() {
    if (!selected || saving) return;
    setError('');
    if (isDemo && demo) {
      const correct = String.fromCharCode(65 + demo.answer);
      setResolution({ acerto: selected === correct, respostaCorreta: correct, explicacao: demo.explanation });
      return;
    }
    if (!exercise) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/exercicios/${exercise._id}/responder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ questaoIndex: 0, alternativa: selected }),
      });
      if (!response.ok) throw new Error();
      setResolution(await response.json());
      if (token) {
        const progress = await fetch('/api/exercicios/respostas-resumo', { headers: { Authorization: `Bearer ${token}` } });
        if (progress.ok) setSummary((await progress.json()).resumo || {});
      }
    } catch { setError('Não foi possível consultar a resolução. Tente novamente.'); }
    finally { setSaving(false); }
  }

  return <section className="daily-review" aria-labelledby="daily-title">
    <header className="daily-heading"><div><h1 id="daily-title">Revisão de hoje</h1><p>Retome um conceito e avance na sua preparação.</p></div><Link href="/dashboard">Meu progresso ↗</Link></header>
    {status === 'loading' && <Skeleton variant="question" label="Carregando sua revisão" />}
    {status === 'error' && <div className="daily-question" role="alert"><p>Não foi possível carregar os conteúdos.</p><Button variant="primary" onClick={() => setAttempt(n => n + 1)}>Tentar novamente</Button></div>}
    {status === 'ready' && <div className="daily-question">
      <div className="daily-question-heading"><span>{isDemo ? `${demoDiscipline?.name} · questão demonstrativa` : subject?.name || exercise?.conteudo_id?.categoria || 'Sua revisão'}</span><span>{isDemo ? `${resolution ? 1 : 0} de 1 questão revisada nesta amostra` : total ? `${completed} de ${total} questões respondidas neste bloco` : 'Explore uma revisão'}</span></div>
      {(total > 0 || isDemo) && <progress max="100" value={isDemo ? (resolution ? 100 : 0) : percentage} aria-label={isDemo ? 'Progresso da revisão demonstrativa' : 'Progresso no bloco de exercícios'} />}
      {title ? <><h2><MathText>{title}</MathText></h2>{question?.imagem && <img className="daily-question-image" src={question.imagem} alt="Figura da questão" />}
        <fieldset className="daily-options" disabled={saving || !!resolution}><legend>Escolha uma alternativa</legend>{Object.entries(alternatives).filter(([,text]) => text).map(([key,text]) => <label key={key} className={selected === key ? 'chosen' : ''}><input type="radio" name="daily-answer" value={key} checked={selected === key} onChange={() => setSelected(key)} /><span>{key}</span><MathText>{text}</MathText></label>)}</fieldset>
        {!resolution && <Button variant="primary" onClick={reveal} disabled={!selected || saving}>{saving ? 'Consultando…' : 'Ver resolução'}</Button>}
        {error && <p role="alert">{error}</p>}
        {resolution && <div className="daily-resolution" role="status"><h3>{resolution.acerto ? 'Resposta correta' : `A alternativa correta é ${resolution.respostaCorreta}`}</h3><MathText>{resolution.explicacao || 'O professor ainda não adicionou uma explicação a esta questão.'}</MathText><button className="sc-text-link" onClick={() => { setSelected(''); setResolution(null); }}>Rever a questão</button></div>}
        {isDemo && <p className="sc-demo-note">Amostra da plataforma. Esta atividade não registra progresso.</p>}
      </> : <div><h2>Sua próxima revisão começa aqui</h2><p>As questões aparecerão quando houver exercícios disponíveis para seu acesso.</p><ButtonLink variant="primary" href="/cursos">Explore as disciplinas →</ButtonLink></div>}
    </div>}
    <div className="daily-next-heading"><h2>Próximas revisões por matéria</h2><Link href="/cursos">Todas as disciplinas →</Link></div>
    <div className="daily-next">{nextCourses.map(course => <Link href={`/cursos/conteudo/${course._id}`} key={course._id}><span>{disciplines.find(d => d.categories.includes(course.categoria))?.name || course.categoria}</span><h3>{course.nome}</h3><progress max="100" value={course.percentual || 0} aria-label={`Progresso em ${course.nome}`} /><p>{course.percentual || 0}% das aulas concluídas</p></Link>)}</div>
    {status === 'ready' && courses.length > 0 && !nextCourses.length && <p className="daily-empty">Você concluiu as aulas disponíveis. Explore os exercícios para continuar revisando.</p>}
    {status === 'ready' && !courses.length && <p className="daily-empty">Seus conteúdos aparecerão aqui conforme forem publicados. <Link href="/cursos">Conheça as disciplinas disponíveis.</Link></p>}
  </section>;
}
