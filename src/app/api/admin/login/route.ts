export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { AdminStaffModel } from "@/lib/models";
import { authRateLimit, getClientIp } from "@/lib/rateLimit";
import { confereSenha, decifrar, HASH_FALSO, verificarTotp } from "@/lib/adminCrypto";
import { emitirSessao, registrarAtividade } from "@/lib/adminAuth";

const MAX_TENTATIVAS = 5;
const BLOQUEIO_MIN = 15;
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ERRO = { error: "E-mail, senha ou código incorretos." };

/** Passo 1: e-mail + senha. Passo 2 (quando a conta tem 2ª etapa): o mesmo pedido com `codigo`. */
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!authRateLimit(`admin_${ip}`)) {
      return NextResponse.json({ error: "Muitas tentativas de login. Aguarde alguns minutos." }, { status: 429 });
    }

    const { email, senha, codigo } = await req.json().catch(() => ({}));
    if (typeof email !== "string" || typeof senha !== "string" || !email || !senha) {
      return NextResponse.json({ error: "Informe e-mail e senha." }, { status: 400 });
    }

    await connectDB();
    const staff: any = await AdminStaffModel.findOne({ email: email.trim().toLowerCase() });

    // Sempre gasta o mesmo tempo, exista a conta ou não
    const senhaOk = await confereSenha(senha, staff?.senhaHash || HASH_FALSO);

    if (!staff || !staff.ativo || !staff.senhaHash) {
      await pausa(600);
      return NextResponse.json(ERRO, { status: 401 });
    }

    if (staff.bloqueadoAte && staff.bloqueadoAte > new Date()) {
      const min = Math.ceil((staff.bloqueadoAte.getTime() - Date.now()) / 60000);
      return NextResponse.json({ error: `Conta bloqueada por tentativas erradas. Tente de novo em ${min} min.` }, { status: 423 });
    }

    const falhou = async () => {
      staff.tentativas = (staff.tentativas || 0) + 1;
      if (staff.tentativas >= MAX_TENTATIVAS) {
        staff.bloqueadoAte = new Date(Date.now() + BLOQUEIO_MIN * 60000);
        staff.tentativas = 0;
        await registrarAtividade(req, "conta bloqueada por tentativas erradas", staff.email, { id: String(staff._id), nome: staff.nome, cargo: staff.cargo, email: staff.email, totpAtivo: staff.totpAtivo });
      }
      await staff.save();
      await pausa(600);
      return NextResponse.json(ERRO, { status: 401 });
    };

    if (!senhaOk) return falhou();

    if (staff.totpAtivo) {
      if (!codigo) return NextResponse.json({ etapa: "codigo" });
      const passo = verificarTotp(decifrar(staff.totpSecret), String(codigo), staff.totpUltimoPasso || 0);
      if (passo === null) return falhou();
      staff.totpUltimoPasso = passo;
    }

    staff.tentativas = 0;
    staff.bloqueadoAte = null;
    staff.ultimoLogin = new Date();
    await staff.save();

    await registrarAtividade(req, "entrou no painel", "", { id: String(staff._id), nome: staff.nome, cargo: staff.cargo, email: staff.email, totpAtivo: staff.totpAtivo });
    return emitirSessao(NextResponse.json({ ok: true, precisaConfigurar2fa: !staff.totpAtivo }), staff);
  } catch (error) {
    console.error("[admin/login] Erro:", error);
    return NextResponse.json({ error: "Erro interno." }, { status: 500 });
  }
}
