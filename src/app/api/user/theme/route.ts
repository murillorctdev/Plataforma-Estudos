import { NextResponse } from 'next/server';
import { query } from '@/lib/database';
import { verifyToken } from '@/lib/auth';
import { isThemePreference } from '@/lib/theme';

// Cada aluno só lê e grava o próprio tema: o _id vem sempre do token, nunca do corpo.
function userIdFrom(req: Request): string | null {
  const header = req.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) return null;
  const decoded = verifyToken(header.slice(7));
  return decoded?.id ? String(decoded.id) : null;
}

// 42703 = coluna inexistente (migração 202612080001 ainda não aplicada): o site segue com o localStorage.
const colunaAusente = (e: any) => e?.code === '42703';

export async function GET(req: Request) {
  const id = userIdFrom(req);
  if (!id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  try {
    const rows = await query('select "theme" from app_private."users" where "_id" = $1', [id]);
    if (!rows.length) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
    return NextResponse.json({ theme: rows[0].theme ?? null });
  } catch (e) {
    if (colunaAusente(e)) return NextResponse.json({ theme: null });
    console.error('[api/user/theme] GET', e);
    return NextResponse.json({ error: 'Erro ao ler o tema' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const id = userIdFrom(req);
  if (!id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const theme = body?.theme;
  if (!isThemePreference(theme)) return NextResponse.json({ error: 'Tema inválido' }, { status: 400 });
  try {
    const rows = await query(
      'update app_private."users" set "theme" = $1, "updatedAt" = now() where "_id" = $2 returning "theme"',
      [theme, id],
    );
    if (!rows.length) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
    return NextResponse.json({ theme: rows[0].theme });
  } catch (e) {
    if (colunaAusente(e)) return NextResponse.json({ theme, saved: false });
    console.error('[api/user/theme] PUT', e);
    return NextResponse.json({ error: 'Erro ao salvar o tema' }, { status: 500 });
  }
}
