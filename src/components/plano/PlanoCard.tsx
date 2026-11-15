"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "../AuthContext";
import { buscarPlano, contaNoProgresso, hrefDoItem, juntarNomes, type RespostaPlano } from "./util";
import "./plano.css";

const CHAVE_FECHADO = "cursinho_plano_card_fechado";

interface Props {
  /** Avisa ao Mapa de Matérias quais áreas o plano cobre nesta semana. */
  onAreasDaSemana?: (areas: Set<string>) => void;
}

/**
 * Card do Plano de Estudos no topo de Cursos.
 * - Sem plano: convite "Gerar meu plano de estudos" (pode ser fechado).
 * - Com plano: resumo da semana atual e atalho para a Minha semana.
 */
export default function PlanoCard({ onAreasDaSemana }: Props) {
  const { token, isLoggedIn, isInitialized } = useAuth();
  const [dados, setDados] = useState<RespostaPlano | null>(null);
  const [carregado, setCarregado] = useState(false);
  const [fechado, setFechado] = useState(false);

  useEffect(() => {
    try { setFechado(localStorage.getItem(CHAVE_FECHADO) === "1"); } catch {}
  }, []);

  useEffect(() => {
    if (!isInitialized) return;
    if (!isLoggedIn || !token) { setCarregado(true); return; }
    let cancelado = false;
    buscarPlano(token).then((r) => {
      if (cancelado) return;
      setDados(r);
      setCarregado(true);
      const semana = r?.plano?.semanas[r.semanaAtual];
      if (semana && onAreasDaSemana) {
        onAreasDaSemana(new Set(semana.itens.map((i) => i.area).filter(Boolean) as string[]));
      }
    });
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialized, isLoggedIn, token]);

  const fechar = () => { setFechado(true); try { localStorage.setItem(CHAVE_FECHADO, "1"); } catch {} };
  const reabrir = () => { setFechado(false); try { localStorage.removeItem(CHAVE_FECHADO); } catch {} };

  if (!carregado) return null;

  const plano = dados?.plano;
  if (plano) {
    const total = plano.semanas.length;
    const idx = dados!.semanaAtual;
    const semana = idx >= 0 && idx < total ? plano.semanas[idx] : null;
    const nomes = juntarNomes(plano.nomes);

    if (!semana) {
      return (
        <div className="pl-card">
          <div className="pl-card-main">
            <div className="pl-card-top">
            <span className="pl-eyebrow">Seu plano · {nomes}</span>
            <Link className="pl-link" href="/cursos/plano/novo" id="card-trocar-vestibular">Trocar vestibular</Link>
          </div>
            <h3>{idx < 0 ? "Seu plano começa na semana que vem" : "A data da prova já passou"}</h3>
            <p>{idx < 0 ? "Os primeiros temas já estão separados." : "Monte um plano novo se for prestar outra prova."}</p>
          </div>
          <Link className="pl-cta" href={idx < 0 ? "/cursos/plano" : "/cursos/plano/novo"}>
            {idx < 0 ? "Ver meu plano" : "Montar novo plano"}
          </Link>
        </div>
      );
    }

    const conta = semana.itens.filter(contaNoProgresso);
    const feitos = conta.filter((i) => i.feito).length;
    const pct = conta.length ? Math.round((feitos / conta.length) * 100) : 0;
    const proximo = conta.find((i) => !i.feito && hrefDoItem(i));
    return (
      <div className="pl-card">
        <div className="pl-card-main">
          <div className="pl-card-top">
            <span className="pl-eyebrow">Seu plano · {nomes}</span>
            <Link className="pl-link" href="/cursos/plano/novo" id="card-trocar-vestibular">Trocar vestibular</Link>
          </div>
          <h3>{semana.final ? "Semana da prova" : `Semana ${semana.numero} de ${total}`}</h3>
          <div className="pl-card-bar">
            <div className="pl-track"><i style={{ width: `${pct}%` }} /></div>
            <span className="pl-mono" style={{ fontSize: ".75rem", color: "var(--text-dim)" }}>
              {feitos} de {conta.length} itens
            </span>
          </div>
          {proximo && (
            <p>Próximo: <Link href={hrefDoItem(proximo)!}>{proximo.titulo}</Link></p>
          )}
        </div>
        <Link className="pl-cta" href="/cursos/plano">Ver minha semana</Link>
      </div>
    );
  }

  if (fechado) {
    return (
      <div className="pl-card-link">
        Prefere estudar com um cronograma? <button onClick={reabrir}>Montar plano de estudos</button>
      </div>
    );
  }

  return (
    <div className="pl-card pl-card-invite">
      <button className="pl-card-close" onClick={fechar} aria-label="Fechar sugestão de plano">✕</button>
      <div className="pl-card-main">
        <h3>Seu plano até a prova</h3>
        <p>Um cronograma com aulas, revisões e simulados para o seu vestibular.</p>
      </div>
      <Link className="pl-cta" href={isLoggedIn ? "/cursos/plano/novo" : "/login"}>Gerar meu plano de estudos</Link>
    </div>
  );
}
