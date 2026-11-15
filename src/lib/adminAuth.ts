import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { connectDB } from "@/lib/database";
import { AdminStaffModel, AdminAtividadeModel } from "@/lib/models";
import { getClientIp } from "@/lib/rateLimit";
import { nivelDo, ROTULO_AREA, type Area, type Cargo } from "@/lib/adminPermissoes";

const SECRET = process.env.JWT_SECRET;
if (!SECRET) {
  throw new Error("[adminAuth] JWT_SECRET não definido nas variáveis de ambiente. Defina JWT_SECRET no .env.local e no painel de deploy.");
}
const JWT_SECRET = SECRET as string;

export const COOKIE_SESSAO = "admin_session";
export const SESSAO_OCIOSA_SEG = 30 * 60;        // cai após 30 min sem uso
export const SESSAO_MAXIMA_SEG = 12 * 60 * 60;   // e nunca passa de 12 h, mesmo com uso
const REAUTH_SEG = 5 * 60;                       // "confirmar senha" vale 5 min

interface Sessao {
  sub: string;
  sv: number;
  origem: number;        // quando o login começou (s)
  reauth?: number;       // última confirmação de senha (s)
}

export interface Staff {
  id: string;
  nome: string;
  email: string;
  cargo: Cargo;
  totpAtivo: boolean;
}

const agora = () => Math.floor(Date.now() / 1000);

/** Grava (ou renova) o cookie da sessão. O token nunca fica acessível ao JavaScript da página. */
export function emitirSessao(res: NextResponse, staff: { _id: unknown; sv: number }, base?: { origem?: number; reauth?: number }) {
  const payload: Sessao = { sub: String(staff._id), sv: staff.sv, origem: base?.origem ?? agora(), ...(base?.reauth ? { reauth: base.reauth } : {}) };
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: SESSAO_OCIOSA_SEG });
  res.cookies.set(COOKIE_SESSAO, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSAO_OCIOSA_SEG,
  });
  return res;
}

export function encerrarSessao(res: NextResponse) {
  res.cookies.set(COOKIE_SESSAO, "", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  return res;
}

export function lerSessao(req: NextRequest): Sessao | null {
  const raw = req.cookies.get(COOKIE_SESSAO)?.value;
  if (!raw) return null;
  try {
    const p = jwt.verify(raw, JWT_SECRET) as Sessao;
    if (!p.sub || agora() - p.origem > SESSAO_MAXIMA_SEG) return null;
    return p;
  } catch {
    return null;
  }
}

const contexto = new WeakMap<NextRequest, { staff: Staff; sessao: Sessao }>();
export const staffDe = (req: NextRequest) => contexto.get(req)?.staff ?? null;

interface Opcoes {
  /** Texto do registro de atividade (padrão: "alterou <área>"). */
  acao?: string;
  /** Exige que a pessoa tenha confirmado a senha há pouco (ações perigosas). */
  sensivel?: boolean;
  /** Rotas da própria conta (2ª etapa, senha): liberadas mesmo sem 2ª etapa ativa. */
  permitirSemMfa?: boolean;
  /** A rota já registra a própria atividade com mais detalhe: não anotar a genérica. */
  semLog?: boolean;
}

/**
 * Barra a requisição se a pessoa não estiver logada, ou se o cargo dela não puder
 * usar a `area` (só ver em GET; ver e alterar nos demais métodos).
 * Devolve `true` quando liberado — use: `const auth = await verifyAdmin(req, "alunos"); if (auth !== true) return auth;`
 */
export async function verifyAdmin(req: NextRequest, area: Area | "conta", opcoes: Opcoes = {}): Promise<true | NextResponse> {
  const nao = (error: string, status: number, code?: string) => NextResponse.json({ error, ...(code ? { code } : {}) }, { status });

  const lerSo = req.method === "GET" || req.method === "HEAD";
  if (!lerSo) {
    // Defesa extra contra requisição vinda de outro site
    const origem = req.headers.get("origin");
    if (origem) {
      try {
        if (new URL(origem).host !== req.headers.get("host")) return nao("Origem não permitida.", 403);
      } catch {
        return nao("Origem não permitida.", 403);
      }
    }
  }

  const sessao = lerSessao(req);
  if (!sessao) return nao("Sessão expirada. Entre de novo.", 401);

  await connectDB();
  const doc: any = await AdminStaffModel.findById(sessao.sub).select("nome email cargo ativo sv totpAtivo bloqueadoAte").lean();
  if (!doc || !doc.ativo || doc.sv !== sessao.sv) return nao("Sessão expirada. Entre de novo.", 401);
  if (doc.bloqueadoAte && new Date(doc.bloqueadoAte) > new Date()) return nao("Conta bloqueada temporariamente.", 401);

  if (!doc.totpAtivo && !opcoes.permitirSemMfa) return nao("Ative a verificação em 2 etapas para continuar.", 403, "mfa_pendente");

  const staff: Staff = { id: String(doc._id), nome: doc.nome, email: doc.email, cargo: doc.cargo, totpAtivo: !!doc.totpAtivo };

  if (area !== "conta") {
    const nivel = nivelDo(staff.cargo, area);
    if (nivel === "n" || (!lerSo && nivel !== "t")) {
      return nao(`Seu cargo não permite ${lerSo ? "ver" : "alterar"} ${ROTULO_AREA[area].toLowerCase()}.`, 403, "sem_permissao");
    }
  }

  if (opcoes.sensivel && !(sessao.reauth && agora() - sessao.reauth <= REAUTH_SEG)) {
    return nao("Confirme sua senha para continuar.", 403, "reauth");
  }

  contexto.set(req, { staff, sessao });

  if (!lerSo && area !== "conta" && !opcoes.semLog) {
    void registrarAtividade(req, opcoes.acao || `alterou ${ROTULO_AREA[area].toLowerCase()}`);
  }
  return true;
}

/** Anota no registro de atividade (nunca derruba a requisição se falhar). */
export async function registrarAtividade(req: NextRequest, acao: string, detalhe = "", quem?: Staff | null) {
  try {
    const s = quem ?? staffDe(req);
    await connectDB();
    await AdminAtividadeModel.create({
      staffId: s?.id ?? null,
      nome: s?.nome ?? "",
      cargo: s?.cargo ?? "",
      acao,
      detalhe,
      ip: getClientIp(req),
    });
  } catch (e) {
    console.error("[adminAuth] falha ao registrar atividade:", e);
  }
}

/** Para a rota /sessao e afins: a sessão atual já validada. */
export const sessaoDe = (req: NextRequest) => contexto.get(req)?.sessao ?? null;
