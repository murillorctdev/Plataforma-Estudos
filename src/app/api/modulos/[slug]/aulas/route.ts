export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { temAcessoPremium, type ContaPlano } from "@/lib/acessoPremium";
import { connectDB } from "@/lib/database";
import { ConteudoModel, AulaModel, ProgressoModel, UserModel, ExercicioModel } from "@/lib/models";
import { verifyToken } from "@/lib/auth";
import { getModuleBySlug } from "@/data/modules";
import { getAreaByModuleSlug } from "@/data/areas";

/**
 * Retorna a "Tela de Aulas" completa de um módulo em uma única chamada:
 * todas as seções (Conteudo = submódulos) com suas aulas, já com
 * concluida/bloqueada resolvidos para o usuário autenticado (se houver),
 * mais o progresso agregado do módulo inteiro.
 *
 * `relevancia` ainda não é um dado curado manualmente — é inferida aqui
 * (primeira aula da seção = "alta", títulos de revisão/simulado = "baixa",
 * resto = "media") até existir uma curadoria real por aula.
 */
function inferirRelevancia(titulo: string, ordem: number): "alta" | "media" | "baixa" {
  if (ordem === 1) return "alta";
  if (/revis[ãa]o|simulado|question(ões|arios)?|exerc[ií]cios/i.test(titulo)) return "baixa";
  return "media";
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const modulo = getModuleBySlug(decodeURIComponent(slug));
    if (!modulo) {
      return NextResponse.json({ error: "Módulo não encontrado." }, { status: 404 });
    }

    await connectDB();

    const secoesConteudo = await ConteudoModel.find({ categoria: modulo.nome })
      .sort({ ordem: 1, nome: 1 })
      .lean();

    const secaoIds = secoesConteudo.map((s: any) => s._id);
    const todasAulas = await AulaModel.find({ conteudo_id: { $in: secaoIds } })
      .sort({ ordem: 1 })
      .lean();

    // Quizzes de checagem: Exercicio já vinculado a uma seção (Conteudo) via
    // conteudo_id. Não é dado fabricado — só aparece quando existe mesmo.
    const exerciciosDasSecoes = await ExercicioModel.find({ conteudo_id: { $in: secaoIds } })
      .select("_id titulo conteudo_id questoes")
      .lean();
    const quizPorConteudo = new Map<string, { ids: string[]; titulo: string; numQuestoes: number }>();
    for (const ex of exerciciosDasSecoes as any[]) {
      const key = ex.conteudo_id.toString();
      const atual = quizPorConteudo.get(key);
      const numQuestoesDoExercicio = (ex.questoes || []).length;
      if (atual) {
        atual.ids.push(ex._id.toString());
        atual.numQuestoes += numQuestoesDoExercicio;
        atual.titulo = `Exercícios: ${secoesConteudo.find((s: any) => s._id.toString() === key)?.nome ?? ""}`;
      } else {
        quizPorConteudo.set(key, {
          ids: [ex._id.toString()],
          titulo: ex.titulo,
          numQuestoes: numQuestoesDoExercicio,
        });
      }
    }

    // Usuário autenticado (opcional) — resolve plano para saber o que está bloqueado
    const auth = req.headers.get("authorization");
    let userId: string | null = null;
    let plano: "free" | "premium" = "free";
    if (auth?.startsWith("Bearer ")) {
      const payload = verifyToken(auth.slice(7));
      if (payload) {
        userId = payload.id;
        const user = (await UserModel.findById(payload.id).select("plano plan planActive planExpiresAt assinaturaStatus").lean()) as
          | ContaPlano
          | null;
        if (temAcessoPremium(user)) plano = "premium";
      }
    }

    let concluidasSet = new Set<string>();
    if (userId) {
      const progressos = await ProgressoModel.find({
        user_id: userId,
        aula_id: { $in: todasAulas.map((a: any) => a._id.toString()) },
        concluido: true,
      }).lean();
      concluidasSet = new Set(progressos.map((p: any) => p.aula_id.toString()));
    }

    const aulasPorConteudo = new Map<string, any[]>();
    for (const aula of todasAulas as any[]) {
      const key = aula.conteudo_id.toString();
      if (!aulasPorConteudo.has(key)) aulasPorConteudo.set(key, []);
      aulasPorConteudo.get(key)!.push(aula);
    }

    let totalAulasModulo = 0;
    let totalConcluidasModulo = 0;

    const secoes = secoesConteudo.map((secao: any) => {
      const aulasDaSecao = aulasPorConteudo.get(secao._id.toString()) || [];
      const acessoDaSecao = secao.tipoAcesso || (secao.categoria === "Fundamentos" ? "free" : "premium");

      const aulas = aulasDaSecao.map((aula: any) => {
        const bloqueada = plano !== "premium" && (acessoDaSecao === "premium" || aula.tipo === "premium");
        const concluida = concluidasSet.has(aula._id.toString());

        totalAulasModulo++;
        if (concluida) totalConcluidasModulo++;

        return {
          id: aula._id.toString(),
          titulo: aula.titulo,
          tipo: aula.materialPdf && !aula.video_url ? "pdf" : "video",
          duracao: aula.duracao || "0:00",
          relevancia: inferirRelevancia(aula.titulo, aula.ordem),
          concluida,
          bloqueada,
          ordem: aula.ordem,
        };
      });

      const quiz = quizPorConteudo.get(secao._id.toString());

      return {
        id: secao._id.toString(),
        titulo: secao.nome,
        aulas,
        quiz: quiz
          ? { id: quiz.ids[0], titulo: quiz.titulo, numQuestoes: quiz.numQuestoes }
          : null,
      };
    });

    const progresso = totalAulasModulo > 0
      ? Math.round((totalConcluidasModulo / totalAulasModulo) * 100)
      : 0;

    const area = getAreaByModuleSlug(modulo.slug);

    return NextResponse.json({
      id: modulo.slug,
      titulo: modulo.nome,
      icone: modulo.glyph,
      tipoAcesso: modulo.tipoAcesso,
      progresso,
      area: area ? { id: area.id, titulo: area.titulo } : null,
      secoes,
    });
  } catch (err) {
    console.error("[GET /api/modulos/:slug/aulas]", err);
    return NextResponse.json({ error: "Erro ao buscar aulas do módulo." }, { status: 500 });
  }
}
