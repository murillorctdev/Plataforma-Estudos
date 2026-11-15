
import { siteConfig } from '@/config/site';
import React from 'react';
import { BotaoEmail, EmailBase, Etiqueta, MONO, Texto, Titulo, baseUrl } from './EmailBase';

interface Props {
  nome: string;
  plano: 'mensal' | 'anual';
  valor: number;
  formaPagamento: string;
  dataPagamento: string;
  acessoAte: string;
  codigo: string;
}

export function ReciboPagamentoEmail({ nome, plano, valor, formaPagamento, dataPagamento, acessoAte, codigo }: Props) {
  const primeiroNome = nome.trim().split(/\s+/)[0] || nome;
  const linhas: [string, string][] = [
    ['Plano', plano === 'anual' ? `${siteConfig.name} Anual` : `${siteConfig.name} Mensal`],
    ['Valor', valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })],
    ['Forma de pagamento', formaPagamento],
    ['Data', dataPagamento],
    ['Acesso liberado até', acessoAte],
  ];

  return (
    <EmailBase rodape="Guarde este e-mail como comprovante. Dúvidas sobre a cobrança? Fale com a gente pela Central de Ajuda, no site.">
      <Etiqueta>Pagamento confirmado</Etiqueta>
      <Titulo>Tudo certo, {primeiroNome}. Seu acesso Premium está liberado.</Titulo>
      <Texto>Recebemos o seu pagamento. Já dá para estudar com todas as aulas, questões de vestibulares, simulados e o plano de estudos até a sua prova.</Texto>

      <table border={0} cellPadding={0} cellSpacing={0} width="100%" style={{ border: '1px solid #E4E3DC', borderRadius: '12px', overflow: 'hidden', marginBottom: '22px' }}>
        <tbody>
          <tr>
            <td colSpan={2} style={{ backgroundColor: '#F5F4EF', padding: '10px 16px', fontFamily: MONO, fontSize: '10px', letterSpacing: '1.2px', textTransform: 'uppercase', color: '#6B6D78' }}>
              Resumo da compra
            </td>
          </tr>
          {linhas.map(([rotulo, valorLinha]) => (
            <tr key={rotulo}>
              <td style={{ padding: '11px 16px', borderTop: '1px solid #E4E3DC', fontSize: '13px', color: '#6B6D78' }}>{rotulo}</td>
              <td align="right" style={{ padding: '11px 16px', borderTop: '1px solid #E4E3DC', fontSize: '14px', fontWeight: 600, color: '#14151A' }}>{valorLinha}</td>
            </tr>
          ))}
          <tr>
            <td style={{ padding: '11px 16px', borderTop: '1px solid #E4E3DC', fontSize: '13px', color: '#6B6D78' }}>Código do pagamento</td>
            <td align="right" style={{ padding: '11px 16px', borderTop: '1px solid #E4E3DC', fontFamily: MONO, fontSize: '12px', color: '#4a4c57' }}>{codigo}</td>
          </tr>
        </tbody>
      </table>

      <BotaoEmail href={`${baseUrl()}/cursos/plano`}>Começar a estudar</BotaoEmail>

      <div style={{ backgroundColor: '#F1F7F3', border: '1px solid #CFE5D6', borderRadius: '12px', padding: '12px 16px', fontSize: '13px', lineHeight: '1.55', color: '#24543a' }}>
        Você tem <strong>7 dias para testar</strong>: se não for para você, cancele em Configurações e receba o valor de volta.
      </div>
    </EmailBase>
  );
}
