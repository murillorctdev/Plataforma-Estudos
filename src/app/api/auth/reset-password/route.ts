
import { siteConfig } from '@/config/site';
export const dynamic = 'force-dynamic';
import React from 'react';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { UserModel, PasswordResetTokenModel } from '@/lib/models';
import { authRateLimit, getClientIp } from '@/lib/rateLimit';
import { sendEmail } from '@/lib/resend';
import { PasswordChangedNotificationEmail } from '@/lib/emails/PasswordChangedNotificationEmail';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    if (!authRateLimit(`reset_pwd_${ip}`)) {
      return NextResponse.json(
        { error: 'Muitas tentativas de redefinição de senha. Aguarde alguns minutos.' },
        { status: 429 }
      );
    }

    const { token, novaSenha } = await req.json();

    if (!token || !novaSenha || typeof novaSenha !== 'string' || novaSenha.length < 6 || novaSenha.length > 128) {
      return NextResponse.json({ error: 'Dados inválidos ou senha deve ter entre 6 e 128 caracteres.' }, { status: 400 });
    }

    await connectDB();

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const resetTokenDoc = await PasswordResetTokenModel.findOne({
      tokenHash,
      used: false,
      expiresAt: { $gt: new Date() }
    });

    if (!resetTokenDoc) {
      return NextResponse.json({ error: 'Link de redefinição inválido ou expirado. Por favor, solicite um novo.' }, { status: 400 });
    }

    const user = await UserModel.findById(resetTokenDoc.userId);
    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 });
    }

    const hashedPassword = await bcrypt.hash(novaSenha, 12);

    // Atualiza a senha do usuário
    user.senha = hashedPassword;
    await user.save();

    // Marca o token como usado
    await PasswordResetTokenModel.findByIdAndUpdate(resetTokenDoc._id, {
      $set: { used: true }
    });

    // Dispara o e-mail informando que a senha foi alterada
    if (user.email) {
      const dataHoraFormatada = new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone: 'America/Sao_Paulo',
      }).format(new Date());

      try {
        await sendEmail({
          to: user.email,
          subject: `Sua senha foi alterada com sucesso - ${siteConfig.name}`,
          react: React.createElement(PasswordChangedNotificationEmail, {
            nome: user.nome,
            dataHora: dataHoraFormatada,
          }),
        });
      } catch (emailErr) {
        console.error('[reset-password] Falha ao enviar email de aviso de troca de senha:', emailErr);
      }
    }

    return NextResponse.json({ message: 'Senha alterada com sucesso!' });
  } catch (error) {
    console.error('Erro no reset-password:', error);
    return NextResponse.json({ error: 'Erro interno no servidor.' }, { status: 500 });
  }
}

