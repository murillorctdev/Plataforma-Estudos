"use client";
import { siteConfig } from '@/config/site';


import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../AuthContext";
import { useUI } from "@/contexts/UIContext";
import { IconLock } from "@tabler/icons-react";
import { VESTIBULARES, getVestibular } from "@/data/vestibulares";
import { buscarPlano, DIA_CURTO, diasEntre, diaDaSemana, fmtDia, juntarNomes, ORDEM_DIAS } from "./util";
import "./plano.css";

function hojeBrasilia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export default function PlanoOnboarding() {
  const router = useRouter();
  const { token, isLoggedIn, isInitialized, isPremium } = useAuth();
  const { openUpgrade } = useUI();
  const [vestibulares, setVestibulares] = useState<string[]>([]);
  const [dataManual, setDataManual] = useState<string | null>(null);
  // As horas por semana não mudam mais o conteúdo (o cronograma é 1 tema por dia); o valor só é guardado.
  const [horas, setHoras] = useState(6);
  const [dias, setDias] = useState<number[]>([1, 2, 3, 4, 5]);
  const [refazendo, setRefazendo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const hoje = useMemo(hojeBrasilia, []);

  // Vindo de "Escolha sua prova" (home): a prova já chega marcada
  const vestibularDaUrl = () => {
    const v = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("vestibular") : null;
    return v && getVestibular(v) ? v : null;
  };
  useEffect(() => {
    const v = vestibularDaUrl();
    if (v) setVestibulares([v]);
  }, []);

  // Quem já tem plano chega aqui para refazer: começa com as respostas anteriores.
  useEffect(() => {
    if (!isInitialized || !token) return;
    buscarPlano(token).then((r) => {
      const p = r?.plano;
      if (!p) return;
      const v = vestibularDaUrl();
      setRefazendo(true);
      setVestibulares(v ? [v] : p.vestibulares);
      setDataManual(v ? null : p.dataProva);
      setHoras(p.horasSemana);
      setDias(p.diasSemana);
    });
  }, [isInitialized, token]);

  const escolhidos = vestibulares.map(getVestibular).filter(Boolean) as NonNullable<ReturnType<typeof getVestibular>>[];
  const maisProximo = [...escolhidos].sort((a, b) => a.dataPrevista.localeCompare(b.dataPrevista))[0];
  const dataProva = dataManual || maisProximo?.dataPrevista || "";

  const segunda = (() => { const d = diaDaSemana(hoje); return shift(hoje, -((d + 6) % 7)); })();
  const semanas = dataProva ? Math.max(2, Math.ceil((diasEntre(segunda, dataProva) + 1) / 7)) : 0;
  const diasAteProva = dataProva ? diasEntre(hoje, dataProva) : 0;
  const dataValida = dataProva && diasAteProva >= 7 && diasAteProva <= 730;
  const pronto = escolhidos.length > 0 && dataValida && dias.length > 0;

  const alternarVestibular = (id: string) => {
    setVestibulares((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
    setDataManual(null);
  };
  const alternarDia = (d: number) => setDias((v) => (v.includes(d) ? v.filter((x) => x !== d) : [...v, d]));

  const gerar = async () => {
    if (!isPremium) { openUpgrade(); return; }
    if (!token || !pronto) return;
    setEnviando(true);
    setErro("");
    try {
      const res = await fetch("/api/plano", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ vestibulares, dataProva, horasSemana: horas, diasSemana: dias }),
      });
      const data = await res.json();
      if (data.code === "premium_required") { setEnviando(false); openUpgrade(); return; }
      if (!res.ok) throw new Error(data.error || "Não foi possível gerar o plano.");
      router.push("/cursos/plano?aba=plano");
    } catch (e: any) {
      setErro(e.message || "Não foi possível gerar o plano.");
      setEnviando(false);
    }
  };

  if (isInitialized && !isLoggedIn) {
    return (
      <div className="page"><section className="pl-page">
        <div className="pl-box">
          <h3>Entre na sua conta para montar o plano</h3>
          <p>O plano acompanha o que você já estudou, por isso precisa estar ligado à sua conta.</p>
          <Link className="pl-cta" href="/login">Entrar</Link>
        </div>
      </section></div>
    );
  }

  return (
    <div className="page">
      <section className="pl-page">
        <Link href="/cursos" className="pl-help" style={{ textDecoration: "none", display: "block" }}>← Cursos</Link>
        <div style={{ marginTop: ".8rem" }}>
          <span className="pl-eyebrow">Matemática · Plano de estudos</span>
          <h1 className="pl-title">{refazendo ? "Refazer meu plano" : "Monte seu plano até a prova"}</h1>
          <p className="pl-lead">
            {refazendo
              ? "Troque o vestibular ou ajuste as outras respostas, e o plano é gerado de novo. O que você já estudou continua contando; só os dias que você pulou voltam para a agenda do plano novo."
              : `Três respostas e o ${siteConfig.name} monta seu cronograma: um tema por dia, uma revisão a cada 6 dias e o simulado com a correção no fim.`}
          </p>
        </div>

        <div className="pl-q">
          <div className="pl-q-head"><span className="pl-q-num">1/3</span><h3>Qual vestibular você vai prestar?</h3><span className="pl-q-hint">Pode marcar mais de um</span></div>
          <fieldset className="pl-exams">
            <legend className="sr-only">Vestibulares</legend>
            {VESTIBULARES.map((v) => (
              <label key={v.id} className="pl-exam" htmlFor={`vest-${v.id}`}>
                <input type="checkbox" id={`vest-${v.id}`} checked={vestibulares.includes(v.id)} onChange={() => alternarVestibular(v.id)} />
                <span className="pl-exam-text">
                  <b>{v.nome}</b>
                  <span className="sub">{v.descricao}</span>
                  <span className="when">prova prevista {fmtDia(v.dataPrevista)}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {escolhidos.length > 1 && <span className="pl-help">Com mais de um vestibular, entram os temas de todos; o que é obrigatório em algum deles fica obrigatório.</span>}
        </div>

        <div className="pl-q">
          <div className="pl-q-head"><span className="pl-q-num">2/3</span><h3>Quando é a sua prova de matemática?</h3></div>
          <div className="pl-row">
            <label className="pl-field" htmlFor="data-prova">
              <input
                type="date"
                id="data-prova"
                value={dataProva}
                min={shift(hoje, 7)}
                disabled={!escolhidos.length}
                onChange={(e) => setDataManual(e.target.value || null)}
              />
            </label>
            <span className="pl-help">
              {!escolhidos.length
                ? "Escolha um vestibular primeiro."
                : dataProva && !dataValida
                ? "Escolha uma data entre 7 dias e 2 anos a partir de hoje."
                : `Preenchida com a data prevista${escolhidos.length > 1 && maisProximo ? ` da prova mais próxima (${maisProximo.nome})` : ""}. Confira no edital e ajuste se mudar.`}
            </span>
          </div>
        </div>

        <div className="pl-q">
          <div className="pl-q-head"><span className="pl-q-num">3/3</span><h3>Em quais dias você estuda?</h3><span className="pl-q-hint">Um tema do cronograma por dia de estudo</span></div>
          <div className="pl-chips pl-days" role="group" aria-label="Dias de estudo">
            {ORDEM_DIAS.map((d) => (
              <button key={d} id={`dia-${d}`} className="pl-chip" aria-pressed={dias.includes(d)} onClick={() => alternarDia(d)}>{DIA_CURTO[d]}</button>
            ))}
          </div>
        </div>

        <div className="pl-foot">
          <span className="sum">
            {escolhidos.length && dataValida
              ? <><strong>{semanas} semanas</strong> até {juntarNomes(escolhidos.map((v) => v.nome))} · <strong>{dias.length}</strong> {dias.length === 1 ? "dia" : "dias"} de estudo por semana</>
              : "Escolha pelo menos um vestibular."}
          </span>
          {isPremium ? (
            <button className="pl-cta" onClick={gerar} disabled={!pronto || enviando}>
              {enviando ? "Gerando..." : refazendo ? "Gerar plano de novo" : "Gerar meu plano"}
            </button>
          ) : (
            <button className="pl-cta" id="gerar-premium" onClick={openUpgrade}>
              <IconLock size={16} /> Seja Premium para gerar
            </button>
          )}
        </div>
        {!isPremium && (
          <p className="pl-help" style={{ margin: ".7rem 0 0", textAlign: "right" }}>
            Você pode escolher as opções à vontade. Gerar o plano de estudos é exclusivo do Premium.
          </p>
        )}
        {erro && <p className="pl-erro" role="alert">{erro}</p>}
      </section>
    </div>
  );
}

function shift(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
