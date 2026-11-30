"use client";
import { siteConfig } from '@/config/site';


import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { IconPlayerPlayFilled, IconPencil, IconClockHour4, IconCheck, IconArrowRight, IconSparkles, IconChevronLeft, IconChevronRight, IconPlayerSkipForward, IconArrowsExchange, IconRefresh, IconHourglassLow } from "@tabler/icons-react";
import { useAuth } from "../AuthContext";
import { useConfirmacao } from "../ConfirmDialog";
import {
  AREA_INFO,
  buscarExerciciosPorConteudo,
  buscarPlano,
  contaNoProgresso,
  DIA_CURTO,
  DIA_LONGO,
  DIA_TITULO,
  DIAS_PADRAO,
  moverItens,
  somarDias,
  diaDaSemana,
  diasEntre,
  duracao,
  fmtDia,
  hrefDoItem,
  juntarNomes,
  type ExercicioDoConteudo,
  type ItemPlanoUI,
  type RespostaPlano,
  type SemanaPlanoUI,
} from "./util";
import RitmoDoPlano from "./RitmoDoPlano";
import "./plano.css";
import { Skeleton } from "@/components/Loading";

type Aba = "semana" | "plano";

export default function PlanoEstudo() {
  const router = useRouter();
  const params = useSearchParams();
  const { token, isLoggedIn, isInitialized } = useAuth();
  const [dados, setDados] = useState<RespostaPlano | null>(null);
  const [carregando, setCarregando] = useState(true);
  const { confirmar, dialogo } = useConfirmacao();
  const recarregarRef = useRef<() => Promise<void>>(async () => {});
  const aba: Aba = params.get("aba") === "plano" ? "plano" : "semana";

  useEffect(() => {
    if (!isInitialized) return;
    if (!token) { setCarregando(false); return; }
    let cancelado = false;
    const carregar = () => buscarPlano(token).then((r) => { if (!cancelado) { setDados(r); setCarregando(false); } });
    recarregarRef.current = async () => { await carregar(); };
    carregar();
    // Volta atualizado quando o aluno conclui algo em outra aba/tela
    window.addEventListener("activityCompleted", carregar);
    window.addEventListener("focus", carregar);
    return () => { cancelado = true; window.removeEventListener("activityCompleted", carregar); window.removeEventListener("focus", carregar); };
  }, [isInitialized, token]);

  const trocarAba = (a: Aba) => router.replace(a === "plano" ? "/cursos/plano?aba=plano" : "/cursos/plano", { scroll: false });

  const apagar = async () => {
    if (!token) return;
    if (!(await confirmar({ titulo: "Apagar seu plano?", mensagem: "O que você já estudou continua salvo.", confirmarTexto: "Apagar plano", perigo: true }))) return;
    await fetch("/api/plano", { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
    router.push("/cursos");
  };

  if (isInitialized && !isLoggedIn) {
    return (
      <div className="page"><section className="pl-page">
        <div className="pl-box">
          <h3>Entre na sua conta para ver seu plano</h3>
          <Link className="pl-cta" href="/login">Entrar</Link>
        </div>
      </section></div>
    );
  }

  if (carregando || !isInitialized) {
    return <div className="page"><section className="pl-page"><Skeleton variant="panel" count={4} label="Carregando seu plano" /></section></div>;
  }

  const plano = dados?.plano;
  if (!plano) {
    return (
      <div className="page"><section className="pl-page">
        <div className="pl-box">
          <h3>Você ainda não tem um plano</h3>
          <p>Escolha o vestibular e a data da prova, e o {siteConfig.name} monta o cronograma dia a dia até lá.</p>
          <Link className="pl-cta" href="/cursos/plano/novo">Gerar meu plano de estudos</Link>
        </div>
      </section></div>
    );
  }

  return (
    <div className="page">
      <section className="pl-page">
        <Link href="/cursos" className="pl-help" style={{ textDecoration: "none", display: "block" }}>← Cursos</Link>
        <div className="pl-tabs" role="group" aria-label="Visão do plano">
          <button id="aba-semana" aria-pressed={aba === "semana"} onClick={() => trocarAba("semana")}>Minha semana</button>
          <button id="aba-plano" aria-pressed={aba === "plano"} onClick={() => trocarAba("plano")}>Plano completo</button>
        </div>
        {aba === "semana"
          ? <MinhaSemana dados={dados!} onAtualizar={() => recarregarRef.current()} />
          : <PlanoCompleto dados={dados!} onApagar={apagar} />}
      </section>
      {dialogo}
    </div>
  );
}

/* ── Minha semana ── */
type ItemDia = ItemPlanoUI & { pendente?: boolean };

function MinhaSemana({ dados, onAtualizar }: { dados: RespostaPlano; onAtualizar: () => Promise<void> }) {
  const { token } = useAuth();
  // Exercícios de cada conteúdo, para o botão "Praticar" no cabeçalho de cada tema
  const [exerciciosPorConteudo, setExerciciosPorConteudo] = useState<Map<string, ExercicioDoConteudo>>(new Map());
  useEffect(() => {
    let cancelado = false;
    buscarExerciciosPorConteudo(token).then((m) => { if (!cancelado) setExerciciosPorConteudo(m); });
    return () => { cancelado = true; };
  }, [token]);
  const [diaEscolhido, setDiaEscolhido] = useState<string | null>(null);
  const [semanaVista, setSemanaVista] = useState<number | null>(null);
  const [pulando, setPulando] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; destino?: string; desfazer?: { keys: string[]; para: string }[] } | null>(null);
  const plano = dados.plano!;
  const { hoje, semanaAtual } = dados;
  const nomes = juntarNomes(plano.nomes);
  const diasAteProva = diasEntre(hoje, plano.dataProva);

  if (semanaAtual >= plano.semanas.length) {
    return (
      <div className="pl-box" style={{ marginTop: "1rem" }}>
        <h3>A data da prova já passou</h3>
        <p>Se for prestar outra prova, monte um plano novo.</p>
        <Link className="pl-cta" href="/cursos/plano/novo">Montar novo plano</Link>
      </div>
    );
  }
  // Dá para olhar a semana atual e as próximas
  const idxAtual = Math.max(0, semanaAtual);
  const idx = Math.min(plano.semanas.length - 1, Math.max(idxAtual, semanaVista ?? idxAtual));
  const semana = plano.semanas[idx];
  const naAtual = idx === idxAtual;
  const anteriorSemana = idx > idxAtual ? plano.semanas[idx - 1] : null;
  const proximaSemana = plano.semanas[idx + 1] || null;

  // Cronograma maior que os dias de estudo até a prova: dias agrupados
  const todosItens = plano.semanas.flatMap((s) => s.itens);
  const totalDias = Math.max(0, ...todosItens.map((i) => i.diaNumero || 0));
  const diasDeEstudo = new Set(todosItens.filter((i) => i.diaNumero).map((i) => i.dia)).size;
  const agrupado = diasDeEstudo < totalDias;

  // O que ficou de semanas anteriores (só o obrigatório)
  const atrasadosAntes = plano.semanas.slice(0, idxAtual).flatMap((s) => s.itens.filter((i) => contaNoProgresso(i) && !i.feito));

  const dias = [0, 1, 2, 3, 4, 5, 6].map((k) => somarDias(semana.inicio, k));
  const diasEstudo = plano.diasSemana.length ? plano.diasSemana : DIAS_PADRAO;
  const estuda = (d: string) => diasEstudo.includes(diaDaSemana(d));
  // Cada item fica no dia em que foi programado, mesmo que o dia já tenha passado
  const porDia: Record<string, ItemDia[]> = {};
  semana.itens.forEach((i) => { (porDia[i.dia] ||= []).push(i.dia < hoje && !i.feito && contaNoProgresso(i) ? { ...i, pendente: true } : i); });
  const contaveis = (d: string) => (porDia[d] || []).filter(contaNoProgresso);

  // Aparecem os dias com conteúdo (inclusive os que já passaram) e hoje, se for dia de estudo
  const temConteudo = (s: SemanaPlanoUI, d: string) => s.itens.some((i) => i.dia === d);
  const diasVisiveis = (s: SemanaPlanoUI) =>
    [0, 1, 2, 3, 4, 5, 6].map((k) => somarDias(s.inicio, k)).filter((d) => temConteudo(s, d) || (d === hoje && estuda(d)));
  const visiveis = diasVisiveis(semana);
  const padrao =
    (visiveis.includes(hoje) ? hoje : null) ||
    visiveis.find((d) => d > hoje) ||
    visiveis.at(-1) ||
    hoje;
  const dia = diaEscolhido && visiveis.includes(diaEscolhido) ? diaEscolhido : padrao;
  const pos = visiveis.indexOf(dia);
  // No começo/fim da semana, as setas passam para a semana vizinha
  const ultimoDia = (s: SemanaPlanoUI) => diasVisiveis(s).at(-1) ?? s.inicio;
  const primeiroDia = (s: SemanaPlanoUI) => diasVisiveis(s)[0] ?? s.inicio;
  const anterior = pos > 0 ? visiveis[pos - 1] : anteriorSemana ? ultimoDia(anteriorSemana) : null;
  const seguinte = pos >= 0 && pos < visiveis.length - 1 ? visiveis[pos + 1] : proximaSemana ? primeiroDia(proximaSemana) : null;
  const rotuloVazio = (d: string) => (d === plano.dataProva ? "Dia da prova" : "Dia livre");
  const proximoComItens = visiveis.find((d) => d > dia && porDia[d]?.some((i) => !i.feito));

  // Dias desta semana que já passaram e ainda têm algo obrigatório por fazer
  const diasPendentes = visiveis.filter((d) => d < hoje && contaveis(d).some((i) => !i.feito));
  const qtdPendentes = diasPendentes.reduce((n, d) => n + contaveis(d).filter((i) => !i.feito).length, 0);
  const trocaSemana = (d: string | null) => !!d && !dias.includes(d);

  const doDia = porDia[dia] || [];
  const contaDia = contaveis(dia);
  const feitosDia = contaDia.filter((i) => i.feito).length;
  const minDia = contaDia.reduce((n, i) => n + i.minutos, 0);
  // "Pular dia" leva o dia inteiro que falta (inclusive opcionais), para ele não se partir
  const pendentes = doDia.filter((i) => !i.feito);
  const pendentesObrig = pendentes.filter(contaNoProgresso);

  // Para onde vai o dia pulado: o próximo dia de estudo antes da prova
  let destino: string | null = null;
  for (let k = 1; k <= 14 && dia >= hoje; k++) {
    const d = somarDias(dia, k);
    if (d >= plano.dataProva) break;
    if (estuda(d)) { destino = d; break; }
  }
  const nomeDestino = destino ? `${DIA_LONGO[diaDaSemana(destino)]}, ${fmtDia(destino)}` : "";

  const pularDia = async () => {
    if (!token || !destino || !pendentes.length) return;
    setPulando(true);
    const desfazer = Object.entries(
      pendentes.reduce<Record<string, string[]>>((acc, i) => { (acc[i.dia] ||= []).push(i.key); return acc; }, {})
    ).map(([para, keys]) => ({ para, keys }));
    const erro = await moverItens(token, [{ keys: pendentes.map((i) => i.key), para: destino }]);
    if (!erro) await onAtualizar();
    setPulando(false);
    setAviso(erro
      ? { texto: erro }
      : { texto: `O que faltava deste dia foi para ${nomeDestino}.`, destino, desfazer });
  };

  const desfazer = async () => {
    if (!token || !aviso?.desfazer) return;
    setPulando(true);
    const erro = await moverItens(token, aviso.desfazer);
    if (!erro) await onAtualizar();
    setPulando(false);
    setAviso(erro ? { texto: erro } : null);
  };

  const irPara = (d: string) => {
    const w = plano.semanas.findIndex((s) => d >= s.inicio && d <= s.fim);
    if (w >= 0) setSemanaVista(w);
    setDiaEscolhido(d);
    setAviso(null);
  };
  const voltarParaHoje = () => { setSemanaVista(null); setDiaEscolhido(null); setAviso(null); };

  const todos = semana.itens.filter(contaNoProgresso);
  const feitos = todos.filter((i) => i.feito).length;
  const minTotal = todos.reduce((n, i) => n + i.minutos, 0);
  const minFeitos = todos.filter((i) => i.feito).reduce((n, i) => n + i.minutos, 0);
  const pct = todos.length ? feitos / todos.length : 0;
  const R = 22, C = 2 * Math.PI * R;
  const proxima = proximaSemana;
  const proximasSubs = proxima ? [...new Set(proxima.itens.filter((i) => i.topicoTitulo && i.tipo !== "revisao").map((i) => i.topicoTitulo!))] : [];

  return (
    <>
      <div className="pl-week-top" style={{ marginTop: ".8rem" }}>
        <div>
          <span className="pl-eyebrow">Cursos · {naAtual ? "Minha semana" : "Próximas semanas"}</span>
          <h1 className="pl-title">{semana.final ? "Semana da prova" : `Semana ${semana.numero} de ${plano.semanas.length}`}</h1>
          <p className="pl-lead">
            {fmtDia(semana.inicio)}–{fmtDia(semana.fim)} · faltam {diasAteProva} {diasAteProva === 1 ? "dia" : "dias"} para a {nomes}
            {!naAtual && <> · <button className="pl-link" onClick={voltarParaHoje}>Voltar para esta semana</button></>}
          </p>
        </div>
        {todos.length > 0 && (
          <div className="pl-ring">
            <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r={R} fill="none" stroke="var(--border)" strokeWidth="5" />
              <circle cx="28" cy="28" r={R} fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round"
                strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 28 28)" />
              <text x="28" y="32" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="12" fontWeight="600" fill="var(--text)">{Math.round(pct * 100)}%</text>
            </svg>
            <div><b>{feitos} de {todos.length}</b><small>{duracao(minFeitos)} de {duracao(minTotal)} na semana</small></div>
          </div>
        )}
      </div>

      {semana.final && (
        <div className="pl-notice">
          <IconSparkles size={16} />
          <span>Semana da prova: termine a revisão geral e a correção dos erros. Boa prova.</span>
        </div>
      )}

      {naAtual && agrupado && (
        <div className="pl-notice">
          <IconSparkles size={16} />
          <span>
            Até a prova há mais temas do que dias de estudo, por isso alguns dias têm mais de um tema.
            Estudando mais dias por semana, cada dia fica mais leve.
          </span>
        </div>
      )}

      {naAtual && atrasadosAntes.length > 0 && (
        <details className="pl-spare" style={{ marginTop: "1rem" }}>
          <summary>Ficou de semanas anteriores · {atrasadosAntes.length} {atrasadosAntes.length === 1 ? "item" : "itens"}</summary>
          <div className="pl-items" style={{ marginTop: ".6rem" }}>
            {atrasadosAntes.slice(0, 12).map((it) => <LinhaItem key={it.key} it={it} />)}
          </div>
          {atrasadosAntes.length > 12 && <p className="pl-help" style={{ margin: ".5rem 0 0" }}>e mais {atrasadosAntes.length - 12}. Veja todos em Plano completo.</p>}
        </details>
      )}

      {naAtual && (
        <RitmoDoPlano
          plano={plano}
          hoje={hoje}
          token={token}
          onAtualizar={onAtualizar}
          onReplanejado={(texto, desfazer) => setAviso({ texto, desfazer })}
        />
      )}

      {/* Um dia por vez: nome do dia em destaque, setas e a faixa com os dias que têm aula */}
      {visiveis.length > 0 ? (
      <div className="pl-daynav">
        <div className="pl-daynav-top">
          <button className="pl-arrow" id="dia-anterior" onClick={() => anterior && irPara(anterior)} disabled={!anterior} aria-label={trocaSemana(anterior) ? "Semana anterior" : "Dia anterior"}>
            <IconChevronLeft size={18} />
          </button>
          <div className="pl-daynav-title">
            <h2>
              {DIA_TITULO[diaDaSemana(dia)]}, {fmtDia(dia)}
              {dia === hoje && <span className="pl-hoje">Hoje</span>}
            </h2>
            <p>
              {doDia.length === 0
                ? rotuloVazio(dia)
                : contaDia.length === 0
                ? "Só itens opcionais ou em produção"
                : feitosDia === contaDia.length
                ? `Tudo feito neste dia · ${duracao(minDia)}`
                : `${contaDia.length} ${contaDia.length === 1 ? "item" : "itens"} · ${duracao(minDia)} · ${feitosDia} ${feitosDia === 1 ? "feito" : "feitos"}`}
            </p>
          </div>
          <button className="pl-arrow" id="dia-seguinte" onClick={() => seguinte && irPara(seguinte)} disabled={!seguinte} aria-label={trocaSemana(seguinte) ? "Próxima semana" : "Próximo dia"}>
            <IconChevronRight size={18} />
          </button>
        </div>

        <div className="pl-strip" role="group" aria-label="Dias da semana">
          {visiveis.map((d) => {
            const itens = contaveis(d);
            const ok = itens.filter((i) => i.feito).length;
            return (
              <button
                key={d}
                id={`dia-${d}`}
                className={[d === hoje && "hoje", !porDia[d]?.length && "livre"].filter(Boolean).join(" ")}
                aria-pressed={d === dia}
                onClick={() => irPara(d)}
                aria-label={`${DIA_TITULO[diaDaSemana(d)]}, ${fmtDia(d)}${itens.length ? `, ${ok} de ${itens.length} feitos` : `, ${rotuloVazio(d).toLowerCase()}`}`}
              >
                <span className="d">{DIA_CURTO[diaDaSemana(d)]}</span>
                <span className="n">{Number(d.slice(8))}</span>
                <span className="p">{itens.length > 0 && <i style={{ width: `${(ok / itens.length) * 100}%` }} className={ok === itens.length ? "ok" : ""} />}</span>
              </button>
            );
          })}
        </div>
      </div>
      ) : (
        <div className="pl-box" style={{ marginTop: "1.3rem", padding: "1.5rem" }}>
          <p style={{ margin: 0 }}>{semana.final ? "Semana da prova. Revise o que errou e boa prova." : "Nenhuma aula para fazer nesta semana."}</p>
        </div>
      )}

      {aviso && (
        <div className="pl-notice" role="status">
          <IconPlayerSkipForward size={16} />
          <span style={{ flex: 1 }}>{aviso.texto}</span>
          {aviso.destino && aviso.destino !== dia && (
            <button className="pl-link" onClick={() => irPara(aviso.destino!)}>Ver {DIA_LONGO[diaDaSemana(aviso.destino)]}</button>
          )}
          {aviso.desfazer && <button className="pl-link" onClick={desfazer} disabled={pulando}>Desfazer</button>}
        </div>
      )}

      {dia >= hoje && diasPendentes.length > 0 && (
        <div className="pl-notice">
          <IconArrowRight size={16} />
          <span style={{ flex: 1 }}>
            Ficou pendente: {qtdPendentes} {qtdPendentes === 1 ? "item" : "itens"} de {juntarNomes(diasPendentes.map((d) => DIA_LONGO[diaDaSemana(d)]))}.
          </span>
          <button className="pl-link" onClick={() => irPara(diasPendentes[0])}>Ver {DIA_LONGO[diaDaSemana(diasPendentes[0])]}</button>
        </div>
      )}

      {visiveis.length > 0 && (doDia.length > 0 ? (
        <DiasDoCronograma itens={doDia} exercicios={exerciciosPorConteudo} />
      ) : (
        <div className="pl-box" style={{ marginTop: "1rem", padding: "1.5rem" }}>
          {dia === plano.dataProva ? (
            <p style={{ margin: 0 }}>Dia da prova. Boa prova.</p>
          ) : dia < hoje ? (
            <p style={{ margin: 0 }}>Nada ficou marcado para este dia.</p>
          ) : proximoComItens ? (
            <>
              <p style={{ margin: "0 0 .8rem" }}>Dia livre. O próximo estudo é {DIA_LONGO[diaDaSemana(proximoComItens)]}, {fmtDia(proximoComItens)}.</p>
              <button className="pl-ghost" onClick={() => irPara(proximoComItens)}>Ver {DIA_LONGO[diaDaSemana(proximoComItens)]}</button>
            </>
          ) : (
            <p style={{ margin: 0 }}>Dia livre. Sem mais estudo planejado nesta semana.</p>
          )}
        </div>
      ))}

      {pendentesObrig.length > 0 && dia >= hoje && (
        <div className="pl-skip">
          <span>{destino
            ? <>Não vai dar {dia === hoje ? "hoje" : `na ${DIA_LONGO[diaDaSemana(dia)]}`}? O que falta passa para <b>{nomeDestino}</b>.</>
            : "Não há outro dia de estudo antes da prova para passar este dia."}</span>
          <button className="pl-ghost" id="pular-dia" onClick={pularDia} disabled={!destino || pulando}>
            <IconPlayerSkipForward size={15} />
            {pulando ? "Pulando..." : "Pular dia"}
          </button>
        </div>
      )}

      {proximasSubs.length > 0 && (
        <div className="pl-next">
          Próxima semana: <b>{proximasSubs.slice(0, 2).join("; ")}</b>
          {proximasSubs.length > 2 && ` e mais ${proximasSubs.length - 2}`}
          {proxima!.itens.some((i) => i.tipo === "revisao") && " · com revisão"}
          {" · "}<button className="pl-link" onClick={() => irPara(primeiroDia(proxima!))}>Ver semana {proxima!.numero}</button>
        </div>
      )}

      <div className="pl-bottom">
        <Link className="pl-ghost" href="/cursos/plano/novo" id="trocar-vestibular">
          <IconArrowsExchange size={15} />
          Trocar vestibular
        </Link>
      </div>
    </>
  );
}

/** Os dias do cronograma que caem neste dia de estudo (normalmente 1): tópico, aulas centrais e aprofundamento. */
function DiasDoCronograma({ itens, exercicios }: { itens: ItemDia[]; exercicios: Map<string, ExercicioDoConteudo> }) {
  const grupos: { numero: number | undefined; itens: ItemDia[] }[] = [];
  itens.forEach((i) => {
    const g = grupos.find((x) => x.numero === i.diaNumero);
    if (g) g.itens.push(i); else grupos.push({ numero: i.diaNumero, itens: [i] });
  });
  return (
    <>
      {grupos.map((g) => {
        const primeiro = g.itens[0];
        const revisao = !primeiro.topico && primeiro.tipo === "revisao";
        const titulo = primeiro.topicoTitulo || (revisao ? primeiro.titulo : "");
        const centrais = g.itens.filter((i) => !i.aprofundamento);
        const extras = g.itens.filter((i) => i.aprofundamento);
        // Exercícios do conteúdo principal do tema (a 1ª aula central que tiver um conteúdo ligado)
        const conteudoPrincipal = centrais.find((i) => i.tipo === "aula" && i.conteudoId)?.conteudoId;
        const exercicioDoTema = conteudoPrincipal ? exercicios.get(conteudoPrincipal) : undefined;
        return (
          <div key={`${g.numero}-${primeiro.key}`} className="pl-cron">
            {g.numero && (
              <div className="pl-cron-head">
                <span className="pl-cron-tit">{titulo}</span>
                {primeiro.opcional && <span className="pl-tag">opcional</span>}
                {exercicioDoTema && primeiro.moduloSlug && (
                  <Link href={`/exercicios/${primeiro.moduloSlug}/${exercicioDoTema.exercicioId}`} className="pl-ex-btn">
                    <IconPencil size={13} />
                    Exercícios <span className="pl-mono">· {exercicioDoTema.total}</span>
                  </Link>
                )}
              </div>
            )}
            <div className="pl-items">
              {centrais.map((it) => <LinhaItem key={it.key} it={it} />)}
            </div>
            {extras.length > 0 && (
              <details className="pl-aprof">
                <summary>Aprofundamento opcional · {extras.length} {extras.length === 1 ? "aula" : "aulas"}</summary>
                <div className="pl-items">
                  {extras.map((it) => <LinhaItem key={it.key} it={it} exercicio={it.conteudoId ? exercicios.get(it.conteudoId) : undefined} />)}
                </div>
              </details>
            )}
          </div>
        );
      })}
    </>
  );
}

function LinhaItem({ it, exercicio }: { it: ItemPlanoUI & { pendente?: boolean }; exercicio?: ExercicioDoConteudo }) {
  const Icone = it.emProducao ? IconHourglassLow
    : it.tipo === "aula" ? IconPlayerPlayFilled
    : it.tipo === "correcao" ? IconRefresh
    : it.tipo === "exercicio" || it.tipo === "revisao" ? IconPencil
    : IconClockHour4;
  const area = it.area ? AREA_INFO[it.area] : null;
  const href = hrefDoItem(it);
  const conteudo = (
    <>
      <span className="pl-check" aria-label={it.emProducao ? "Em produção" : it.feito ? "Feito" : "Pendente"}><IconCheck size={12} stroke={3} /></span>
      <span className="pl-type"><Icone size={15} /></span>
      <span className="t">
        {it.titulo}
        <small>{area && <i className="pl-dot" style={{ background: area.cor }} />}{it.subtitulo}</small>
      </span>
      <span className="r">
        {it.emProducao ? <span className="pl-tag">em produção</span> : it.minutos > 0 && <span className="pl-mono">{duracao(it.minutos)}</span>}
        {it.pendente && !it.feito && <span className="pl-late">pendente</span>}
      </span>
    </>
  );
  const classe = `pl-item${it.feito ? " feito" : ""}${it.emProducao ? " producao" : ""}`;
  // A linha inteira já é um link para a aula — o botão de exercícios fica ao lado, fora desse link
  return (
    <div className="pl-item-row">
      {href ? <Link href={href} className={classe}>{conteudo}</Link> : <div className={classe}>{conteudo}</div>}
      {exercicio && it.moduloSlug && (
        <Link
          href={`/exercicios/${it.moduloSlug}/${exercicio.exercicioId}`}
          className="pl-item-ex"
          aria-label={`Exercícios de ${it.subtitulo} · ${exercicio.total} questões`}
          title={`Exercícios de ${it.subtitulo} · ${exercicio.total} questões`}
        >
          <IconPencil size={14} />
        </Link>
      )}
    </div>
  );
}

/* ── Plano completo ── */
function PlanoCompleto({ dados, onApagar }: { dados: RespostaPlano; onApagar: () => void }) {
  const plano = dados.plano!;
  const { semanaAtual } = dados;
  const nomes = juntarNomes(plano.nomes);
  const itens = plano.semanas.flatMap((s) => s.itens);
  const totalDias = Math.max(0, ...itens.map((i) => i.diaNumero || 0));
  const datasPorDia = new Map<number, string>();
  itens.forEach((i) => { if (i.diaNumero) datasPorDia.set(i.diaNumero, i.dia); });
  const diasDeEstudo = new Set(datasPorDia.values()).size;
  const agrupado = diasDeEstudo < totalDias;
  const totalTemas = new Set(itens.filter((i) => i.topico && i.topico < 71).map((i) => i.topico)).size;
  const numeros = (filtro: (i: ItemPlanoUI) => boolean) => new Set(itens.filter(filtro).map((i) => i.diaNumero)).size;
  const diasRevisao = numeros((i) => i.tipo === "revisao" && !i.topico);
  const diasProducao = numeros((i) => i.tipo === "producao");
  const diasOpcionais = numeros((i) => !!i.opcional);

  const aulasPorArea: Record<string, number> = {};
  itens.forEach((i) => { if (i.tipo === "aula" && !i.aprofundamento && i.area) aulasPorArea[i.area] = (aulasPorArea[i.area] || 0) + 1; });
  const totalAulas = Object.values(aulasPorArea).reduce((n, v) => n + v, 0) || 1;

  return (
    <>
      <div className="pl-plan-top" style={{ marginTop: ".8rem" }}>
        <div>
          <span className="pl-eyebrow">Cursos · Meu plano</span>
          <h1 className="pl-title">Rumo à {nomes}</h1>
          <div className="pl-meta">
            <span>Prova em <b>{fmtDia(plano.dataProva)}</b></span>
            <span><b>{totalTemas}</b> temas</span>
            <span><b>{plano.semanas.length}</b> semanas</span>
            <span><b>{plano.diasSemana.length}</b> dias de estudo por semana</span>
          </div>
        </div>
      </div>

      <div className="pl-callout">
        <span className="ic"><IconSparkles size={16} /></span>
        <div>
          {plano.foraDoPlano.length > 0 || agrupado ? (
            <>
              Não coube tudo até a prova.
              {plano.foraDoPlano.length > 0 && <> {plano.foraDoPlano.length} {plano.foraDoPlano.length === 1 ? "tópico opcional ficou" : "tópicos opcionais ficaram"} de fora (lista no fim da página).</>}
              {agrupado && <> Por isso, alguns dias têm mais de um tema.</>}
            </>
          ) : (
            <>Seu plano tem <b className="pl-mono">{totalTemas}</b> temas seguindo o que mais cai na {nomes}: um tema por dia, revisões ao longo do caminho e, no fim, o simulado e a correção.</>
          )}
          <small>
            {diasRevisao} {diasRevisao === 1 ? "dia" : "dias"} de revisão
            {diasOpcionais > 0 && ` · ${diasOpcionais} ${diasOpcionais === 1 ? "tópico opcional" : "tópicos opcionais"}`}
            {diasProducao > 0 && ` · ${diasProducao} ${diasProducao === 1 ? "dia" : "dias"} com conteúdo em produção`}
            {agrupado || plano.foraDoPlano.length ? " · Com mais dias de estudo por semana, cabe mais. Ajuste em “Refazer plano”." : ""}
          </small>
        </div>
      </div>

      <div className="pl-dist">
        <div className="pl-dist-head"><h4>Aulas do plano por área</h4></div>
        <div className="pl-bar" role="img" aria-label="Aulas do plano por área">
          {Object.entries(AREA_INFO).filter(([id]) => aulasPorArea[id]).map(([id, a]) => (
            <i key={id} style={{ width: `${((aulasPorArea[id] / totalAulas) * 100).toFixed(1)}%`, background: a.cor }} />
          ))}
        </div>
        <div className="pl-legend">
          {Object.entries(AREA_INFO).map(([id, a]) => (
            <div key={id}><i className="pl-dot" style={{ background: a.cor }} />{a.curto} <b>{aulasPorArea[id] || 0}</b></div>
          ))}
        </div>
      </div>

      <div className="pl-weeks">
        {plano.semanas.map((s, idx) => <LinhaSemana key={s.numero} s={s} atual={idx === semanaAtual} passou={idx < semanaAtual} />)}
      </div>

      {plano.foraDoPlano.length > 0 && (
        <details className="pl-spare">
          <summary>Ficaram de fora · {plano.foraDoPlano.length} {plano.foraDoPlano.length === 1 ? "tópico opcional" : "tópicos opcionais"}</summary>
          <ul>
            {plano.foraDoPlano.map((f) => <li key={f.conteudo}>{f.conteudo}</li>)}
          </ul>
        </details>
      )}

      <div className="pl-actions">
        <Link className="pl-ghost" href="/cursos/plano/novo">Refazer plano</Link>
        <button className="pl-ghost danger" onClick={onApagar}>Apagar plano</button>
      </div>
    </>
  );
}

function LinhaSemana({ s, atual, passou }: { s: SemanaPlanoUI; atual: boolean; passou: boolean }) {
  const conta = s.itens.filter(contaNoProgresso);
  const feitos = conta.filter((i) => i.feito).length;
  const completa = conta.length > 0 && feitos === conta.length;
  const topicos: { titulo: string; area: string | null; opcional?: boolean }[] = [];
  s.itens.forEach((i) => {
    if (i.topico && !topicos.find((x) => x.titulo === i.topicoTitulo)) topicos.push({ titulo: i.topicoTitulo!, area: i.area, opcional: i.opcional });
  });
  const revisoes = new Set(s.itens.filter((i) => i.tipo === "revisao" && !i.topico).map((i) => i.diaNumero)).size;
  const aulas = s.itens.filter((i) => i.tipo === "aula" && !i.aprofundamento).length;
  const reta = s.itens.some((i) => i.topico === 71 || i.topico === 72);
  const temas = topicos.filter((x) => !/^Simulado completo|^Correção do simulado/.test(x.titulo)).length;
  return (
    <div className={`pl-wk${atual ? " cur" : ""}${passou && completa ? " pass" : ""}`}>
      <div className="when"><b style={s.final ? { color: "var(--green)" } : undefined}>Semana {s.numero}</b><span>{fmtDia(s.inicio)}–{fmtDia(s.fim)}</span></div>
      <div className="focus">
        <div className="subs">
          {topicos.length === 0 && <span style={{ color: "var(--text-dim)" }}>{revisoes ? "Revisão" : s.final ? "Semana da prova" : "Sem estudo"}</span>}
          {topicos.slice(0, 3).map((x) => (
            <span key={x.titulo}>{x.area && AREA_INFO[x.area] && <i className="pl-dot" style={{ background: AREA_INFO[x.area].cor }} />}{x.titulo}{x.opcional ? " (opcional)" : ""}</span>
          ))}
          {topicos.length > 3 && <span style={{ color: "var(--text-dim)" }}>+{topicos.length - 3}</span>}
        </div>
        <div className="nums">{temas} {temas === 1 ? "tema" : "temas"} · {aulas} aulas{revisoes ? ` · ${revisoes} ${revisoes === 1 ? "revisão" : "revisões"}` : ""} · {feitos}/{conta.length} feitos</div>
      </div>
      <div className="badges">
        {atual && <span className="pl-badge now">Esta semana</span>}
        {completa && <span className="pl-badge ok">Concluída</span>}
        {reta && <span className="pl-badge sim">Simulado</span>}
        {s.final && <span className="pl-badge fin">Semana da prova</span>}
      </div>
    </div>
  );
}
