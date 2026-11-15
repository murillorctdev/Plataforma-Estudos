export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { expirarVencidas } from '@/lib/expirarAssinaturas';

/** Cron diário: encerra o premium de quem passou da validade (anual após 1 ano, mensal sem renovação). */
export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}

async function handleCron(req: NextRequest) {
  try {
    // Mesmo esquema do cron de inatividade: só via header Authorization (o Vercel Cron já manda).
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = req.headers.get('authorization');
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
    if (!cronSecret || bearerToken !== cronSecret) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }

    await connectDB();
    const encerrados = await expirarVencidas();
    console.log(`[Cron Assinaturas] ${encerrados} acesso(s) premium vencido(s) encerrado(s).`);
    return NextResponse.json({ ok: true, encerrados });
  } catch (err) {
    console.error('[Cron Assinaturas]', err);
    return NextResponse.json({ error: 'Erro ao expirar assinaturas.' }, { status: 500 });
  }
}
