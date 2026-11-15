export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/adminAuth';
import { getFinancialOverview } from '@/lib/asaas';

export async function GET(req: NextRequest) {
  const auth = await verifyAdmin(req, 'financeiro');
  if (auth !== true) return auth;
  if (!process.env.ASAAS_API_KEY) return NextResponse.json({ error: 'A integração financeira ainda não está configurada.' }, { status: 503 });
  try {
    return NextResponse.json(await getFinancialOverview());
  } catch {
    return NextResponse.json({ error: 'Não foi possível consultar as cobranças. Tente novamente.' }, { status: 502 });
  }
}
