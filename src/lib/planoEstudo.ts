/**
 * Plano de Estudos — segue o cronograma mestre (data/cronogramaMestre.ts)
 * filtrado pelas bancas escolhidas, um dia do cronograma por dia de estudo.
 *
 * `montarPlano` é puro (recebe o catálogo pronto), para dar para testar sem
 * banco. `carregarCatalogo` monta esse catálogo a partir do banco de dados, e
 * `calcularFeitos` descobre o que o aluno já fez — o plano não guarda
 * "feito": isso sai do progresso real de aulas e questões respondidas.
 *
 * Regras do cronograma:
 *  - tópicos na ordem do mestre; obrigatório em qualquer banca escolhida = obrigatório;
 *  - depois de cada 6 dias de conteúdo (opcionais contam), 1 dia de revisão com
 *    20 questões — primeiro das bancas escolhidas (alternando), depois dos tópicos daqueles dias;
 *  - Simulado e Correção são sempre os dois últimos dias; revisão que cairia entre eles vai antes;
 *  - não cabe até a prova: saem primeiro os opcionais (do fim para o começo); se ainda não
 *    couber, dias do cronograma são agrupados no mesmo dia de estudo (o aluno é avisado);
 *  - sobra tempo: os dias livres viram revisão, antes do simulado.
 *
 * Datas são sempre strings "YYYY-MM-DD" (dia no fuso de Brasília).
 */
import { AREAS } from "@/data/areas";
import { CURRICULO } from "@/data/curriculo";
import { CRONOGRAMA_MESTRE, situacaoDoTopico, type Banca, type RefAula, type TopicoMestre } from "@/data/cronogramaMestre";
import { getVestibular, type PerfilVestibular } from "@/data/vestibulares";

export const MIN_POR_QUESTAO = 3;
export const QUESTOES_REVISAO = 20;
export const QUESTOES_REVISAO_GERAL = 30;
const MIN_CORRECAO = 30;

export type TipoItem = "aula" | "exercicio" | "simulado" | "revisao" | "correcao" | "producao";

export interface QuestaoRef { exercicioId: string; questaoIndex: number; banca: string }

export interface ItemPlano {
  key: string;
  tipo: TipoItem;
  refId: string;
  titulo: string;
  subtitulo: string;
  area: string | null;
  moduloSlug: string | null;
  conteudoId?: string;
  ordem?: number;
  minutos: number;
  quantidade?: number;
  alvo?: number;
  ocorrencia?: number;
  dia: string;
  /** Número do dia no cronograma do aluno (1, 2, 3…). */
  diaNumero?: number;
  /** Nº do tópico no cronograma mestre e o título dele. */
  topico?: number;
  topicoTitulo?: string;
  /** Tópico opcional para as bancas escolhidas. */
  opcional?: boolean;
  /** Aula extra de um dia de conteúdo (as centrais são as obrigatórias). */
  aprofundamento?: boolean;
  /** Tema ainda sem conteúdo no site (não conta como pendente). */
  emProducao?: boolean;
  /** Revisão: questões escolhidas para o dia. */
  questoes?: QuestaoRef[];
  /** Correção: key da revisão geral cujos erros serão revistos. */
  revisaoDe?: string;
}

export interface SemanaPlano {
  numero: number;
  inicio: string;
  fim: string;
  final: boolean;
  itens: ItemPlano[];
}

export interface EntradaPlano {
  vestibulares: string[];
  dataProva: string;
  horasSemana: number;
  diasSemana: number[];
  hoje: string;
}

export interface AulaCat { id: string; titulo: string; minutos: number; ordem: number; conteudoId: string; conteudo: string; moduloSlug: string; area: string }
export interface QuestaoCat { exercicioId: string; questaoIndex: number; banca: string | null; bancaTag: Banca | null; conteudo: string }
export interface Catalogo {
  /** Chave: `${conteúdo}::${título da aula}`. */
  aulas: Record<string, AulaCat>;
  questoes: QuestaoCat[];
}

export interface PlanoGerado {
  perfis: PerfilVestibular[];
  inicio: string;
  semanas: SemanaPlano[];
  /** Tópicos opcionais que não couberam até a prova. */
  foraDoPlano: { conteudo: string; area: string; aulas: number }[];
  aulasNoPlano: number;
  aulasTotal: number;
  /** Diagnóstico (não é salvo): dias do cronograma, dias de estudo e aulas não encontradas. */
  diasPlano: number;
  diasEstudo: number;
  aulasNaoEncontradas: string[];
}

/* ── Datas (somente dia, em UTC para aritmética estável) ── */
const toUTC = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d); };
const fromUTC = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const addDias = (iso: string, n: number) => fromUTC(toUTC(iso) + n * 86400000);
export const diaDaSemana = (iso: string) => new Date(toUTC(iso)).getUTCDay();
export const diasEntre = (a: string, b: string) => Math.round((toUTC(b) - toUTC(a)) / 86400000);

/** Hoje no fuso de Brasília, como "YYYY-MM-DD". */
export function hojeBrasilia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** Segunda-feira da semana de `iso`. */
export const segundaDaSemana = (iso: string) => addDias(iso, -((diaDaSemana(iso) + 6) % 7));

export function duracaoEmMinutos(duracao: string | undefined): number {
  if (!duracao) return 10;
  const partes = duracao.split(":").map(Number);
  if (partes.some(isNaN)) return 10;
  const seg = partes.length === 3 ? partes[0] * 3600 + partes[1] * 60 + partes[2] : partes[0] * 60 + (partes[1] || 0);
  return Math.max(1, Math.ceil(seg / 60));
}

/** Dias de estudo quando o aluno não escolhe: segunda a sexta (valores de getDay()). */
export const DIAS_PADRAO = [1, 2, 3, 4, 5];
export const ehDiaDaSemana = (d: number) => Number.isInteger(d) && d >= 0 && d <= 6;

/** Banca pelo começo do enunciado: "(FUVEST-SP) ..." → "FUVEST". */
const TAG_POR_BANCA: Record<string, Banca> = { ENEM: "E", FUVEST: "F", UNICAMP: "C", UNESP: "N", UFPR: "P", UFRGS: "G", UTFPR: "T" };
export function bancaDoEnunciado(enunciado: string): string | null {
  const m = /^\s*\(([^)]+)\)/.exec(enunciado || "");
  if (!m) return null;
  // "(ENEM 2025 · 2º dia · Q136)" → ENEM; "(FUVEST-SP - Adaptada)" → FUVEST
  return m[1].trim().split(/[\s·]/)[0].replace(/-.*$/, "").toUpperCase() || null;
}

/* ── Sequência de dias ── */
type Passo =
  | { tipo: "topico"; t: TopicoMestre; opcional: boolean }
  | { tipo: "revisao"; extra?: boolean };

/** Tópicos na ordem, com 1 revisão depois de cada 6; Simulado e Correção sempre por último. */
function sequenciar(topicos: { t: TopicoMestre; opcional: boolean }[]): Passo[] {
  const passos: Passo[] = [];
  topicos.forEach((x, i) => {
    passos.push({ tipo: "topico", ...x });
    if ((i + 1) % 6 === 0 && i < topicos.length - 1) passos.push({ tipo: "revisao" });
  });
  const iSim = passos.findIndex((p) => p.tipo === "topico" && p.t.tipo === "simulado");
  if (iSim >= 0 && passos[iSim + 1]?.tipo === "revisao") {
    const [rev] = passos.splice(iSim + 1, 1);
    passos.splice(iSim, 0, rev);
  }
  return passos;
}

const ehReta = (t: TopicoMestre) => t.tipo === "simulado" || t.tipo === "correcao";

/** Tamanho do cronograma das bancas antes de encaixar no calendário (para conferência). */
export function resumoCronograma(bancas: Banca[]) {
  const topicos = CRONOGRAMA_MESTRE
    .map((t) => ({ t, sit: situacaoDoTopico(t, bancas) }))
    .filter((x) => x.sit)
    .map((x) => ({ t: x.t, opcional: x.sit === "opc" }));
  const passos = sequenciar(topicos);
  const revisoes = passos.filter((p) => p.tipo === "revisao").length;
  return {
    obrigatorios: topicos.filter((x) => !x.opcional).length,
    opcionais: topicos.filter((x) => x.opcional).length,
    revisoes,
    total: passos.length,
    /** Ordem dos dias: nº do tópico ou "R" (revisão). */
    ordem: passos.map((p) => (p.tipo === "revisao" ? "R" : String(p.t.n))),
  };
}

/* ── Geração ── */
export function montarPlano(entrada: EntradaPlano, cat: Catalogo): PlanoGerado {
  const vests = entrada.vestibulares.map(getVestibular).filter(Boolean) as NonNullable<ReturnType<typeof getVestibular>>[];
  if (!vests.length) throw new Error("Nenhum vestibular válido.");
  const perfis = [...new Set(vests.map((v) => v.perfil))];
  const bancas = [...new Set(vests.map((v) => v.banca))];
  const nomesBancas = perfis.join(", ");

  const validos = entrada.diasSemana.filter(ehDiaDaSemana);
  const dias = validos.length ? validos : [...DIAS_PADRAO];
  const diasEstudo: string[] = [];
  // Começa na segunda da semana de hoje (não em hoje): os dias já passados dessa semana
  // recebem conteúdo normalmente, em vez de empilhar tudo no 1º dia de estudo ainda por vir.
  for (let d = segundaDaSemana(entrada.hoje); d < entrada.dataProva; d = addDias(d, 1)) if (dias.includes(diaDaSemana(d))) diasEstudo.push(d);
  const N = Math.max(1, diasEstudo.length);

  // Tópicos das bancas escolhidas, na ordem do mestre
  let escolhidos = CRONOGRAMA_MESTRE
    .map((t) => ({ t, sit: situacaoDoTopico(t, bancas) }))
    .filter((x) => x.sit)
    .map((x) => ({ t: x.t, opcional: x.sit === "opc" }));
  let passos = sequenciar(escolhidos);

  // Não cabe: tira opcionais do fim para o começo
  const removidos: TopicoMestre[] = [];
  while (passos.length > N) {
    const idx = escolhidos.map((x) => x.opcional && !ehReta(x.t)).lastIndexOf(true);
    if (idx < 0) break;
    removidos.unshift(escolhidos[idx].t);
    escolhidos = escolhidos.filter((_, i) => i !== idx);
    passos = sequenciar(escolhidos);
  }
  // Sobra tempo: dias livres viram revisão, antes do simulado
  if (passos.length < N) {
    const iSim = passos.findIndex((p) => p.tipo === "topico" && p.t.tipo === "simulado");
    const extras: Passo[] = Array.from({ length: N - passos.length }, () => ({ tipo: "revisao", extra: true }));
    passos.splice(iSim >= 0 ? iSim : passos.length, 0, ...extras);
  }
  // Data de cada dia do cronograma. Se ainda não couber, agrupa dias no mesmo dia de estudo,
  // mas Simulado e Correção continuam sozinhos nos dois últimos dias de estudo.
  const P = passos.length;
  const reservaFinal = P > N && N >= 3 ? 2 : 0;
  const dataDoPasso = (i: number) => {
    if (!diasEstudo.length) return addDias(entrada.dataProva, -1);
    if (P <= N) return diasEstudo[i];
    if (reservaFinal && i >= P - reservaFinal) return diasEstudo[N - (P - i)];
    const cabe = N - reservaFinal, resto = P - reservaFinal;
    return diasEstudo[Math.floor((i * cabe) / resto)];
  };

  // Seleção de questões para as revisões
  const uso = new Map<string, number>();
  const qk = (q: { exercicioId: string; questaoIndex: number }) => `${q.exercicioId}:${q.questaoIndex}`;
  let rodada = 0;
  const escolherQuestoes = (n: number, foco: Set<string>, vistos: Set<string>): QuestaoRef[] => {
    const pegas: QuestaoCat[] = [];
    const ja = new Set<string>();
    const aleatorio = new Map<string, number>();
    const ordenar = (lista: QuestaoCat[]) => lista
      .map((q) => { if (!aleatorio.has(qk(q))) aleatorio.set(qk(q), Math.random()); return q; })
      .sort((a, b) => (uso.get(qk(a)) || 0) - (uso.get(qk(b)) || 0)
        || Number(foco.has(b.conteudo)) - Number(foco.has(a.conteudo))
        || aleatorio.get(qk(a))! - aleatorio.get(qk(b))!);
    const pegar = (q: QuestaoCat) => { if (pegas.length < n && !ja.has(qk(q))) { pegas.push(q); ja.add(qk(q)); } };
    const daBanca = (q: QuestaoCat) => !!q.bancaTag && bancas.includes(q.bancaTag) && vistos.has(q.conteudo);
    // 1ª passada: só inéditas — bancas escolhidas (alternando; a que começa gira a cada revisão),
    // depois as dos tópicos daqueles dias
    const inedita = (q: QuestaoCat) => !uso.get(qk(q));
    const filas = bancas.map((b) => ordenar(cat.questoes.filter((q) => q.bancaTag === b && daBanca(q) && inedita(q))));
    for (let i = rodada; pegas.length < n && filas.some((f) => f.length); i++) {
      const q = filas[i % filas.length].shift();
      if (q) pegar(q);
    }
    ordenar(cat.questoes.filter((q) => foco.has(q.conteudo) && inedita(q))).forEach(pegar);
    // 2ª passada (acabaram as inéditas): repete as menos usadas, com a banca só como desempate
    if (pegas.length < n) {
      cat.questoes
        .filter((q) => daBanca(q) || foco.has(q.conteudo))
        .map((q) => { if (!aleatorio.has(qk(q))) aleatorio.set(qk(q), Math.random()); return q; })
        .sort((a, b) => (uso.get(qk(a)) || 0) - (uso.get(qk(b)) || 0)
          || Number(daBanca(b)) - Number(daBanca(a))
          || aleatorio.get(qk(a))! - aleatorio.get(qk(b))!)
        .forEach(pegar);
    }
    rodada++;
    pegas.forEach((q) => uso.set(qk(q), (uso.get(qk(q)) || 0) + 1));
    return pegas.map((q) => ({ exercicioId: q.exercicioId, questaoIndex: q.questaoIndex, banca: q.banca || "sem banca" }));
  };

  // Monta os itens de cada dia
  const areaDoConteudo = (refs: RefAula[]) => refs.map((r) => cat.aulas[`${r[0]}::${r[1]}`]).find(Boolean)?.area ?? null;
  const conteudosDo = (t: TopicoMestre) => new Set([...t.aulas, ...(t.aprofundamento || [])].map((r) => r[0]));
  const aulasNaoEncontradas: string[] = [];
  const itens: ItemPlano[] = [];
  const vistos = new Set<string>();
  let foco = new Set<string>();
  let chaveRevisaoGeral = "";
  let aulasNoPlano = 0, aulasTotal = 0;

  passos.forEach((p, i) => {
    const n = i + 1;
    const dia = dataDoPasso(i);
    const base = { dia, diaNumero: n, area: null as string | null, moduloSlug: null as string | null, refId: "" };

    if (p.tipo === "revisao") {
      const qs = escolherQuestoes(QUESTOES_REVISAO, p.extra ? vistos : foco, vistos);
      const titulo = p.extra ? "Revisão geral" : "Revisão dos últimos temas";
      itens.push({
        ...base, key: `d${n}:r`, tipo: "revisao", titulo, questoes: qs, quantidade: qs.length,
        subtitulo: qs.length ? `${qs.length} questões · prioridade ${nomesBancas}` : "Ainda sem questões destes tópicos no site: revise as aulas",
        minutos: qs.length * MIN_POR_QUESTAO, emProducao: qs.length === 0,
      });
      if (!p.extra) foco = new Set();
      return;
    }

    const { t, opcional } = p;
    const comum = { ...base, topico: t.n, topicoTitulo: t.titulo, opcional: opcional || undefined };

    if (t.tipo === "simulado") {
      itens.push({ ...comum, key: `d${n}:p`, tipo: "producao", titulo: `Simulado completo ${nomesBancas} (prova anterior)`, subtitulo: "Em produção · hoje é revisão geral", minutos: 0, emProducao: true });
      const qs = escolherQuestoes(QUESTOES_REVISAO_GERAL, vistos, vistos);
      chaveRevisaoGeral = `d${n}:rg`;
      itens.push({
        ...comum, key: chaveRevisaoGeral, tipo: "revisao", titulo: "Revisão geral do plano", questoes: qs, quantidade: qs.length,
        subtitulo: qs.length ? `${qs.length} questões · prioridade ${nomesBancas}` : "Ainda sem questões no site", minutos: qs.length * MIN_POR_QUESTAO, emProducao: qs.length === 0,
      });
      return;
    }
    if (t.tipo === "correcao") {
      itens.push({
        ...comum, key: `d${n}:c`, tipo: "correcao", titulo: "Correção: refaça as questões que errou na revisão geral", subtitulo: "Revisão dos erros",
        minutos: MIN_CORRECAO, revisaoDe: chaveRevisaoGeral || undefined, emProducao: !chaveRevisaoGeral || undefined,
      });
      return;
    }

    // Dia de conteúdo
    conteudosDo(t).forEach((c) => { foco.add(c); vistos.add(c); });
    const resolver = (refs: RefAula[], aprof: boolean) => refs.forEach((r) => {
      const a = cat.aulas[`${r[0]}::${r[1]}`];
      if (!a) { aulasNaoEncontradas.push(`${t.n}. ${r[0]} › ${r[1]}`); return; }
      itens.push({
        ...comum, key: `d${n}:a:${a.id}`, tipo: "aula", refId: a.id, titulo: a.titulo, subtitulo: a.conteudo,
        area: a.area, moduloSlug: a.moduloSlug, conteudoId: a.conteudoId, ordem: a.ordem, minutos: a.minutos,
        aprofundamento: aprof || undefined,
      });
      aulasTotal++;
      if (!aprof) aulasNoPlano++;
    });
    const antes = itens.length;
    resolver(t.aulas, false);
    resolver(t.aprofundamento || [], true);
    if (itens.length === antes) {
      itens.push({
        ...comum, key: `d${n}:p`, tipo: "producao", titulo: t.titulo, area: areaDoConteudo(t.aulas),
        subtitulo: t.tipo === "segunda-fase" ? "Prática de 2ª fase · em produção" : "Conteúdo em produção", minutos: 0, emProducao: true,
      });
    }
  });

  // Semanas (segunda a domingo) até a da prova
  const inicio = segundaDaSemana(entrada.hoje);
  const semanas: SemanaPlano[] = [];
  for (let ini = inicio, k = 1; ini <= entrada.dataProva; ini = addDias(ini, 7), k++) {
    const fim = addDias(ini, 6);
    const final = entrada.dataProva <= fim;
    semanas.push({ numero: k, inicio: ini, fim: final ? entrada.dataProva : fim, final, itens: itens.filter((it) => it.dia >= ini && it.dia <= fim) });
  }

  return {
    perfis,
    inicio,
    semanas,
    foraDoPlano: removidos.map((t) => ({ conteudo: `${t.n}. ${t.titulo}`, area: areaDoConteudo(t.aulas) || "", aulas: t.aulas.length })),
    aulasNoPlano,
    aulasTotal,
    diasPlano: passos.length,
    diasEstudo: diasEstudo.length,
    aulasNaoEncontradas,
  };
}

/* ── Banco ── */
export async function carregarCatalogo(): Promise<Catalogo> {
  const { ConteudoModel, AulaModel, ExercicioModel } = await import("@/lib/models");
  const areaDoModulo: Record<string, string> = {};
  AREAS.forEach((a) => a.moduleSlugs.forEach((slug) => { areaDoModulo[slug] = a.id; }));

  const conteudos: any[] = await ConteudoModel.find({}).select("_id nome categoria").lean();
  const aulasDb: any[] = await AulaModel.find({}).select("_id titulo duracao ordem conteudo_id").sort({ ordem: 1 }).lean();

  const aulas: Record<string, AulaCat> = {};
  const nomeDoConteudo: Record<string, string> = {};
  for (const m of CURRICULO) {
    for (const s of m.submodulos) {
      const c = conteudos.find((x) => x.nome === s.nome && x.categoria === m.nome);
      if (!c) continue;
      nomeDoConteudo[String(c._id)] = s.nome;
      aulasDb.filter((a) => String(a.conteudo_id) === String(c._id)).forEach((a) => {
        const chave = `${s.nome}::${a.titulo}`;
        if (aulas[chave]) return; // nome repetido: vale o primeiro, na ordem do currículo
        aulas[chave] = {
          id: String(a._id), titulo: a.titulo, minutos: duracaoEmMinutos(a.duracao), ordem: a.ordem,
          conteudoId: String(c._id), conteudo: s.nome, moduloSlug: m.slug, area: areaDoModulo[m.slug],
        };
      });
    }
  }

  const exercicios: any[] = await ExercicioModel.find({}).select("_id conteudo_id questoes.enunciado").lean();
  const questoes: QuestaoCat[] = [];
  exercicios.forEach((e) => {
    const conteudo = nomeDoConteudo[String(e.conteudo_id)];
    if (!conteudo) return;
    (e.questoes || []).forEach((q: any, idx: number) => {
      const banca = bancaDoEnunciado(q.enunciado);
      questoes.push({ exercicioId: String(e._id), questaoIndex: idx, banca, bancaTag: banca ? TAG_POR_BANCA[banca] ?? null : null, conteudo });
    });
  });

  return { aulas, questoes };
}

/** Respostas do aluno às questões das revisões (a partir de `desde`): "exercicio:indice" → acertou. */
export async function respostasDasRevisoes(itens: ItemPlano[], userId: string, desde?: Date): Promise<Map<string, boolean>> {
  const { ExercicioRespostaModel } = await import("@/lib/models");
  const { isValidId } = await import("./db/ids");
  const exIds = [...new Set(itens.flatMap((i) => (i.questoes || []).map((q) => q.exercicioId)))];
  const mapa = new Map<string, boolean>();
  if (!exIds.length) return mapa;
  const resp: any[] = await ExercicioRespostaModel.find({
    user_id: userId,
    exercicio_id: { $in: exIds.filter((id) => isValidId(id)) },
    ...(desde ? { updatedAt: { $gte: desde } } : {}),
  }).select("exercicio_id questaoIndex correta").lean();
  resp.forEach((r) => mapa.set(`${r.exercicio_id}:${r.questaoIndex}`, !!r.correta));
  return mapa;
}

/** Chaves (`item.key`) dos itens do plano que o aluno já concluiu. */
export async function calcularFeitos(plano: { semanas: SemanaPlano[]; createdAt?: Date }, userId: string): Promise<Set<string>> {
  const { ProgressoModel } = await import("@/lib/models");
  const itens = plano.semanas.flatMap((s) => s.itens);
  const feitos = new Set<string>();

  const aulaIds = [...new Set(itens.filter((i) => i.tipo === "aula").map((i) => i.refId))];
  if (aulaIds.length) {
    const prog: any[] = await ProgressoModel.find({ user_id: userId, aula_id: { $in: aulaIds }, concluido: true }).select("aula_id").lean();
    const ok = new Set(prog.map((p) => String(p.aula_id)));
    itens.forEach((i) => { if (i.tipo === "aula" && ok.has(i.refId)) feitos.add(i.key); });
  }

  // Revisão: todas as questões respondidas depois de o plano ser gerado.
  // Correção: revisão geral feita e nenhuma questão dela ainda errada.
  const respostas = await respostasDasRevisoes(itens, userId, plano.createdAt);
  const chave = (q: QuestaoRef) => `${q.exercicioId}:${q.questaoIndex}`;
  itens.forEach((i) => {
    if (i.tipo === "revisao" && i.questoes?.length && i.questoes.every((q) => respostas.has(chave(q)))) feitos.add(i.key);
  });
  itens.forEach((i) => {
    if (i.tipo !== "correcao" || !i.revisaoDe || !feitos.has(i.revisaoDe)) return;
    const rev = itens.find((x) => x.key === i.revisaoDe);
    if (rev?.questoes?.every((q) => respostas.get(chave(q)) === true)) feitos.add(i.key);
  });

  return feitos;
}
