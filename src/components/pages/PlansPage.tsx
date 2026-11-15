'use client';
import { siteConfig } from '@/config/site';


import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { PlanType } from '@/types';
import { useAuth } from '@/components/AuthContext';
import PainelPagamento from '@/components/pagamento/PainelPagamento';
import DemoPlans from '@/components/marketing/DemoPlans';
import { PRECOS, PRECO_ANUAL_CHEIO, formatBRL, type PlanoPago } from '@/lib/precos';

interface Props { onOpenAuth: (tab: 'login' | 'register') => void; onOpenPayment?: (plan: PlanType) => void; }

const PLANOS: PlanoPago[] = ['anual', 'mensal'];

// O que cada plano inclui hoje (aulas gratuitas são só de amostra; o resto é exclusivo do Premium)
const COMPARACAO = [
  { recurso: 'Videoaulas', gratis: 'Aulas de amostra', premium: 'Todas as aulas' },
  { recurso: 'Questões de vestibulares (ENEM, FUVEST, UNICAMP e outras)', gratis: 'Não inclui', premium: 'Mais de 1.100' },
  { recurso: 'Simulados', gratis: 'Não inclui', premium: 'Incluso' },
  { recurso: 'Plano de estudos até a prova', gratis: 'Não inclui', premium: 'Incluso' },
  { recurso: 'Caderno de erros e replanejamento de atrasos', gratis: 'Não inclui', premium: 'Incluso' },
  { recurso: 'Lembrete diário do plano por e-mail', gratis: 'Não inclui', premium: 'Incluso' },
];

export default function PlansPage(_props: Props) {
  const { isLoggedIn, refreshUser } = useAuth();
  const params = useSearchParams();
  // Links antigos (/checkout?plano=mensal) chegam aqui já com o plano escolhido
  const [selecionado, setSelecionado] = useState<PlanoPago>(params.get('plano') === 'mensal' ? 'mensal' : 'anual');
  const [cobrancaGerada, setCobrancaGerada] = useState(false);

  // Revalida o plano ao entrar na página para garantir dados frescos
  useEffect(() => {
    if (isLoggedIn) {
      refreshUser();
    }
  }, [isLoggedIn, refreshUser]);

  const escolher = (p: PlanoPago) => { if (!cobrancaGerada) setSelecionado(p); };

  // Setas do teclado trocam a opção, como num grupo de rádio nativo
  const aoTeclar = (e: React.KeyboardEvent) => {
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key) || cobrancaGerada) return;
    e.preventDefault();
    const proximo = selecionado === 'anual' ? 'mensal' : 'anual';
    setSelecionado(proximo);
    document.getElementById(`plano-${proximo}`)?.focus();
  };

  if (siteConfig.demo) return <DemoPlans />;

  return (
    <div className="page">
      <section>
        <h1 className="plan-selector-title">Escolha seu plano</h1>
        <p style={{ textAlign: 'center', color: 'var(--text2)', fontSize: '.95rem', margin: '-.4rem auto 1.6rem', maxWidth: '60ch', lineHeight: 1.6 }}>
          Videoaulas, mais de mil questões de vestibulares anteriores, simulados e um cronograma dia a dia até a sua prova.
        </p>

        <div className="plan-page">
          {/* ── Escolha do plano ── */}
          <div className="plan-selector">
            <div className="plan-options" role="radiogroup" aria-label="Plano" aria-disabled={cobrancaGerada} onKeyDown={aoTeclar}>
              {PLANOS.map((p) => {
                const ativo = selecionado === p;
                return (
                  <div
                    key={p}
                    id={`plano-${p}`}
                    role="radio"
                    aria-checked={ativo}
                    tabIndex={ativo ? 0 : -1}
                    className={`plan-option${p === 'anual' ? ' recommended' : ''}${ativo ? ' selected' : ''}${cobrancaGerada && !ativo ? ' locked' : ''}`}
                    onClick={() => escolher(p)}
                  >
                    {p === 'anual' && <div className="plan-ribbon" aria-hidden="true">Recomendado</div>}
                    <span className="plan-radio" aria-hidden="true" />
                    {p === 'anual' ? (
                      <div className="plan-option-body">
                        <div className="plan-option-name">Plano Anual</div>
                        <div className="plan-option-anchor">de <s>{formatBRL(PRECO_ANUAL_CHEIO)}</s></div>
                        <div className="plan-option-price accent">12x de {formatBRL(PRECOS.anual / 12)}</div>
                        <div className="plan-option-pix">ou {formatBRL(PRECOS.anual)} no Pix à vista</div>
                        <div className="plan-option-features">Tudo do Plano Completo — economize {formatBRL(PRECO_ANUAL_CHEIO - PRECOS.anual)} no ano</div>
                      </div>
                    ) : (
                      <div className="plan-option-body">
                        <div className="plan-option-name">Plano Completo</div>
                        <div className="plan-option-price">{formatBRL(PRECOS.mensal)}<span>/mês</span></div>
                        <div className="plan-option-features">Videoaulas, questões de vestibulares, simulados e plano de estudos</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

          </div>

          {/* ── Pagamento ── */}
          <div className="plan-pay">
            <PainelPagamento plano={selecionado} onGerado={() => setCobrancaGerada(true)} />
            <p className="plan-secure">Pix · Cartão · Boleto — ambiente seguro, processado pela Asaas</p>
          </div>
        </div>

        {/* Garantia */}
        <div style={{ maxWidth: 880, margin: '3rem auto 0', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '1.3rem 1.5rem', display: 'flex', gap: '1.1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'color-mix(in srgb, var(--green) 14%, transparent)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg>
          </div>
          <div style={{ flex: '1 1 320px' }}>
            <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 600, fontSize: '1.1rem', color: 'var(--text)' }}>7 dias para testar, com o dinheiro de volta</div>
            <div style={{ fontSize: '.9rem', color: 'var(--text2)', lineHeight: 1.6, marginTop: 4 }}>
              Se em até 7 dias você achar que não é para você, cancela em Configurações e recebe o valor de volta.
            </div>
          </div>
        </div>

        {/* Comparação gratuito x Premium */}
        <div style={{ maxWidth: 880, margin: '3rem auto 0' }}>
          <h3 style={{ margin: '0 0 1rem', fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: '1.3rem', letterSpacing: '-.01em', color: 'var(--text)' }}>
            O que muda do gratuito para o Premium
          </h3>
          <div role="table" aria-label="Comparação entre o plano gratuito e o Premium" style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden' }}>
            <div role="row" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.7fr) minmax(0,1fr) minmax(0,1fr)', padding: '.75rem 1.2rem', background: 'var(--bg2)', fontFamily: "'IBM Plex Mono',monospace", fontSize: '.62rem', letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--text2)' }}>
              <span role="columnheader">Recurso</span>
              <span role="columnheader" style={{ textAlign: 'center' }}>Gratuito</span>
              <span role="columnheader" style={{ textAlign: 'center', color: 'var(--accent)' }}>Premium</span>
            </div>
            {COMPARACAO.map((l) => (
              <div role="row" key={l.recurso} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.7fr) minmax(0,1fr) minmax(0,1fr)', padding: '.9rem 1.2rem', borderTop: '1px solid var(--border)', alignItems: 'center', gap: '.5rem' }}>
                <span role="cell" style={{ fontSize: '.9rem', color: 'var(--text)' }}>{l.recurso}</span>
                <span role="cell" style={{ textAlign: 'center', fontSize: '.82rem', color: 'var(--text2)' }}>{l.gratis}</span>
                <span role="cell" style={{ textAlign: 'center', fontSize: '.82rem', fontWeight: 600, color: 'var(--green)' }}>{l.premium}</span>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div style={{ maxWidth: 640, margin: '4rem auto 0', textAlign: 'left' }}>
          <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: '1.2rem', marginBottom: '1.5rem', textAlign: 'center', color: 'var(--text)' }}>
            Perguntas frequentes
          </div>
          {[
            { q: 'Posso cancelar quando quiser?', r: 'Sim! O plano mensal pode ser cancelado a qualquer momento, sem multa. E em até 7 dias depois da compra (mensal ou anual) você cancela em Configurações e recebe o valor de volta.' },
            { q: 'Quanto tempo tenho acesso?', r: 'O acesso é válido enquanto a assinatura estiver ativa.' },
            { q: 'As aulas funcionam no celular?', r: 'Sim, a plataforma é 100% responsiva e funciona em qualquer dispositivo.' },
            { q: 'Como funciona o plano gratuito?', r: 'Você assiste a aulas de amostra, sem precisar de cartão, para conhecer a plataforma. Questões, simulados e plano de estudos são do Premium.' },
            { q: 'Como funciona o plano de estudos?', r: `Você escolhe o vestibular, a data da prova e os dias em que estuda. O ${siteConfig.name} monta um cronograma dia a dia, avisa por e-mail o que fazer em cada dia e ajuda a replanejar se você atrasar.` },
            { q: 'Posso pagar no Pix e no cartão?', r: 'Sim: Pix, cartão ou boleto. O plano anual também pode ser parcelado em 12x no cartão ou pago à vista no Pix.' },
          ].map(({ q, r }) => (
            <div key={q} style={{ padding: '1.1rem 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontWeight: 600, fontSize: '.9rem', marginBottom: '.4rem' }}>{q}</div>
              <div style={{ color: 'var(--text2)', fontSize: '.85rem', lineHeight: 1.6 }}>{r}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
