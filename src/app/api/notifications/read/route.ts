export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { AppNotificationModel, NotificationReadModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';
import { apiRateLimit } from '@/lib/rateLimit';

export async function PUT(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown-ip';
    if (!apiRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (!decoded || (!decoded.id && !decoded.userId)) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    const userId = decoded.id || decoded.userId;
    await connectDB();

    let body: any = {};
    try {
      body = await req.json();
    } catch (e) {}

    const { notificationId } = body;

    if (notificationId) {
      // 1. Marca uma notificação individual como lida com upsert atômico
      await NotificationReadModel.updateOne(
        { userId, notificationId },
        { $setOnInsert: { readAt: new Date() } },
        { upsert: true }
      );
      return NextResponse.json({ success: true, notificationId });
    }

    // 2. Marca todas as notificações aplicáveis como lidas em lote (bulkWrite idempotente)
    const limiteData = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000);
    const applicableNotifs = await AppNotificationModel.find({
      $and: [
        {
          $or: [{ targetUserId: null }, { targetUserId: userId }],
        },
        { createdAt: { $gte: limiteData } },
      ],
    })
      .select('_id')
      .limit(50)
      .lean();

    if (applicableNotifs.length > 0) {
      const ops = applicableNotifs.map((n: any) => ({
        updateOne: {
          filter: { userId, notificationId: n._id },
          update: { $setOnInsert: { readAt: new Date() } },
          upsert: true,
        },
      }));

      await NotificationReadModel.bulkWrite(ops);
    }

    return NextResponse.json({ success: true, count: applicableNotifs.length });
  } catch (error) {
    console.error('Erro em notifications-read:', error);
    return NextResponse.json({ error: 'Erro interno no servidor' }, { status: 500 });
  }
}
