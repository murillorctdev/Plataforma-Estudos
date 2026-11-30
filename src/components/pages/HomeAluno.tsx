"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { IconArrowRight, IconArrowUpRight, IconCheck, IconCircle, IconClock, IconLock, IconNotebook, IconPencil, IconPlayerPlayFilled, IconTarget } from "@tabler/icons-react";
import { useAuth } from "../AuthContext";
import AreaIcon from "../AreaIcon";
import { LogoSimbolo } from "../Logo";
import { getAreaByModuleSlug } from "@/data/areas";
import { VESTIBULARES } from "@/data/vestibulares";
import { contaNoProgresso, duracao, hrefDoItem, juntarNomes, type RespostaPlano } from "@/components/plano/util";
import type { Curso } from "./HomePage";
import "./homeAluno.css";
import { Skeleton } from "@/components/Loading";

interface Etapa { nome: string; pct: number; feitas: number; total: number; href: string }
interface Props { atual?: Curso; proximos: Curso[]; cursos: Curso[]; etapas: Etapa[]; idxEtapa: number; respondidas: number; comecou: boolean }
const cursoHref = (c: Curso) => c.conteudoId ? `/cursos/${c.modulo}/${c.conteudoId}` : `/cursos/${c.modulo}`;
const aulaHref = (c: Curso) => c.ultimaAula && !c.ultimaAula.concluida ? `${cursoHref(c)}?aulaId=${c.ultimaAula.id}` : c.proximaAula ? `${cursoHref(c)}?aula=${c.proximaAula.ordem}` : cursoHref(c);

export default function HomeAluno({ atual, proximos, cursos, etapas, idxEtapa, respondidas, comecou }: Props) {
  const { user, token, isPremium } = useAuth();
  const [plano, setPlano] = useState<RespostaPlano | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [vestibular, setVestibular] = useState("enem");

  useEffect(() => {
    const controller = new AbortController();
    let current = true;
    setLoading(true); setErro(false); setPlano(null);
    fetch("/api/plano", { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal, cache: "no-store" })
      .then(async res => { if (!res.ok) throw new Error(); return res.json(); })
      .then(data => { if (current) setPlano(data); })
      .catch(() => { if (current) setErro(true); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; controller.abort(); };
  }, [token, attempt]);

  const total = cursos.reduce((n, c) => n + c.total, 0);
  const feitas = cursos.reduce((n, c) => n + c.concluidas, 0);
  const pct = total ? Math.round(feitas / total * 100) : 0;
  const terminou = total > 0 && feitas >= total;
  const aula = atual?.ultimaAula && !atual.ultimaAula.concluida ? atual.ultimaAula : atual?.proximaAula;
  const semana = plano?.plano?.semanas[plano.semanaAtual];
  const itens = semana?.itens.filter(contaNoProgresso) ?? [];
  const pendentes = itens.filter(i => !i.feito);
  const mostrados = [...pendentes, ...itens.filter(i => i.feito)].slice(0, 3);
  const feitasSemana = itens.filter(i => i.feito).length;
  const practice = [
    { nome: "Praticar questões", desc: "Escolha um assunto", href: "/exercicios", Icon: IconPencil },
    { nome: "Revisar erros", desc: "Transforme dúvidas em acertos", href: "/exercicios/caderno", Icon: IconNotebook },
    { nome: "Fazer um simulado", desc: "Treine no ritmo da prova", href: "/exercicios/simulados", Icon: IconTarget },
  ];

  return <div className="ha">
    <header className="ha-welcome">
      <div><span className="ha-eyebrow">Seu espaço de estudos</span><h1>{comecou ? "Vamos continuar" : "Vamos começar"}, {user?.nome?.split(" ")[0] || "estudante"}?</h1><p>Um passo de cada vez, mais perto da aprovação.</p></div>
    </header>

    <div className="ha-lead-grid">
      <section className="ha-card ha-lesson" aria-label="Sua próxima aula">
        <span className="ha-eyebrow">{terminou ? "Trilha concluída" : comecou ? "Retome de onde parou" : "Comece por aqui"}</span>
        <div><p className="ha-meta">{terminou ? "Você concluiu as aulas disponíveis" : atual?.nome || "Explore os cursos disponíveis"}</p><h2>{terminou ? "Hora de colocar seu conhecimento em prática" : aula?.titulo || atual?.nome || "Seu próximo passo nos estudos"}</h2></div>
        <p className="ha-meta"><IconClock size={16} aria-hidden="true" />{terminou ? "Pratique e revise no seu ritmo" : comecou ? "Continue sua jornada de estudos" : "Sua primeira aula está esperando"}</p>
        <div className="ha-lesson-actions"><Link className="ha-primary" href={terminou ? "/exercicios" : atual ? aulaHref(atual) : "/cursos"}><IconPlayerPlayFilled size={16} aria-hidden="true" />{terminou ? "Praticar questões" : comecou ? "Continuar aula" : "Começar primeira aula"}</Link><Link className="ha-link" href={atual ? cursoHref(atual) : "/cursos"}>Ver conteúdo <IconArrowUpRight size={16} /></Link></div>
      </section>
      <aside className="ha-card ha-summary" aria-label="Seu progresso acumulado"><h2>Seu progresso, em movimento</h2><div className="ha-stats"><div><strong>{feitas.toLocaleString("pt-BR")}</strong><span>aulas concluídas</span></div><div><strong>{respondidas.toLocaleString("pt-BR")}</strong><span>questões respondidas</span></div></div>
        <div><div className="ha-progress-label"><span>Progresso nas aulas</span><b>{pct}%</b></div><div className="ha-track" role="progressbar" aria-label="Progresso nas aulas" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div></div>
        {!feitas && !respondidas && <p className="ha-meta">Comece uma aula: suas conquistas aparecem aqui.</p>}
        <Link className="ha-link" href="/dashboard">Ver meu progresso <IconArrowRight size={16} /></Link>
      </aside>
    </div>

    <section className="ha-section" aria-labelledby="ha-plan-title"><div className="ha-heading"><div><h2 id="ha-plan-title">Seu próximo passo</h2><p>{semana && plano?.plano ? `${juntarNomes(plano.plano.nomes)} · Semana ${semana.numero} · ${feitasSemana} de ${itens.length} atividades concluídas` : "Um plano que acompanha seu ritmo e seu objetivo."}</p></div>{semana && <Link className="ha-link" href="/cursos/plano">Ver minha semana <IconArrowRight size={16} /></Link>}</div>
      {loading ? <Skeleton variant="rows" count={3} label="Carregando seu plano" /> : erro ? <div className="ha-card ha-plan-empty"><p role="alert">Não foi possível carregar seu plano.</p><button className="ha-secondary" onClick={() => setAttempt(n => n + 1)}>Tentar novamente</button></div> : semana ? <div className="ha-card ha-agenda">
        {mostrados.length ? mostrados.map(item => {
          const href = hrefDoItem(item);
          const proximo = item === mostrados.find(i => !i.feito);
          const content = <><span className={`ha-task-status${item.feito ? " done" : ""}`} aria-label={item.feito ? "Concluída" : "Pendente"}>{item.feito ? <IconCheck size={19} /> : <IconCircle size={19} />}</span><span className="ha-task-info"><strong className={proximo ? "marca-texto" : undefined}>{item.titulo}</strong><small>{item.subtitulo || (item.tipo === "aula" ? "Videoaula" : item.tipo === "exercicio" ? "Prática de questões" : "Plano de estudos")}</small></span><span className="ha-task-duration">{item.minutos > 0 ? duracao(item.minutos) : item.feito ? "Concluído" : "Ver atividade"}</span>{href && <IconArrowUpRight size={17} aria-hidden="true" />}</>;
          return href ? <Link key={item.key} href={href} className="ha-task">{content}</Link> : <div key={item.key} className="ha-task">{content}</div>;
        }) : <p className="ha-plan-message">Nenhuma atividade obrigatória nesta semana. Aproveite para revisar os conteúdos.</p>}
        {!!itens.length && !pendentes.length && <p className="ha-plan-message">Tudo em dia nesta semana</p>}
      </div> : plano?.plano ? <div className="ha-card ha-plan-empty"><div><h3>{plano.semanaAtual < 0 ? "Seu plano começa em breve" : "Seu plano chegou ao fim"}</h3><p>{plano.semanaAtual < 0 ? "Os primeiros temas já estão separados para você." : "Revise o que aprendeu ou prepare uma nova jornada."}</p></div><Link className="ha-primary" href={plano.semanaAtual < 0 ? "/cursos/plano" : "/cursos/plano/novo"}>{plano.semanaAtual < 0 ? "Ver meu plano" : "Montar novo plano"}</Link></div> : <div className="ha-card ha-plan-empty"><div><h3>Seu plano até a prova</h3><p>Escolha seu objetivo para organizar aulas, revisões e simulados.{!isPremium && " Disponível no Premium."}</p></div><div className="ha-plan-choice"><label htmlFor="ha-exam">Vestibular</label><select id="ha-exam" value={vestibular} onChange={e => setVestibular(e.target.value)}>{VESTIBULARES.map(v => <option key={v.id} value={v.id}>{v.nome}</option>)}</select><Link className="ha-primary" href={isPremium ? `/cursos/plano/novo?vestibular=${encodeURIComponent(vestibular)}` : "/planos"}>{isPremium ? "Montar meu plano" : "Conhecer o Premium"}<IconArrowRight size={16} /></Link></div></div>}
    </section>

    {!!proximos.length && <section className="ha-section"><div className="ha-heading"><div><h2>Na sequência da sua trilha</h2><p>Os próximos conteúdos, sem perder o caminho.</p></div><Link href="/cursos" className="ha-link">Ver todos os cursos <IconArrowRight size={16} /></Link></div><div className="ha-courses">{proximos.map(c => {
      const area = getAreaByModuleSlug(c.modulo);
      return <Link className="ha-card ha-course" key={c.nome} href={cursoHref(c)}><div className="ha-course-top">{area && <AreaIcon icone={area.icone} size={22} color="var(--accent)" />}<span>{c.total} aulas</span></div><h3>{c.nome}</h3><p>{c.moduloNome}</p><div className="ha-progress-label"><span>{c.percentual ? "Em andamento" : "Não iniciado"}</span><span>{c.percentual}%</span></div><div className="ha-track"><span style={{ width: `${c.percentual}%` }} /></div><span className="ha-link">Explorar conteúdo <IconArrowRight size={16} /></span></Link>;
    })}</div></section>}

    <section className="ha-section"><div className="ha-heading"><h2>Aprendeu? Coloque em prática.</h2><span className="ha-pill">{!isPremium && <IconLock size={14} />} {isPremium ? "Acesso Premium" : "Exclusivo Premium"}</span></div><div className="ha-practice">{practice.map(({ nome, desc, href, Icon }) => <Link key={href} href={isPremium ? href : "/planos"} className="ha-card"><Icon size={23} aria-hidden="true" /><span><strong>{nome}</strong><small>{isPremium ? desc : "Conheça os planos para desbloquear"}</small></span><IconArrowUpRight size={16} aria-hidden="true" /></Link>)}</div></section>

    <section className="ha-section"><div className="ha-heading"><div><h2>Do básico à aprovação</h2><p>{terminou ? "Você concluiu esta trilha. Continue praticando e revisando." : "Você está construindo sua base. Continue no seu ritmo."}</p></div><span className="ha-pill">{terminou ? "Trilha concluída" : `Etapa ${idxEtapa + 1} de ${etapas.length}`}</span></div><ol className="ha-path">{etapas.map((e, index) => <li key={e.nome} className={index === idxEtapa && !terminou ? "active" : e.pct === 100 ? "complete" : ""}><Link href={e.href} aria-current={index === idxEtapa && !terminou ? "step" : undefined}><strong>{e.nome}</strong><span>{e.pct === 100 ? "Concluída" : index === idxEtapa ? "Você está aqui" : `${e.feitas} de ${e.total} aulas`}</span></Link></li>)}</ol></section>
    <section className="ha-banner" aria-labelledby="ha-banner-title">
      <LogoSimbolo size={300} className="ha-banner-symbol" />
      <div className="ha-banner-copy"><h2 id="ha-banner-title">Pronto para sair do zero?</h2><p>Acesso completo às aulas, exercícios, simulados e ao plano de estudos.</p></div>
      <Link className="ha-primary" href="/planos">Ver planos <IconArrowRight size={17} aria-hidden="true" /></Link>
    </section>
  </div>;
}
