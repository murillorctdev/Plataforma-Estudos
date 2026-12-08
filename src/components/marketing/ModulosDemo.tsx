'use client';
import { useState } from 'react';
import { MODULOS_DEMO } from '@/data/modulosDemo';
import videos from '@/data/modulosDemo.videos.json';
import padrao from '@/data/modulosDemo.padrao.json';

import { Tag } from '@/components/ui';
type Video = { url: string; titulo: string; canal: string; duracao: string };
const VIDEOS = videos as Record<string, Video>;
/** Vídeo geral da matéria, usado enquanto a aula não tem um vídeo específico. */
const PADRAO = padrao as Record<string, Video>;
const idDe = (url: string) => url.match(/v=([\w-]{11})/)?.[1];

function AulaVideo({ chave, titulo, slug }: { chave: string; titulo: string; slug: string }) {
  const [aberto, setAberto] = useState(false);
  const v = VIDEOS[chave] || PADRAO[slug];
  const id = v && idDe(v.url);
  if (!id) return <li className="sc-demo-aula"><span>{titulo}</span><small>Vídeo em breve</small></li>;
  return <li className="sc-demo-aula">
    <span>{titulo}</span><small>{v.duracao} · {v.canal}</small>
    {aberto
      ? <div className="sc-demo-video"><iframe src={`https://www.youtube.com/embed/${id}`} title={titulo} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" /></div>
      : <button type="button" className="sc-demo-play" onClick={() => setAberto(true)}><img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" width={320} height={180} loading="lazy" /><span>▶ Assistir aula</span></button>}
  </li>;
}

export default function ModulosDemo({ slug, nome }: { slug: string; nome: string }) {
  const d = MODULOS_DEMO.find(x => x.slug === slug);
  if (!d) return null;
  return <div className="sc-demo-curriculum">
    <Tag>Conteúdo demonstrativo</Tag>
    <h3>10 módulos para começar {nome.toLowerCase()}</h3>
    <p>Aulas de amostra com vídeos públicos do YouTube, para mostrar como o curso fica organizado.</p>
    {d.modulos.map((mod, i) => <details key={mod.nome}>
      <summary><span>{String(i + 1).padStart(2, '0')}</span>{mod.nome}<b aria-hidden="true">+</b></summary>
      <div><p>{mod.descricao}</p><ul className="sc-demo-aulas">{mod.aulas.map((a, j) => <AulaVideo key={a.titulo} chave={`${mod.categoria || d.categoria}|${mod.nome}|${j + 1}`} titulo={a.titulo} slug={d.slug} />)}</ul></div>
    </details>)}
  </div>;
}
