'use client';
import Link from 'next/link';
import { useState } from 'react';
import { siteConfig } from '@/config/site';

import { Button, Tag } from '@/components/ui';
export default function DemoPlans() {
  const [plan,setPlan] = useState('Essencial');
  return <div className="sc-page"><section className="sc-page-intro"><span className="sc-eyebrow">UM CAMINHO PARA CADA ROTINA</span><h1>Escolha como estudar</h1><p>Conheça uma apresentação de planos para o {siteConfig.name}. Valores, disciplinas incluídas e condições serão definidos pela equipe.</p><Tag>Planos demonstrativos · sem cobrança</Tag></section><section className="sc-section sc-section-first"><div className="sc-subject-grid">{['Essencial','Completo','Acompanhamento'].map((name,i) => <article className="sc-subject" key={name}><span className="sc-eyebrow">OPÇÃO {i+1}</span><h3>{name}</h3><p>{['Uma seleção de disciplinas para começar sua preparação.','Uma proposta para reunir diferentes matérias em sua rotina.','Uma proposta de estudos com os recursos escolhidos pelo cursinho.'][i]}</p><strong>Valores a definir</strong><Button type="button" aria-pressed={plan===name} variant="primary" style={{ marginTop: 24 }} onClick={()=>setPlan(name)}>{plan===name?'Selecionado':'Conhecer esta opção'}</Button></article>)}</div><div className="sc-empty" style={{marginTop:24}} role="status"><h3>Você está explorando: {plan}</h3><p>Esta seleção é apenas uma prévia. Nenhuma assinatura será criada e nenhum pagamento será solicitado.</p><Link className="sc-text-link" href="/cursos">Explore as disciplinas disponíveis →</Link></div></section></div>;
}
