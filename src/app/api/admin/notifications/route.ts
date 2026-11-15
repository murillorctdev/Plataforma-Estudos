export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { AppNotificationModel, UserModel } from '@/lib/models';
import { verifyAdmin } from '@/lib/adminAuth';

/**
 * GET /api/admin/notifications
 * Retorna o histórico de notificações globais (admin view), sem filtro de destinatário.
 */
export async function GET(req: NextRequest) {
  const auth = await verifyAdmin(req, 'avisos');
  if (auth !== true) return auth;

  try {
    await connectDB();

    const notifications = await AppNotificationModel.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const formatted = notifications.map((n: any) => ({
      _id: String(n._id),
      titulo: n.titulo,
      mensagem: n.mensagem,
      tipo: n.tipo,
      link: n.link || null,
      targetUserId: n.targetUserId ? String(n.targetUserId) : null,
      criadoPor: n.criadoPor || 'Sistema',
      totalDestinatarios: n.totalDestinatarios || 0,
      createdAt: n.createdAt,
    }));

    return NextResponse.json(formatted);
  } catch (err) {
    console.error('[GET /api/admin/notifications]', err);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}

/**
 * POST /api/admin/notifications
 * Cria e envia um aviso/broadcast para todos os alunos.
 * Body: { titulo, mensagem, tipo, link? }
 */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req, 'avisos');
  if (auth !== true) return auth;

  try {
    await connectDB();

    const body = await req.json();
    const { titulo, mensagem, tipo, link } = body;

    if (!titulo?.trim() || !mensagem?.trim()) {
      return NextResponse.json({ error: 'Título e mensagem são obrigatórios.' }, { status: 400 });
    }

    const tiposValidos = ['sistema', 'conteudo', 'manutencao'];
    const tipoFinal = tiposValidos.includes(tipo) ? tipo : 'sistema';

    const totalDestinatarios = await UserModel.countDocuments();

    const notif = await AppNotificationModel.create({
      titulo: titulo.trim(),
      mensagem: mensagem.trim(),
      tipo: tipoFinal,
      link: link?.trim() || null,
      targetUserId: null, // Global broadcast
      criadoPor: 'Admin',
      totalDestinatarios,
    });

    return NextResponse.json({
      _id: String(notif._id),
      titulo: notif.titulo,
      mensagem: notif.mensagem,
      tipo: notif.tipo,
      link: notif.link,
      totalDestinatarios,
      createdAt: notif.createdAt,
    }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/admin/notifications]', err);
    return NextResponse.json({ error: 'Erro ao enviar notificação.' }, { status: 500 });
  }
}
