
import { siteConfig } from '@/config/site';
import { Resend } from 'resend';
import React from 'react';

const apiKey = process.env.RESEND_API_KEY;

if (!apiKey) {
  console.warn('[Resend Init] ATENÇÃO: RESEND_API_KEY não está definida nas variáveis de ambiente. O envio de e-mails estará desativado até a chave ser configurada.');
}

export const resend = apiKey ? new Resend(apiKey) : null;

// TODO: trocar para domínio verificado em produção
export const DEFAULT_FROM_EMAIL = process.env.RESEND_FROM_EMAIL || `${siteConfig.name} <onboarding@resend.dev>`;

interface SendEmailParams {
  to: string;
  subject: string;
  react?: React.ReactElement;
  html?: string;
  from?: string;
}

export async function sendEmail({ to, subject, react, html, from }: SendEmailParams): Promise<{ success: boolean; id?: string; error?: string }> {
  if (!resend) {
    const errorMsg = 'RESEND_API_KEY não configurada no servidor.';
    console.warn(`[Resend Email Skip] Não foi possível enviar e-mail para ${to}: ${errorMsg}`);
    return { success: false, error: errorMsg };
  }

  const sender = from || DEFAULT_FROM_EMAIL;

  try {
    console.log(`[Resend Email] Enviando e-mail "${subject}" para ${to} (remetente: ${sender})...`);
    
    const payload: any = {
      from: sender,
      to,
      subject,
    };
    if (react) payload.react = react;
    if (html) payload.html = html;

    const { data, error } = await resend.emails.send(payload);

    if (error) {
      console.error(`[Resend Email Erro] Erro retornado pela API do Resend ao enviar para ${to}:`, error);
      return { success: false, error: error.message };
    }

    console.log(`[Resend Email] E-mail enviado com sucesso para ${to}. ID do envio: ${data?.id}`);
    return { success: true, id: data?.id };
  } catch (err: any) {
    const errorMsg = err?.message || 'Erro desconhecido ao chamar Resend';
    console.error(`[Resend Email Erro] Exceção ao enviar e-mail para ${to}:`, err);
    return { success: false, error: errorMsg };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Use esta função SOMENTE para e-mails de NOTIFICAÇÃO (lembretes de inatividade,
// avisos de novidades, etc.) — e-mails que o usuário pode optar por não receber.
//
// NÃO use para e-mails transacionais (boas-vindas, redefinição de senha):
// esses SEMPRE devem chamar sendEmail() diretamente, pois o usuário precisa
// recebê-los para conseguir acessar/recuperar a conta.
// ─────────────────────────────────────────────────────────────────────────────
export async function sendNotificationEmail(
  userId: string,
  params: { to: string; subject: string; react: React.ReactElement }
): Promise<{ success: boolean; id?: string; error?: string } | undefined> {
  // Importação dinâmica para evitar dependência circular no edge runtime
  const { connectDB } = await import('@/lib/database');
  const { UserModel } = await import('@/lib/models');

  await connectDB();
  const user = await UserModel.findById(userId).select('emailNotifications');

  if (!user || user.emailNotifications === false) {
    console.log(`[Resend Notification Skip] Usuário ${userId} desativou notificações por e-mail. Envio suprimido.`);
    return; // usuário optou por não receber — não envia
  }

  return sendEmail(params);
}
