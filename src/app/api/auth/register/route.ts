
import { siteConfig } from '@/config/site';
export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/database';
import { UserModel } from '@/lib/models';
import { signToken } from '@/lib/auth';
import { sendEmail } from '@/lib/resend';
import { WelcomeEmail } from '@/lib/emails/WelcomeEmail';
import { createWelcomeNotification } from '@/lib/notifications';
import { authRateLimit, getClientIp } from '@/lib/rateLimit';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!authRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Muitas tentativas de cadastro. Aguarde alguns minutos.' },
        { status: 429 }
      );
    }

    const { nome, email, senha } = await req.json();

    if (!nome || !email || !senha) {
      return NextResponse.json({ error: 'Preencha todos os campos.' }, { status: 400 });
    }
    if (typeof nome !== 'string' || typeof email !== 'string' || typeof senha !== 'string') {
      return NextResponse.json({ error: 'Formato de dados inválido.' }, { status: 400 });
    }

    const trimmedNome = nome.trim();
    const normalizedEmail = email.toLowerCase().trim();

    // Validação básica de formato de e-mail
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail) || normalizedEmail.length > 254) {
      return NextResponse.json({ error: 'Formato de e-mail inválido.' }, { status: 400 });
    }

    if (trimmedNome.length < 2 || trimmedNome.length > 100) {
      return NextResponse.json({ error: 'Nome deve ter entre 2 e 100 caracteres.' }, { status: 400 });
    }

    if (senha.length < 6 || senha.length > 128) {
      return NextResponse.json({ error: 'Senha deve ter entre 6 e 128 caracteres.' }, { status: 400 });
    }

    await connectDB();

    const existe = await UserModel.findOne({ email: normalizedEmail });
    if (existe) {
      return NextResponse.json({ error: 'E-mail já cadastrado.' }, { status: 409 });
    }

    const hash = await bcrypt.hash(senha, 12);
    const user = await UserModel.create({
      nome: trimmedNome,
      email: normalizedEmail,
      senha: hash,
      ultimoAcesso: new Date(),
      emailBoasVindasEnviado: false,
    });

    // Envia e-mail de boas-vindas de forma assíncrona/não-bloqueante
    sendEmail({
      to: user.email,
      subject: `Bem-vindo(a) ao ${siteConfig.name}! 🚀`,
      react: WelcomeEmail({ nome: user.nome }),
    }).then(async (res) => {
      if (res.success) {
        await UserModel.findByIdAndUpdate(user._id, { emailBoasVindasEnviado: true });
      }
    }).catch((err) => {
      console.error('[register email async error]', err);
    });

    // Cria a notificação interna de boas-vindas
    createWelcomeNotification(user._id, user.nome).catch((err) => {
      console.error('[register notification error]', err);
    });

    const token = signToken({ id: user._id, email: user.email, plano: user.plano });

    return NextResponse.json({
      token,
      user: { _id: user._id, nome: user.nome, email: user.email, plano: user.plano, progresso_total: 0, provider: user.provider },
    }, { status: 201 });
  } catch (err: any) {
    console.error('[register]', err);
    return NextResponse.json({ error: 'Erro interno no servidor.' }, { status: 500 });
  }
}

