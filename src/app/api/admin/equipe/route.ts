export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { AdminStaffModel } from "@/lib/models";
import { CARGOS, ROTULO_CARGO } from "@/lib/adminPermissoes";
import { novoToken, sha256 } from "@/lib/adminCrypto";
import { registrarAtividade, staffDe, verifyAdmin } from "@/lib/adminAuth";

const CONVITE_HORAS = 48;
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const publico = (s: any) => ({
  id: String(s._id),
  nome: s.nome,
  email: s.email,
  cargo: s.cargo,
  ativo: s.ativo,
  totpAtivo: !!s.totpAtivo,
  pendente: !s.senhaHash,
  conviteValido: !!(s.conviteHash && s.conviteExpira && s.conviteExpira > new Date()),
  ultimoLogin: s.ultimoLogin || null,
});

function novoConvite(doc: any) {
  const token = novoToken();
  doc.conviteHash = sha256(token);
  doc.conviteExpira = new Date(Date.now() + CONVITE_HORAS * 3600 * 1000);
  return token;
}

const linkDoConvite = (req: NextRequest, token: string) => `${new URL(req.url).origin}/admin/convite/${token}`;

export async function GET(req: NextRequest) {
  const auth = await verifyAdmin(req, "equipe");
  if (auth !== true) return auth;
  await connectDB();
  const lista = await AdminStaffModel.find().sort({ createdAt: 1 }).lean();
  return NextResponse.json({ equipe: lista.map(publico) });
}

/** Convida uma pessoa: cria a conta sem senha e devolve o link (válido por 48 h) para o Dono enviar. */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req, "equipe", { semLog: true });
  if (auth !== true) return auth;
  const { nome, email, cargo } = await req.json().catch(() => ({}));
  const emailLimpo = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (typeof nome !== "string" || nome.trim().length < 2) return NextResponse.json({ error: "Informe o nome." }, { status: 400 });
  if (!EMAIL_OK.test(emailLimpo)) return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
  if (!CARGOS.includes(cargo)) return NextResponse.json({ error: "Cargo inválido." }, { status: 400 });

  await connectDB();
  if (await AdminStaffModel.exists({ email: emailLimpo })) return NextResponse.json({ error: "Já existe uma conta com esse e-mail." }, { status: 409 });

  const dados: any = { nome: nome.trim(), email: emailLimpo, cargo };
  const token = novoConvite(dados);
  const doc = await AdminStaffModel.create(dados);
  await registrarAtividade(req, "convidou uma pessoa para a equipe", `${doc.nome} (${ROTULO_CARGO[doc.cargo as keyof typeof ROTULO_CARGO]})`);
  return NextResponse.json({ ok: true, pessoa: publico(doc), link: linkDoConvite(req, token) });
}

/**
 * PATCH { id, acao, cargo? } — acao: "cargo" | "desativar" | "ativar" | "novoConvite" | "resetar2fa"
 * "novoConvite" serve também para redefinir a senha de quem esqueceu.
 */
export async function PATCH(req: NextRequest) {
  const auth = await verifyAdmin(req, "equipe", { sensivel: true, semLog: true });
  if (auth !== true) return auth;
  const { id, acao, cargo } = await req.json().catch(() => ({}));
  await connectDB();
  const doc: any = typeof id === "string" ? await AdminStaffModel.findById(id).catch(() => null) : null;
  if (!doc) return NextResponse.json({ error: "Pessoa não encontrada." }, { status: 404 });

  const eu = staffDe(req)!;
  const ehEu = String(doc._id) === eu.id;
  const donosAtivos = await AdminStaffModel.countDocuments({ cargo: "dono", ativo: true });
  const ultimoDono = doc.cargo === "dono" && doc.ativo && donosAtivos <= 1;

  let log = "";
  let link: string | undefined;

  if (acao === "cargo") {
    if (!CARGOS.includes(cargo)) return NextResponse.json({ error: "Cargo inválido." }, { status: 400 });
    if (ehEu) return NextResponse.json({ error: "Você não pode mudar o seu próprio cargo." }, { status: 400 });
    if (ultimoDono && cargo !== "dono") return NextResponse.json({ error: "Precisa existir pelo menos um Dono ativo." }, { status: 400 });
    log = `mudou o cargo de ${doc.nome}: ${ROTULO_CARGO[doc.cargo as keyof typeof ROTULO_CARGO]} → ${ROTULO_CARGO[cargo as keyof typeof ROTULO_CARGO]}`;
    doc.cargo = cargo;
    doc.sv = (doc.sv || 0) + 1;
  } else if (acao === "desativar") {
    if (ehEu) return NextResponse.json({ error: "Você não pode desativar a sua própria conta." }, { status: 400 });
    if (ultimoDono) return NextResponse.json({ error: "Precisa existir pelo menos um Dono ativo." }, { status: 400 });
    doc.ativo = false;
    doc.sv = (doc.sv || 0) + 1;
    log = `desativou o acesso de ${doc.nome}`;
  } else if (acao === "ativar") {
    doc.ativo = true;
    log = `reativou o acesso de ${doc.nome}`;
  } else if (acao === "novoConvite") {
    const token = novoConvite(doc);
    doc.sv = (doc.sv || 0) + 1; // derruba sessões abertas até a senha nova
    link = linkDoConvite(req, token);
    log = `gerou novo convite/redefinição de senha para ${doc.nome}`;
  } else if (acao === "resetar2fa") {
    if (ehEu) return NextResponse.json({ error: "Para a sua conta, use a página Segurança." }, { status: 400 });
    doc.totpSecret = null; doc.totpPendente = null; doc.totpAtivo = false; doc.totpUltimoPasso = 0;
    doc.sv = (doc.sv || 0) + 1;
    log = `resetou a verificação em 2 etapas de ${doc.nome}`;
  } else {
    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  }

  await doc.save();
  await registrarAtividade(req, log);
  return NextResponse.json({ ok: true, pessoa: publico(doc), ...(link ? { link } : {}) });
}
