export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { staffDe, verifyAdmin } from "@/lib/adminAuth";
import { permissoesDoCargo } from "@/lib/adminPermissoes";

/** Quem está logado e o que o cargo pode fazer (o menu usa isso para esconder telas). */
export async function GET(req: NextRequest) {
  const auth = await verifyAdmin(req, "conta", { permitirSemMfa: true });
  if (auth !== true) return auth;
  const s = staffDe(req)!;
  return NextResponse.json({ staff: s, permissoes: permissoesDoCargo(s.cargo), precisaConfigurar2fa: !s.totpAtivo });
}
