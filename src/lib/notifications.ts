import { connectDB } from '@/lib/database';
import { AppNotificationModel, UserModel } from '@/lib/models';

/**
 * Cria a notificação privada de boas-vindas no primeiro cadastro do aluno.
 */
export async function createWelcomeNotification(userId: string | any, nome: string) {
  try {
    await connectDB();
    const firstName = nome ? nome.trim().split(' ')[0] : 'Aluno';
    
    // Verifica se já existe para evitar qualquer duplicidade
    const existe = await AppNotificationModel.findOne({
      targetUserId: userId,
      tipo: 'boas_vindas',
    });

    if (!existe) {
      await AppNotificationModel.create({
        titulo: `Bem-vindo(a), ${firstName}! 🚀`,
        mensagem: 'Explore os cursos em vídeo, resolva exercícios comentados e faça simulados no padrão ENEM.',
        tipo: 'boas_vindas',
        link: '/area-do-aluno',
        targetUserId: userId,
        criadoPor: 'Sistema',
        totalDestinatarios: 1,
      });
    }
  } catch (err) {
    console.error('[createWelcomeNotification error]', err);
  }
}

/**
 * Cria uma notificação global para a base inteira de alunos (ex: aviso de manutenção ou mensagem do admin).
 */
export async function createBroadcastNotification(params: {
  titulo: string;
  mensagem: string;
  tipo?: 'sistema' | 'conteudo' | 'manutencao';
  link?: string | null;
  criadoPor?: string;
  totalDestinatarios?: number;
}) {
  try {
    await connectDB();
    const total = params.totalDestinatarios ?? (await UserModel.countDocuments());

    const notif = await AppNotificationModel.create({
      titulo: params.titulo.trim(),
      mensagem: params.mensagem.trim(),
      tipo: params.tipo || 'sistema',
      link: params.link || null,
      targetUserId: null, // Global
      criadoPor: params.criadoPor || 'Admin',
      totalDestinatarios: total,
    });

    return notif;
  } catch (err) {
    console.error('[createBroadcastNotification error]', err);
    throw err;
  }
}

/**
 * Cria notificação automática quando uma unidade completa nova (módulo ou simulado) é lançada.
 */
export async function createNewContentNotification(params: {
  titulo: string;
  mensagem: string;
  link: string;
  criadoPor?: string;
}) {
  try {
    await connectDB();
    const total = await UserModel.countDocuments();

    const notif = await AppNotificationModel.create({
      titulo: params.titulo.trim(),
      mensagem: params.mensagem.trim(),
      tipo: 'conteudo',
      link: params.link,
      targetUserId: null,
      criadoPor: params.criadoPor || 'Sistema',
      totalDestinatarios: total,
    });

    return notif;
  } catch (err) {
    console.error('[createNewContentNotification error]', err);
  }
}
