import { contaNoProgresso, diaDaSemana, somarDias, type ItemPlanoUI } from "./util";

export interface Ritmo {
  total: number;
  feitos: number;
  /** Quantos obrigatórios já deveriam estar feitos (dias anteriores a hoje). */
  esperados: number;
  pctFeito: number;
  pctEsperado: number;
  /** Dias já passados que ainda têm algum obrigatório por fazer. */
  diasAtrasados: number;
  /** Obrigatórios de dias passados que ficaram para trás. */
  pendentes: ItemPlanoUI[];
}

export function calcularRitmo(itens: ItemPlanoUI[], hoje: string): Ritmo {
  const obrig = itens.filter(contaNoProgresso);
  const pendentes = obrig.filter((i) => i.dia < hoje && !i.feito);
  const total = obrig.length;
  const feitos = obrig.filter((i) => i.feito).length;
  const esperados = obrig.filter((i) => i.dia < hoje).length;
  return {
    total,
    feitos,
    esperados,
    pctFeito: total ? Math.round((feitos / total) * 100) : 0,
    pctEsperado: total ? Math.round((esperados / total) * 100) : 0,
    diasAtrasados: new Set(pendentes.map((i) => i.dia)).size,
    pendentes,
  };
}

export interface DiaDoReplanejamento {
  dia: string;
  /** Temas dos dias atrasados que passam para este dia. */
  temas: string[];
  itens: number;
  minutos: number;
}

export interface PlanoDeRedistribuicao {
  movimentos: { keys: string[]; para: string }[];
  dias: DiaDoReplanejamento[];
  /** Para desfazer: cada item volta ao dia em que estava. */
  desfazer: { keys: string[]; para: string }[];
}

/**
 * Espalha os atrasos pelos próximos dias de estudo, sem mexer na data da prova.
 * Cada dia do cronograma que atrasou vai inteiro para um dia (na ordem em que aconteceu);
 * se houver mais atrasos do que dias livres, vários dias do cronograma dividem o mesmo dia.
 */
export function planejarRedistribuicao(
  pendentes: ItemPlanoUI[],
  hoje: string,
  dataProva: string,
  diasSemana: number[],
): PlanoDeRedistribuicao | null {
  if (!pendentes.length) return null;

  const grupos = new Map<string, ItemPlanoUI[]>();
  [...pendentes]
    .sort((a, b) => a.dia.localeCompare(b.dia) || (a.diaNumero ?? 0) - (b.diaNumero ?? 0))
    .forEach((i) => {
      const chave = `${i.dia}|${i.diaNumero ?? ""}`;
      grupos.set(chave, [...(grupos.get(chave) || []), i]);
    });
  const lista = [...grupos.values()];

  const livres: string[] = [];
  for (let d = hoje, n = 0; d < dataProva && n < 120 && livres.length < lista.length; d = somarDias(d, 1), n++) {
    if (diasSemana.includes(diaDaSemana(d))) livres.push(d);
  }
  if (!livres.length) return null;

  const porDia = new Map<string, DiaDoReplanejamento & { chaves: string[] }>();
  lista.forEach((g, i) => {
    const alvo = livres[lista.length <= livres.length ? i : Math.floor((i * livres.length) / lista.length)];
    const atual = porDia.get(alvo) || { dia: alvo, temas: [], itens: 0, minutos: 0, chaves: [] };
    const tema = g[0].topicoTitulo || g[0].titulo;
    if (!atual.temas.includes(tema)) atual.temas.push(tema);
    atual.itens += g.length;
    atual.minutos += g.reduce((s, x) => s + x.minutos, 0);
    atual.chaves.push(...g.map((x) => x.key));
    porDia.set(alvo, atual);
  });

  const dias = [...porDia.values()].sort((a, b) => a.dia.localeCompare(b.dia));
  const desfazerPorDia = new Map<string, string[]>();
  pendentes.forEach((i) => desfazerPorDia.set(i.dia, [...(desfazerPorDia.get(i.dia) || []), i.key]));

  return {
    movimentos: dias.map((d) => ({ keys: porDia.get(d.dia)!.chaves, para: d.dia })),
    dias: dias.map(({ dia, temas, itens, minutos }) => ({ dia, temas, itens, minutos })),
    desfazer: [...desfazerPorDia.entries()].map(([para, keys]) => ({ para, keys })),
  };
}
