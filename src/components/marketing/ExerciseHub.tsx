'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { disciplines, siteConfig } from '@/config/site';
import { demoExercises } from '@/config/demo-exercises';
import { useAuth } from '../AuthContext';
import { Skeleton } from "@/components/Loading";

import { Tag } from '@/components/ui';
export default function ExerciseHub() {
  const [slug,setSlug]=useState(disciplines[0].slug);
  const [answer,setAnswer]=useState<number|null>(null);
  const [exercises,setExercises]=useState<any[]>([]);
  const [status,setStatus]=useState('loading');
  const {token}=useAuth();
  const d=disciplines.find(d=>d.slug===slug)!;
  const demo=demoExercises[slug];
  useEffect(()=>{const c=new AbortController();fetch('/api/exercicios',{signal:c.signal,headers:token?{Authorization:`Bearer ${token}`}:{}}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(rows=>{if(!Array.isArray(rows))throw Error();setExercises(rows);setStatus('ready')}).catch(e=>{if(e.name!=='AbortError')setStatus('error')});return()=>c.abort()},[token]);
  const published=exercises.filter(e=>d.categories.includes(e.conteudo_id?.categoria));
  return <div className="sc-page"><section className="sc-page-intro"><span className="sc-eyebrow">PRATICAR TAMBÉM É APRENDER</span><h1>Uma descoberta<br />a cada questão.</h1><p>Escolha uma disciplina para consultar os exercícios publicados{siteConfig.demo?' e experimentar uma questão demonstrativa':''}.</p></section><div className="sc-filter-list" role="group" aria-label="Disciplina dos exercícios">{disciplines.map(item=><button key={item.slug} aria-pressed={slug===item.slug} onClick={()=>{setSlug(item.slug);setAnswer(null)}}>{item.name}</button>)}</div>
    <section className="sc-section"><h2>{d.name}</h2>{siteConfig.demo&&demo&&<div className="sc-demo-curriculum"><Tag>Questão demonstrativa · sem registro de progresso</Tag><h3>{demo.question}</h3><div className="sc-answer-list">{demo.options.map((o,i)=><button key={o} aria-pressed={answer===i} onClick={()=>setAnswer(i)}><span>{String.fromCharCode(65+i)}</span>{o}</button>)}</div>{answer!==null&&<div className="sc-empty" role="status"><strong>{answer===demo.answer?'Isso mesmo':'Vamos revisar?'}</strong><p>{demo.explanation}</p><button className="sc-text-link" onClick={()=>setAnswer(null)}>Tentar novamente</button></div>}</div>}
    <h3 style={{marginTop:35}}>Exercícios publicados</h3>{status==='loading'?<Skeleton variant="rows" count={3} label="Carregando exercícios" />:status==='error'?<p role="alert">Não foi possível carregar os exercícios. Atualize a página para tentar novamente.</p>:published.length?<div className="sc-subject-grid">{published.map(e=><Link className="sc-subject" href={`/exercicios/${slug}/${e._id}`} key={e._id}><h3>{e.titulo}</h3><p>{e.questoes?.length||0} questões · {e.conteudo_id?.nome}</p><span className="sc-subject-link">Abrir exercício ↗</span></Link>)}</div>:<p className="sc-empty">Ainda não há exercícios publicados nesta disciplina.</p>}</section>
    <div className="sc-bottom-link"><Link href="/exercicios/desempenho">Consultar mapa de desempenho em Matemática →</Link><Link href="/exercicios/simulados">Explorar simulados de Matemática →</Link></div>
  </div>;
}
