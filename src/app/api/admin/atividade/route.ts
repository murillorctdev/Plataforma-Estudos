export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { AdminAtividadeModel } from "@/lib/models";
import { verifyAdmin } from "@/lib/adminAuth";

/** Registro de atividade da equipe, do mais novo para o mais antigo. ?pagina=1&limite=30 */
export async function GET(req: NextRequest) {
  const auth = await verifyAdmin(req, "equipe");
  if (auth !== true) return auth;
  await connectDB();
  const sp = new URL(req.url).searchParams;
  const pagina = Math.max(1, Number(sp.get("pagina") || 1));
  const limite = Math.min(100, Math.max(1, Number(sp.get("limite") || 30)));
  const [itens, total] = await Promise.all([
    AdminAtividadeModel.find().sort({ createdAt: -1 }).skip((pagina - 1) * limite).limit(limite).lean(),
    AdminAtividadeModel.countDocuments(),
  ]);
  return NextResponse.json({
    itens: itens.map((a: any) => ({ id: String(a._id), nome: a.nome || "Sistema", cargo: a.cargo, acao: a.acao, detalhe: a.detalhe, ip: a.ip, quando: a.createdAt })),
    total,
    paginas: Math.max(1, Math.ceil(total / limite)),
    pagina,
  });
}
