import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { UserModel, AppNotificationModel, NotificationReadModel, NotificationDismissedModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';
import { calcularXP } from '@/lib/xp';

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    await connectDB();
    const user = await UserModel.findById(decoded.id).select('nome streakAtual streakMaximo ultimaAtividade createdAt');

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
    }

    // XP em paralelo com as consultas de avisos; id sempre do token verificado.
    // Se falhar, o topo segue sem o número em vez de quebrar.
    const xpPromise = calcularXP(String(user._id)).then(
      (r) => r.xp,
      (err) => {
        console.error('Erro ao calcular XP:', err);
        return null;
      },
    );

    // Calcula e ajusta o streak no momento da visualização se necessário
    const agora = new Date();
    const ultimaAtividade = user.ultimaAtividade ? new Date(user.ultimaAtividade) : null;
    let perdeuStreak = false;

    if (ultimaAtividade) {
      const getMidnightInSaoPaulo = (d: Date) => {
        const parts = new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/Sao_Paulo', year: 'numeric', month: 'numeric', day: 'numeric'
        }).formatToParts(d);
        const year = parseInt(parts.find(p => p.type === 'year')?.value || '0', 10);
        const month = parseInt(parts.find(p => p.type === 'month')?.value || '0', 10) - 1;
        const day = parseInt(parts.find(p => p.type === 'day')?.value || '0', 10);
        return new Date(year, month, day);
      };
      
      const msPorDia = 1000 * 60 * 60 * 24;
      const dataAgora = getMidnightInSaoPaulo(agora);
      const dataUltima = getMidnightInSaoPaulo(ultimaAtividade);
      
      const diferencaDias = Math.round((dataAgora.getTime() - dataUltima.getTime()) / msPorDia);
      
      if (diferencaDias > 1 && user.streakAtual > 0) {
        perdeuStreak = true;
      }
    }

    const streakDisplay = perdeuStreak ? 0 : (user.streakAtual || 0);

    // Consulta notificações relevantes (últimos 45 dias, limite de 40), excluindo as dispensadas
    const limiteData = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000);

    const dismissedReceipts = await NotificationDismissedModel.find({
      userId: user._id,
    })
      .select('notificationId')
      .lean();

    const dismissedIds = dismissedReceipts.map((d: any) => d.notificationId);

    const queryConditions: any[] = [
      {
        $or: [
          { targetUserId: null }, // Global
          { targetUserId: user._id }, // Privada
        ],
      },
      { createdAt: { $gte: limiteData } },
    ];

    if (dismissedIds.length > 0) {
      queryConditions.push({ _id: { $nin: dismissedIds } });
    }

    const rawNotifications = await AppNotificationModel.find({
      $and: queryConditions,
    })
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();

    // Busca recibos de leitura do usuário
    const notifIds = rawNotifications.map((n: any) => n._id);
    const readReceipts = await NotificationReadModel.find({
      userId: user._id,
      notificationId: { $in: notifIds },
    })
      .select('notificationId')
      .lean();

    const readSet = new Set(readReceipts.map((r: any) => String(r.notificationId)));

    let unreadCount = 0;
    const notifications = rawNotifications.map((n: any) => {
      const isLida = readSet.has(String(n._id));
      if (!isLida) unreadCount += 1;

      return {
        _id: String(n._id),
        titulo: n.titulo,
        mensagem: n.mensagem,
        tipo: n.tipo,
        link: n.link,
        lida: isLida,
        createdAt: n.createdAt,
      };
    });

    const xp = await xpPromise;

    return NextResponse.json({
      nome: user.nome,
      streak: streakDisplay,
      ...(xp === null ? {} : { xp }),
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error('Erro em topbar-data:', error);
    return NextResponse.json({ error: 'Erro interno no servidor' }, { status: 500 });
  }
}
