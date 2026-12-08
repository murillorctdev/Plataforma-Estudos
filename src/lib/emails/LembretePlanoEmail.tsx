
import { siteConfig } from '@/config/site';
import React from 'react';

export interface ItemLembrete {
  titulo: string;
  area: string;
  minutos: number;
}

interface LembretePlanoEmailProps {
  nome: string;
  /** "segunda, 5 de outubro" */
  dataTexto: string;
  itens: ItemLembrete[];
  totalMinutos: number;
  diasParaProva: number;
  nomeProva: string;
  /** Posição no cronograma (dia N do plano), quando conhecida. */
  diaDoPlano?: number;
  streak: number;
  pendentes: number;
}

const MONO = "'JetBrains Mono', 'Courier New', monospace";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export function LembretePlanoEmail({ nome, dataTexto, itens, totalMinutos, diasParaProva, nomeProva, diaDoPlano, streak, pendentes }: LembretePlanoEmailProps) {
  const baseUrl = process.env.NEXT_PUBLIC_URL || 'http://localhost:3001';
  const primeiroNome = nome.trim().split(/\s+/)[0] || nome;
  const lista = itens.slice(0, 5);
  const resto = itens.length - lista.length;

  return (
    <div style={{ backgroundColor: '#E9E8E2', fontFamily: SANS, color: '#14151A', margin: 0, padding: '28px 12px' }}>
      <meta name="color-scheme" content="light" />
      <meta name="supported-color-schemes" content="light" />

      <table align="center" border={0} cellPadding={0} cellSpacing={0} width="100%" style={{ maxWidth: '560px', backgroundColor: '#ffffff', borderRadius: '16px', overflow: 'hidden', border: '1px solid #E4E3DC' }}>
        <tbody>
          <tr>
            <td style={{ backgroundColor: '#10121A', padding: '20px 28px' }}>
              <table border={0} cellPadding={0} cellSpacing={0} width="100%">
                <tbody>
                  <tr>
                    <td style={{ color: '#F5F5F2', fontSize: '17px', fontWeight: 700 }}>{siteConfig.name}</td>
                    {streak > 0 && (
                      <td align="right" style={{ color: '#C9A227', fontFamily: MONO, fontSize: '11px', letterSpacing: '1px', textTransform: 'uppercase' }}>
                        Sequência: {streak} {streak === 1 ? 'dia' : 'dias'}
                      </td>
                    )}
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>

          <tr>
            <td style={{ padding: '28px' }}>
              <div style={{ color: '#A8791A', fontFamily: MONO, fontSize: '11px', letterSpacing: '1.4px', textTransform: 'uppercase' }}>{dataTexto}</div>
              <h1 style={{ margin: '8px 0 0 0', fontSize: '24px', lineHeight: '1.25', letterSpacing: '-0.3px', fontWeight: 700, color: '#14151A' }}>
                Bom dia, {primeiroNome}. Hoje são {totalMinutos} minutos.
              </h1>
              <p style={{ margin: '12px 0 22px 0', fontSize: '15px', lineHeight: '1.6', color: '#4a4c57' }}>
                Faltam {diasParaProva} {diasParaProva === 1 ? 'dia' : 'dias'} para {nomeProva}.
                {diaDoPlano ? ` Você está no dia ${diaDoPlano} do plano.` : ''}
                {streak > 0 ? ` Estudar hoje mantém a sua sequência de ${streak} ${streak === 1 ? 'dia' : 'dias'}.` : ''}
              </p>

              <table border={0} cellPadding={0} cellSpacing={0} width="100%" style={{ border: '1px solid #E4E3DC', borderRadius: '12px', overflow: 'hidden', marginBottom: '22px' }}>
                <tbody>
                  <tr>
                    <td colSpan={2} style={{ backgroundColor: '#F5F4EF', padding: '10px 16px', fontFamily: MONO, fontSize: '10px', letterSpacing: '1.2px', textTransform: 'uppercase', color: '#6B6D78' }}>
                      Hoje no seu plano
                    </td>
                  </tr>
                  {lista.map((i, idx) => (
                    <tr key={idx}>
                      <td style={{ padding: '12px 16px', borderTop: '1px solid #E4E3DC' }}>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#14151A' }}>{i.titulo}</div>
                        {i.area && <div style={{ fontSize: '12px', color: '#6B6D78', marginTop: '2px' }}>{i.area}</div>}
                      </td>
                      <td align="right" style={{ padding: '12px 16px', borderTop: '1px solid #E4E3DC', fontFamily: MONO, fontSize: '12px', color: '#6B6D78', whiteSpace: 'nowrap' }}>
                        {i.minutos > 0 ? `${i.minutos} min` : ''}
                      </td>
                    </tr>
                  ))}
                  {resto > 0 && (
                    <tr>
                      <td colSpan={2} style={{ padding: '10px 16px', borderTop: '1px solid #E4E3DC', fontSize: '12px', color: '#6B6D78' }}>
                        e mais {resto} {resto === 1 ? 'item' : 'itens'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              <table align="center" border={0} cellPadding={0} cellSpacing={0} style={{ margin: '0 auto 22px auto', width: '100%' }}>
                <tbody>
                  <tr>
                    <td align="center" style={{ backgroundColor: '#C9A227', borderRadius: '11px' }}>
                      <a href={`${baseUrl}/cursos/plano`} target="_blank" rel="noopener noreferrer" style={{ display: 'block', padding: '14px', color: '#10121A', fontSize: '16px', fontWeight: 600, textDecoration: 'none' }}>
                        Começar agora
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>

              {pendentes > 0 && (
                <div style={{ backgroundColor: '#FBF4DF', border: '1px solid #EBD99A', borderRadius: '12px', padding: '12px 16px', fontSize: '13px', lineHeight: '1.55', color: '#5a4a14' }}>
                  Você tem {pendentes} {pendentes === 1 ? 'item pendente' : 'itens pendentes'} de dias anteriores. <strong>Abra o plano para replanejar</strong> sem mexer na data da prova.
                </div>
              )}
            </td>
          </tr>

          <tr>
            <td style={{ padding: '18px 28px', backgroundColor: '#F5F4EF', borderTop: '1px solid #E4E3DC', fontSize: '12px', lineHeight: '1.6', color: '#6B6D78' }}>
              Você recebe este lembrete porque criou um plano de estudos no {siteConfig.name}. Para parar de receber, desligue as notificações por e-mail em Configurações.
              <br />© {new Date().getFullYear()} {siteConfig.name}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
