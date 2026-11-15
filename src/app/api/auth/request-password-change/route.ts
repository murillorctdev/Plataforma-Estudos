
import { siteConfig } from '@/config/site';
export const dynamic = 'force-dynamic';
import React from 'react';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { UserModel, PasswordResetTokenModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';
import { authRateLimit, getClientIp } from '@/lib/rateLimit';
import { sendEmail } from '@/lib/resend';
import { PasswordChangeRequestEmail } from '@/lib/emails/PasswordChangeRequestEmail';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!authRateLimit(`req_change_pwd_${ip}`)) {
      return NextResponse.json(
        { error: 'Muitas solicitações. Aguarde alguns minutos antes de tentar novamente.' },
        { status: 429 }
      );
    }

    const auth = req.headers.get('authorization');
    if (!auth?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }

    const payload = verifyToken(auth.slice(7));
    if (!payload || !payload.id) {
      return NextResponse.json({ error: 'Token inválido ou expirado.' }, { status: 401 });
    }

    await connectDB();

    const user = await UserModel.findById(payload.id);
    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 });
    }

    if (user.provider && user.provider !== 'local') {
      return NextResponse.json(
        { error: 'Contas conectadas via Google ou Apple não utilizam senha local.' },
        { status: 400 }
      );
    }

    // Invalida tokens de troca de senha anteriores não utilizados
    await PasswordResetTokenModel.updateMany(
      { userId: user._id, type: 'change_password', used: false },
      { $set: { used: true } }
    );

    // Gera token seguro e hash SHA-256
    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutos

    await PasswordResetTokenModel.create({
      userId: user._id,
      tokenHash,
      type: 'change_password',
      expiresAt,
    });

    const origin = process.env.NEXT_PUBLIC_URL || 'http://localhost:3001';
    const confirmUrl = `${origin}/redefinir-senha?token=${resetToken}&from=settings`;

    // Envia o e-mail de confirmação
    try {
      await sendEmail({
        to: user.email,
        subject: `Confirmação de alteração de senha - ${siteConfig.name}`,
        react: React.createElement(PasswordChangeRequestEmail, {
          nome: user.nome,
          confirmUrl,
        }),
      });
    } catch (emailErr) {
      console.error('[request-password-change] Falha ao enviar email com link de confirmação:', emailErr);
    }

    return NextResponse.json({
      message: 'Enviamos um link de confirmação para o seu e-mail.',
    });
  } catch (error) {
    console.error('[POST /api/auth/request-password-change]', error);
    return NextResponse.json({ error: 'Erro interno no servidor.' }, { status: 500 });
  }
}
