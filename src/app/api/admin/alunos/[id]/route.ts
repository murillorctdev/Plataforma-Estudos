export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { isValidId } from '@/lib/db/ids';
import { connectDB } from "@/lib/database";
import {
  AssinaturaModel, AulaModel, ExercicioRespostaModel, PlanoEstudoModel, ProgressoModel, SimuladoTentativaModel, UserModel,
} from "@/lib/models";
import { verifyAdmin } from "@/lib/adminAuth";
import { temAcessoPremium } from "@/lib/acessoPremium";

/** Ficha completa de um aluno: conta, estudo, plano de estudos e assinaturas. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await verifyAdmin(req, "alunos");
  if (auth !== true) return auth;

  const { id } = await params;
  if (!isValidId(id)) return NextResponse.json({ error: "Aluno inválido." }, { status: 400 });
  await connectDB();

  const u: any = await UserModel.findById(id)
    .select("-senha -cpf -providerId -asaasCustomerId")
    .lean();
  if (!u) return NextResponse.json({ error: "Aluno não encontrado." }, { status: 404 });

  const [concluidas, totalAulas, ultimasAulas, respostas, acertos, ultimaResposta, tentativas, plano, assinaturas] = await Promise.all([
    ProgressoModel.countDocuments({ user_id: id, concluido: true }),
    AulaModel.countDocuments(),
    ProgressoModel.find({ user_id: id, concluido: true }).sort({ data_conclusao: -1, updatedAt: -1 }).limit(5).select("aula_id data_conclusao updatedAt").lean(),
    ExercicioRespostaModel.countDocuments({ user_id: id }),
    ExercicioRespostaModel.countDocuments({ user_id: id, correta: true }),
    ExercicioRespostaModel.findOne({ user_id: id }).sort({ updatedAt: -1 }).select("updatedAt").lean(),
    SimuladoTentativaModel.find({ user_id: id }).sort({ concluidoEm: -1 }).select("percentual concluidoEm").lean(),
    PlanoEstudoModel.findOne({ user_id: id }).select("vestibulares dataProva diasSemana createdAt aulasNoPlano").lean(),
    AssinaturaModel.find({ user_id: id }).sort({ inicio: -1 }).limit(10).lean(),
  ]);

  const aulas: any[] = await AulaModel.find({ _id: { $in: ultimasAulas.map((p: any) => p.aula_id).filter(isValidId) } }).select("titulo").lean();
  const tituloDe = new Map(aulas.map((a) => [String(a._id), a.titulo]));

  const mediaSimulados = tentativas.length ? Math.round(tentativas.reduce((s: number, t: any) => s + (t.percentual || 0), 0) / tentativas.length) : null;

  return NextResponse.json({
    aluno: {
      id: String(u._id),
      nome: u.nome,
      email: u.email,
      avatar: u.avatar || null,
      provider: u.provider,
      plano: u.plano,
      premiumAgora: temAcessoPremium(u),
      pagamento: { plan: u.plan, ativo: !!u.planActive, expiraEm: u.planExpiresAt || null, assinaturaStatus: u.assinaturaStatus || null },
      cadastro: u.createdAt,
      ultimaAtividade: u.ultimaAtividade || null,
      ultimoAcesso: u.ultimoAcesso || null,
      streakAtual: u.streakAtual || 0,
      streakMaximo: u.streakMaximo || 0,
      recebeEmails: u.emailNotifications !== false,
    },
    estudo: {
      aulasConcluidas: concluidas,
      totalAulas,
      ultimasAulas: ultimasAulas.map((p: any) => ({ titulo: tituloDe.get(String(p.aula_id)) || "Aula removida", quando: p.data_conclusao || p.updatedAt })),
      exerciciosRespondidos: respostas,
      exerciciosAcertos: acertos,
      ultimoExercicio: (ultimaResposta as any)?.updatedAt || null,
      simulados: { feitos: tentativas.length, media: mediaSimulados, ultimo: (tentativas[0] as any)?.concluidoEm || null },
    },
    planoEstudos: plano
      ? {
          vestibulares: (plano as any).vestibulares,
          dataProva: (plano as any).dataProva,
          diasPorSemana: (plano as any).diasSemana?.length || 0,
          criadoEm: (plano as any).createdAt,
        }
      : null,
    assinaturas: assinaturas.map((a: any) => ({
      id: String(a._id), plano: a.plano, status: a.status, valor: a.valor, inicio: a.inicio, expira: a.expira, canceladaEm: a.canceladaEm || null,
    })),
  });
}
