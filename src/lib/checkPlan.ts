import { UserModel } from './models';
import { temAcessoPremium } from './acessoPremium';

export async function checkPlan(email: string): Promise<boolean> {
  const user = await UserModel.findOne({ email }).select('plano plan planActive planExpiresAt assinaturaStatus').lean();
  return temAcessoPremium(user as any);
}
