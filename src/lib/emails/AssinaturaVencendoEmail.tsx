import React from 'react';
import { BotaoEmail, EmailBase, Etiqueta, Texto, Titulo, baseUrl } from './EmailBase';

interface Props {
  nome: string;
  plano: 'mensal' | 'anual';
  /** "10 de outubro de 2026" */
  acessoAte: string;
  diasRestantes: number;
  /** O aluno cancelou a renovação (mensal) em vez de ser plano anual sem renovação automática. */
  cancelada: boolean;
}

export function AssinaturaVencendoEmail({ nome, plano, acessoAte, diasRestantes, cancelada }: Props) {
  const primeiroNome = nome.trim().split(/\s+/)[0] || nome;
  const prazo = diasRestantes <= 1 ? 'amanhã' : `em ${diasRestantes} dias`;

  return (
    <EmailBase rodape="Você recebe este aviso porque tem um acesso Premium com data de término. Esta é uma mensagem sobre a sua conta, por isso não depende das preferências de notificação.">
      <Etiqueta>Aviso sobre o seu acesso</Etiqueta>
      <Titulo>{primeiroNome}, seu acesso Premium termina {prazo}.</Titulo>
      <Texto>
        {cancelada
          ? `Você cancelou a renovação do plano ${plano === 'anual' ? 'anual' : 'mensal'}, então o acesso vale até ${acessoAte}.`
          : `O plano anual não renova sozinho: o seu acesso vale até ${acessoAte}.`}{' '}
        Depois dessa data você volta ao plano gratuito e perde o acesso às questões, simulados e ao plano de estudos. O que você já estudou continua salvo.
      </Texto>
      <BotaoEmail href={`${baseUrl()}/planos`}>Renovar meu acesso</BotaoEmail>
      <p style={{ margin: 0, fontSize: '13px', lineHeight: '1.55', color: '#6B6D78' }}>
        Renovando antes do fim, você não perde nenhum dia de estudo.
      </p>
    </EmailBase>
  );
}
