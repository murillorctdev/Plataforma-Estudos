export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { connectDB } from "@/lib/database";
import { UserModel } from "@/lib/models";

export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Nao autorizado." }, { status: 401 });
  }

  const payload = verifyToken(auth.slice(7));
  if (!payload) {
    return NextResponse.json({ error: "Token invalido." }, { status: 401 });
  }

  try {
    const body = await req.json();

    const updates: Record<string, unknown> = {};
    if (typeof body.emailNotifications === "boolean") {
      updates.emailNotifications = body.emailNotifications;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Nenhuma preferencia valida enviada." }, { status: 400 });
    }

    await connectDB();

    const user = await UserModel.findByIdAndUpdate(
      payload.id,
      updates,
      { new: true }
    ).select("emailNotifications");

    if (!user) {
      return NextResponse.json({ error: "Usuario nao encontrado." }, { status: 404 });
    }

    return NextResponse.json({ emailNotifications: user.emailNotifications });
  } catch (err) {
    console.error("[POST /auth/update-preferences]", err);
    return NextResponse.json({ error: "Erro ao salvar preferencia." }, { status: 500 });
  }
}
