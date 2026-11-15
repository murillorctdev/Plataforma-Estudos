export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { PlanoEstudoModel, UserModel } from '@/lib/models';
import { sendNotificationEmail } from '@/lib/resend';
import { LembretePlanoEmail, type ItemLembrete } from '@/lib/emails/LembretePlanoEmail';
import { calcularFeitos, diaDaSemana, diasEntre, hojeBrasilia, type ItemPlano } from '@/lib/planoEstudo';
import { AREAS } from '@/data/areas';
import { getVestibular } from '@/data/vestibulares';

const obrigatorio = (i: ItemPlano) => !i.opcional && !i.aprofundamento && !i.emProducao;
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

function dataPorExtenso(iso: string) {
  const [, m, d] = iso.split('-').map(Number);
  return `${DIAS[diaDaSemana(iso)]}, ${d} de ${MESES[m - 1]}`;
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}

/**
 * Lembrete diário do plano de estudos: de manhã, quem tem estudo marcado para hoje e ainda não
 * terminou recebe um e-mail com o que fazer. `?dry=1` só mostra o que seria enviado, sem enviar nem marcar.
 */
async function handleCron(req: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = req.headers.get('authorization');
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
    if (!cronSecret || bearerToken !== cronSecret) {
      console.warn('[Cron Lembrete Plano] Acesso negado: Secret token inválido ou ausente.');
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }

    const dry = req.nextUrl.searchParams.get('dry') === '1';
    const hoje = hojeBrasilia();
    await connectDB();

    const planos: any[] = await PlanoEstudoModel.find({ lembreteEnviadoEm: { $ne: hoje } })
      .select('user_id semanas diasSemana dataProva vestibulares createdAt')
      .lean();

    const nomeDaArea = new Map(AREAS.map((a) => [a.id, a.titulo]));
    let enviados = 0, falhas = 0, semEstudo = 0, jaFeito = 0;
    const previa: any[] = [];

    for (const plano of planos) {
      try {
        if (!(plano.diasSemana || []).includes(diaDaSemana(hoje))) { semEstudo++; continue; }
        if (diasEntre(hoje, new Date(plano.dataProva).toISOString().slice(0, 10)) < 0) { semEstudo++; continue; }

        const itens: ItemPlano[] = (plano.semanas || []).flatMap((s: any) => s.itens || []);
        const deHoje = itens.filter((i) => i.dia === hoje && obrigatorio(i));
        if (!deHoje.length) { semEstudo++; continue; }

        const feitos = await calcularFeitos({ semanas: plano.semanas, createdAt: plano.createdAt }, String(plano.user_id));
        const faltam = deHoje.filter((i) => !feitos.has(i.key));
        if (!faltam.length) { jaFeito++; continue; }

        const pendentes = itens.filter((i) => i.dia < hoje && obrigatorio(i) && !feitos.has(i.key)).length;
        const aluno: any = await UserModel.findById(plano.user_id).select('nome email streakAtual emailNotifications').lean();
        if (!aluno?.email) continue;

        const lembrete: ItemLembrete[] = faltam.map((i) => ({ titulo: i.titulo, area: i.area ? nomeDaArea.get(i.area) || '' : '', minutos: i.minutos }));
        const totalMinutos = faltam.reduce((s, i) => s + i.minutos, 0);
        const vest = getVestibular((plano.vestibulares || [])[0]);
        const nomeProva = vest?.nome || 'a sua prova';
        const diaDoPlano = faltam.find((i) => i.diaNumero)?.diaNumero;
        const assunto = `Hoje no seu plano: ${lembrete[0].titulo} (${totalMinutos} min)`;

        if (dry) {
          previa.push({ email: aluno.email, receberia: aluno.emailNotifications !== false, assunto, itens: lembrete.length, pendentes });
          continue;
        }

        // Marca antes de enviar: se a Vercel repetir a execução, o aluno não recebe duas vezes
        await PlanoEstudoModel.updateOne({ _id: plano._id }, { lembreteEnviadoEm: hoje });
        const r = await sendNotificationEmail(String(plano.user_id), {
          to: aluno.email,
          subject: assunto,
          react: LembretePlanoEmail({
            nome: aluno.nome,
            dataTexto: dataPorExtenso(hoje),
            itens: lembrete,
            totalMinutos,
            diasParaProva: diasEntre(hoje, new Date(plano.dataProva).toISOString().slice(0, 10)),
            nomeProva,
            diaDoPlano,
            streak: aluno.streakAtual || 0,
            pendentes,
          }),
        });
        if (r === undefined || r.success) enviados++;
        else {
          falhas++;
          console.error(`[Cron Lembrete Plano] Falha ao enviar para ${aluno.email}: ${r.error}`);
          await PlanoEstudoModel.updateOne({ _id: plano._id }, { lembreteEnviadoEm: null });
        }
      } catch (err) {
        falhas++;
        console.error('[Cron Lembrete Plano] Exceção ao processar um plano:', err);
        await PlanoEstudoModel.updateOne({ _id: plano._id }, { lembreteEnviadoEm: null }).catch(() => {});
      }
    }

    console.log(`[Cron Lembrete Plano] ${hoje}: planos ${planos.length} | enviados ${enviados} | já feito ${jaFeito} | sem estudo hoje ${semEstudo} | falhas ${falhas}${dry ? ' (simulação)' : ''}`);
    return NextResponse.json({ success: true, dia: hoje, simulacao: dry, stats: { planos: planos.length, enviados, jaFeito, semEstudoHoje: semEstudo, falhas }, ...(dry ? { previa } : {}) });
  } catch (err: any) {
    console.error('[Cron Lembrete Plano Exceção]', err);
    return NextResponse.json({ error: 'Erro interno ao processar o lembrete do plano.' }, { status: 500 });
  }
}
