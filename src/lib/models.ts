// Server-side repositories backed by Supabase PostgreSQL.
import { repository } from './db/repository';

export const UserModel = repository('User');
export const ConteudoModel = repository('Conteudo');
export const AulaModel = repository('Aula');
export const ProgressoModel = repository('Progresso');
export const AssinaturaModel = repository('Assinatura');
export const PaymentModel = repository('Payment');
export const FeedbackModel = repository('Feedback');
export const ExercicioModel = repository('Exercicio');
export const ExercicioRespostaModel = repository('ExercicioResposta');
export const PlanoEstudoModel = repository('PlanoEstudo');
export const AdminStaffModel = repository('AdminStaff');
export const AdminAtividadeModel = repository('AdminAtividade');
export const PasswordResetTokenModel = repository('PasswordResetToken');
export const AppNotificationModel = repository('AppNotification');
export const NotificationReadModel = repository('NotificationRead');
export const NotificationDismissedModel = repository('NotificationDismissed');
export const SimuladoModel = repository('Simulado');
export const SimuladoTentativaModel = repository('SimuladoTentativa');
