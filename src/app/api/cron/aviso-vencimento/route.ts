
import { siteConfig } from '@/config/site';
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { UserModel } from '@/lib/models';
import { sendEmail } from '@/lib/resend';
import { AssinaturaVencendoEmail } from '@/lib/emails/AssinaturaVencendoEmail';

const DIA = 24 * 60 * 60 * 1000;
const AVISAR_COM_DIAS = 7;
const FUSO = 'America/Sao_Paulo';

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}

/**
 * Avisa 7 dias antes do fim do acesso pago, só de quem NÃO vai renovar sozinho:
 * plano anual (pagamento único) ou mensal cancelado. Mensal ativo renova pela cobrança do Asaas.
 * É um aviso da conta (não de marketing): sai mesmo com as notificações por e-mail desligadas.
 * `?dry=1` só mostra quem receberia.
 */
async function handleCron(req: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = req.headers.get('authorization');
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
    if (!cronSecret || bearerToken !== cronSecret) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }

    const dry = req.nextUrl.searchParams.get('dry') === '1';
    await connectDB();

    const agora = new Date();
    const candidatos: any[] = await UserModel.find({
      planActive: true,
      plano: { $ne: 'premium' }, // premium liberado à mão não vence
      planExpiresAt: { $gt: agora, $lte: new Date(agora.getTime() + AVISAR_COM_DIAS * DIA) },
      $or: [{ plan: 'anual' }, { assinaturaStatus: 'cancelada' }],
    }).select('nome email plan planExpiresAt assinaturaStatus avisoVencimentoPara');

    let enviados = 0, falhas = 0;
    const previa: any[] = [];

    for (const u of candidatos) {
      const fim: Date = u.planExpiresAt;
      // Já avisamos sobre este mesmo fim de acesso (renovar muda a data e libera um novo aviso)
      if (u.avisoVencimentoPara && u.avisoVencimentoPara.getTime() === fim.getTime()) continue;

      const dias = Math.max(1, Math.ceil((fim.getTime() - agora.getTime()) / DIA));
      const plano = u.plan === 'anual' ? 'anual' : 'mensal';

      if (dry) {
        previa.push({ email: u.email, plano, termina: fim.toISOString().slice(0, 10), dias, cancelada: u.assinaturaStatus === 'cancelada' });
        continue;
      }

      try {
        await UserModel.updateOne({ _id: u._id }, { avisoVencimentoPara: fim });
        const r = await sendEmail({
          to: u.email,
          subject: dias <= 1 ? `Seu acesso ao ${siteConfig.name} termina amanhã` : `Seu acesso ao ${siteConfig.name} termina em ${dias} dias`,
          react: AssinaturaVencendoEmail({
            nome: u.nome,
            plano,
            acessoAte: fim.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: FUSO }),
            diasRestantes: dias,
            cancelada: u.assinaturaStatus === 'cancelada',
          }),
        });
        if (r.success) enviados++;
        else {
          falhas++;
          console.error(`[Cron Aviso Vencimento] Falha ao enviar para ${u.email}: ${r.error}`);
          await UserModel.updateOne({ _id: u._id }, { avisoVencimentoPara: null });
        }
      } catch (err) {
        falhas++;
        console.error('[Cron Aviso Vencimento] Exceção:', err);
        await UserModel.updateOne({ _id: u._id }, { avisoVencimentoPara: null }).catch(() => {});
      }
    }

    console.log(`[Cron Aviso Vencimento] candidatos ${candidatos.length} | enviados ${enviados} | falhas ${falhas}${dry ? ' (simulação)' : ''}`);
    return NextResponse.json({ ok: true, simulacao: dry, candidatos: candidatos.length, enviados, falhas, ...(dry ? { previa } : {}) });
  } catch (err) {
    console.error('[Cron Aviso Vencimento]', err);
    return NextResponse.json({ error: 'Erro ao avisar vencimentos.' }, { status: 500 });
  }
}
