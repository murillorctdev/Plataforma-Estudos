export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { temAcessoPremium, type ContaPlano } from "@/lib/acessoPremium";
import { connectDB } from "@/lib/database";
import { AulaModel, ConteudoModel, ProgressoModel, UserModel } from "@/lib/models";
import { verifyToken } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    await connectDB();

    const aulas = await AulaModel.find({ conteudo_id: id })
      .sort({ ordem: 1 })
      .lean();
    const conteudo = await ConteudoModel.findById(id).select("categoria tipoAcesso").lean() as { categoria?: string; tipoAcesso?: "free" | "premium" } | null;
    const acessoDoModulo = conteudo?.tipoAcesso || (conteudo?.categoria === "Fundamentos" ? "free" : "premium");

    // Obtém dados do usuário autenticado (opcional)
    const auth = req.headers.get("authorization");
    let userId: string | null = null;
    let plano: "free" | "premium" = "free";

    if (auth?.startsWith("Bearer ")) {
      const payload = verifyToken(auth.slice(7));
      if (payload) {
        userId = payload.id;
        const user = (await UserModel.findById(payload.id)
          .select("plano plan planActive planExpiresAt assinaturaStatus")
          .lean()) as ContaPlano | null;
        if (temAcessoPremium(user)) plano = "premium";
      }
    }

    // Progresso do usuário para este conteúdo
    let progressoSet = new Set<string>();
    if (userId) {
      const progressos = await ProgressoModel.find({
        user_id: userId,
        aula_id: { $in: aulas.map((a: any) => a._id.toString()) },
        concluido: true,
      }).lean();
      progressos.forEach((p: any) => progressoSet.add(p.aula_id.toString()));
    }

    const result = aulas.map((aula: any) => {
      // Regra de bloqueio — simples e definitiva:
      // - tipo "free"    → sempre acessível (para qualquer usuário)
      // - tipo "premium" → bloqueada para usuários free, liberada para premium
      const bloqueada = plano !== "premium" && (acessoDoModulo === "premium" || aula.tipo === "premium");
      const concluida = progressoSet.has(aula._id.toString());

      return {
        ...aula,
        video_url: bloqueada ? "" : aula.video_url,
        materialPdf: bloqueada ? "" : aula.materialPdf,
        concluido: concluida,
        concluida,
        bloqueada,
      };
    });


    return NextResponse.json(result);
  } catch (err) {
    console.error("[GET /conteudos/:id/aulas]", err);
    return NextResponse.json(
      { error: "Erro ao buscar aulas." },
      { status: 500 },
    );
  }
}
