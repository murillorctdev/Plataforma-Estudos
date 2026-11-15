
import { siteConfig } from '@/config/site';
export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import { connectDB } from "@/lib/database";
import { UserModel } from "@/lib/models";
import { signToken } from "@/lib/auth";
import { sendEmail } from "@/lib/resend";
import { WelcomeEmail } from "@/lib/emails/WelcomeEmail";
import { createWelcomeNotification } from "@/lib/notifications";
import { authRateLimit, getClientIp } from "@/lib/rateLimit";

// ── POST /api/auth/google ─────────────────────────────────────
// Recebe o token do Google (obtido no front-end via Google Identity)
// Valida com a API do Google, cria ou busca o usuário no banco
// e retorna nosso JWT próprio
export async function POST(req: NextRequest) {
  try {
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    if (!GOOGLE_CLIENT_ID) {
      return NextResponse.json({ error: "Login com Google ainda não configurado." }, { status: 503 });
    }
    const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

    const ip = getClientIp(req);
    if (!authRateLimit(ip)) {
      return NextResponse.json(
        { error: "Muitas tentativas. Aguarde alguns minutos." },
        { status: 429 }
      );
    }

    const { credential } = await req.json();

    if (!credential) {
      return NextResponse.json(
        { error: "Token do Google não fornecido." },
        { status: 400 },
      );
    }

    // Verifica a assinatura criptográfica do token junto aos servidores do Google.
    // Isso garante que o token é genuíno e não foi forjado.
    let googlePayload: any;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: GOOGLE_CLIENT_ID,
      });
      googlePayload = ticket.getPayload();
    } catch (error) {
      console.error("[POST /api/auth/google] Erro ao verificar token:", error);
      return NextResponse.json(
        { error: "Token do Google inválido ou expirado." },
        { status: 401 },
      );
    }

    if (!googlePayload) {
      console.error("[POST /api/auth/google] googlePayload está vazio ou nulo");
      return NextResponse.json(
        { error: "Não foi possível obter dados do Google." },
        { status: 401 },
      );
    }

    const { sub: googleId, email, name, picture } = googlePayload;

    if (!email || !googleId) {
      return NextResponse.json(
        { error: "Dados insuficientes do Google." },
        { status: 400 },
      );
    }

    await connectDB();

    let user = await UserModel.findOne({
      $or: [{ email }, { providerId: googleId, provider: "google" }],
    });

    let isNewUser = false;

    if (!user) {
      // Cria novo usuário via Google com proteção atômica contra condições de corrida
      try {
        user = await UserModel.create({
          nome: name || email.split("@")[0],
          email,
          senha: null,
          provider: "google",
          providerId: googleId,
          avatar: picture || null,
          plano: "free",
          ultimoAcesso: new Date(),
          emailBoasVindasEnviado: false,
        });
        isNewUser = true;
      } catch (createErr: any) {
        if (createErr.code === '23505') {
          // Requisição concorrente já criou o documento
          user = await UserModel.findOne({ email });
          isNewUser = false;
        } else {
          throw createErr;
        }
      }
    } else if (user.provider === "local") {
      // Usuário existente com e-mail — vincula conta Google
      user.provider = "google";
      user.providerId = googleId;
      if (picture && !user.avatar) user.avatar = picture;
      user.ultimoAcesso = new Date();
      await user.save();
    } else {
      user.ultimoAcesso = new Date();
      await user.save();
    }

    // Se é um usuário recém-criado, dispara a notificação de boas-vindas
    if (isNewUser && user) {
      createWelcomeNotification(user._id, user.nome).catch((err) => {
        console.error('[google auth notification error]', err);
      });
    }

    // Se o e-mail de boas-vindas ainda não foi enviado para este usuário
    if (user && !user.emailBoasVindasEnviado) {
      sendEmail({
        to: user.email,
        subject: `Bem-vindo(a) ao ${siteConfig.name}! 🚀`,
        react: WelcomeEmail({ nome: user.nome }),
      }).then(async (res) => {
        if (res.success) {
          await UserModel.findByIdAndUpdate(user._id, { emailBoasVindasEnviado: true });
        }
      }).catch((err) => {
        console.error('[google auth email async error]', err);
      });
    }

    const token = signToken({
      id: user._id,
      email: user.email,
      plano: user.plano,
    });

    return NextResponse.json({
      token,
      isNewUser,
      user: {
        _id: user._id,
        nome: user.nome,
        email: user.email,
        plano: user.plano,
        avatar: user.avatar,
        progresso_total: user.progresso_total,
        provider: user.provider,
      },
    });
  } catch (err) {
    console.error("[POST /api/auth/google]", err);
    return NextResponse.json({ error: "Erro interno." }, { status: 500 });
  }
}
