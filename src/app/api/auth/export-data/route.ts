export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { connectDB } from "@/lib/database";
import { UserModel, ProgressoModel, FeedbackModel } from "@/lib/models";

export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Nao autorizado." }, { status: 401 });
  }

  const payload = verifyToken(auth.slice(7));
  if (!payload) {
    return NextResponse.json({ error: "Token invalido." }, { status: 401 });
  }

  try {
    await connectDB();

    const userId = payload.id;

    const [user, progresso, feedback] = await Promise.all([
      UserModel.findById(userId).select("-senha"),
      ProgressoModel.find({ user_id: userId }),
      FeedbackModel.find({ user_id: userId }),
    ]);

    if (!user) {
      return NextResponse.json({ error: "Usuario nao encontrado." }, { status: 404 });
    }

    const exportData = {
      exportadoEm: new Date().toISOString(),
      perfil: user,
      progresso,
      feedback,
    };

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": "attachment; filename=\"meus-dados.json\"",
      },
    });
  } catch (err) {
    console.error("[GET /auth/export-data]", err);
    return NextResponse.json({ error: "Erro ao exportar dados." }, { status: 500 });
  }
}
