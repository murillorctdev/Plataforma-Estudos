export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/database';
import { UserModel } from '@/lib/models';
import { signToken } from '@/lib/auth';
import { authRateLimit, getClientIp } from '@/lib/rateLimit';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!authRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Muitas tentativas de login. Aguarde alguns minutos.' },
        { status: 429 }
      );
    }

    const { email, senha } = await req.json();

    if (!email || !senha) {
      return NextResponse.json({ error: 'Preencha todos os campos.' }, { status: 400 });
    }
    if (typeof email !== 'string' || typeof senha !== 'string') {
      return NextResponse.json({ error: 'Formato de dados inválido.' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();

    await connectDB();

    const user = await UserModel.findOne({ email: normalizedEmail });
    if (!user || !user.senha) {
      // Se for usuário OAuth sem senha local ou usuário não cadastrado
      return NextResponse.json({ error: 'E-mail ou senha incorretos.' }, { status: 401 });
    }

    const valido = await bcrypt.compare(senha, user.senha);
    if (!valido) {
      return NextResponse.json({ error: 'E-mail ou senha incorretos.' }, { status: 401 });
    }

    const token = signToken({ id: user._id, email: user.email, plano: user.plano });

    return NextResponse.json({
      token,
      user: {
        _id: user._id,
        nome: user.nome,
        email: user.email,
        plano: user.plano,
        progresso_total: user.progresso_total,
        provider: user.provider,
      },
    });
  } catch (err: any) {
    console.error('[login]', err);
    return NextResponse.json({ error: 'Erro interno no servidor.' }, { status: 500 });
  }
}

