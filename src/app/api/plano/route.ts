export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { temAcessoPremium } from "@/lib/acessoPremium";
import { connectDB } from "@/lib/database";
import { PlanoEstudoModel, UserModel } from "@/lib/models";
import { verifyToken } from "@/lib/auth";
import { getVestibular } from "@/data/vestibulares";
import {
  calcularFeitos,
  carregarCatalogo,
  diaDaSemana,
  diasEntre,
  ehDiaDaSemana,
  hojeBrasilia,
  montarPlano,
  type SemanaPlano,
} from "@/lib/planoEstudo";

function usuarioDaRequisicao(req: NextRequest): string | null {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  const payload = verifyToken(auth.slice(7));
  return payload?.id ? String(payload.id) : null;
}

/** Plano do aluno com cada item marcado como feito/pendente pelo progresso real. */
export async function GET(req: NextRequest) {
  try {
    const userId = usuarioDaRequisicao(req);
    if (!userId) return NextResponse.json({ error: "Faça login para ver seu plano." }, { status: 401 });

    await connectDB();
    const plano: any = await PlanoEstudoModel.findOne({ user_id: userId }).lean();
    if (!plano) return NextResponse.json({ plano: null });

    const semanas = plano.semanas as SemanaPlano[];
    const feitos = await calcularFeitos({ semanas, createdAt: plano.createdAt }, userId);
    const hoje = hojeBrasilia();
    const idxAtual = semanas.findIndex((s) => hoje >= s.inicio && hoje <= s.fim);

    return NextResponse.json({
      plano: {
        vestibulares: plano.vestibulares,
        nomes: plano.vestibulares.map((id: string) => getVestibular(id)?.nome || id),
        perfis: plano.perfis,
        dataProva: new Date(plano.dataProva).toISOString().slice(0, 10),
        horasSemana: plano.horasSemana,
        diasSemana: plano.diasSemana,
        aulasNoPlano: plano.aulasNoPlano,
        aulasTotal: plano.aulasTotal,
        foraDoPlano: plano.foraDoPlano,
        criadoEm: plano.createdAt,
        semanas: semanas.map((s) => ({
          ...s,
          itens: s.itens.map((i) => ({
            ...i,
            // Planos gerados antes numeravam a revisão ("Revisão dos dias 1 a 6"); o aluno não vê esses números
            titulo: /^Revisão dos dias \d+ a \d+$/.test(i.titulo) ? "Revisão dos últimos temas" : i.titulo,
            feito: feitos.has(i.key),
          })),
        })),
      },
      hoje,
      // -1 = plano ainda não começou; semanas.length = prova já passou
      semanaAtual: idxAtual >= 0 ? idxAtual : hoje < semanas[0]?.inicio ? -1 : semanas.length,
    });
  } catch (err) {
    console.error("[GET /api/plano]", err);
    return NextResponse.json({ error: "Erro ao carregar o plano." }, { status: 500 });
  }
}

/** Gera (ou refaz) o plano do aluno. */
export async function POST(req: NextRequest) {
  try {
    const userId = usuarioDaRequisicao(req);
    if (!userId) return NextResponse.json({ error: "Faça login para montar seu plano." }, { status: 401 });

    // Gerar o plano é exclusivo do Premium (ver e usar um plano já gerado continua liberado)
    await connectDB();
    const conta: any = await UserModel.findById(userId).select("plano plan planActive planExpiresAt assinaturaStatus").lean();
    if (!temAcessoPremium(conta)) {
      return NextResponse.json({ error: "Gerar o plano de estudos é exclusivo do Premium.", code: "premium_required" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const vestibulares: string[] = Array.isArray(body.vestibulares) ? body.vestibulares.filter((id: string) => getVestibular(id)) : [];
    const dataProva = typeof body.dataProva === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.dataProva) ? body.dataProva : null;
    const horasSemana = Number(body.horasSemana);
    const diasSemana: number[] = Array.isArray(body.diasSemana)
      ? [...new Set<number>(body.diasSemana.map(Number).filter(ehDiaDaSemana))]
      : [];
    const hoje = hojeBrasilia();

    if (!vestibulares.length) return NextResponse.json({ error: "Escolha pelo menos um vestibular." }, { status: 400 });
    if (!dataProva) return NextResponse.json({ error: "Informe a data da prova." }, { status: 400 });
    if (diasEntre(hoje, dataProva) < 7) return NextResponse.json({ error: "A prova precisa estar a pelo menos 7 dias de hoje para montar um plano." }, { status: 400 });
    if (diasEntre(hoje, dataProva) > 730) return NextResponse.json({ error: "Escolha uma data de prova nos próximos 2 anos." }, { status: 400 });
    if (!(horasSemana >= 1 && horasSemana <= 40)) return NextResponse.json({ error: "Escolha entre 1 e 40 horas por semana." }, { status: 400 });
    if (!diasSemana.length) return NextResponse.json({ error: "Escolha pelo menos um dia de estudo." }, { status: 400 });

    const catalogo = await carregarCatalogo();
    const gerado = montarPlano({ vestibulares, dataProva, horasSemana, diasSemana, hoje }, catalogo);

    await PlanoEstudoModel.findOneAndUpdate(
      { user_id: userId },
      {
        $set: {
          vestibulares,
          perfis: gerado.perfis,
          dataProva: new Date(`${dataProva}T12:00:00Z`),
          horasSemana,
          diasSemana,
          inicio: new Date(`${gerado.inicio}T12:00:00Z`),
          semanas: gerado.semanas,
          foraDoPlano: gerado.foraDoPlano,
          aulasNoPlano: gerado.aulasNoPlano,
          aulasTotal: gerado.aulasTotal,
          // Refazer o plano reinicia a contagem das revisões a partir de agora.
          // (createdAt é imutável no Mongoose: sem overwriteImmutable a data era descartada.)
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true, timestamps: false, overwriteImmutable: true }
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[POST /api/plano]", err);
    return NextResponse.json({ error: "Erro ao gerar o plano." }, { status: 500 });
  }
}

/**
 * Move itens do plano para outro dia ("pular dia" e o desfazer).
 * Corpo: { movimentos: [{ keys: string[], para: "AAAA-MM-DD" }] }
 */
export async function PATCH(req: NextRequest) {
  try {
    const userId = usuarioDaRequisicao(req);
    if (!userId) return NextResponse.json({ error: "Faça login." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const movimentos: { keys: string[]; para: string }[] = Array.isArray(body.movimentos)
      ? body.movimentos
          .filter((m: any) => m && typeof m.para === "string" && /^\d{4}-\d{2}-\d{2}$/.test(m.para) && Array.isArray(m.keys))
          .map((m: any) => ({ para: m.para, keys: m.keys.filter((k: any) => typeof k === "string").slice(0, 200) }))
      : [];
    if (!movimentos.length) return NextResponse.json({ error: "Nada para mover." }, { status: 400 });

    await connectDB();
    const plano: any = await PlanoEstudoModel.findOne({ user_id: userId }).lean();
    if (!plano) return NextResponse.json({ error: "Você ainda não tem um plano." }, { status: 404 });

    const dataProva = new Date(plano.dataProva).toISOString().slice(0, 10);
    const semanas = plano.semanas as SemanaPlano[];

    for (const { keys, para } of movimentos) {
      if (plano.diasSemana?.length && !plano.diasSemana.includes(diaDaSemana(para))) return NextResponse.json({ error: "Esse dia não é um dos seus dias de estudo." }, { status: 400 });
      if (para >= dataProva) return NextResponse.json({ error: "Não dá para passar do dia da prova." }, { status: 400 });
      const destino = semanas.find((s) => para >= s.inicio && para <= s.fim);
      if (!destino) return NextResponse.json({ error: "Esse dia está fora do plano." }, { status: 400 });

      const chaves = new Set(keys);
      const movidos = semanas.flatMap((s) => s.itens.filter((i) => chaves.has(i.key)));
      semanas.forEach((s) => { s.itens = s.itens.filter((i) => !chaves.has(i.key)); });
      movidos.forEach((i) => { i.dia = para; });
      // Entram no começo do dia de destino (eram de antes)
      const pos = destino.itens.findIndex((i) => i.dia >= para);
      destino.itens.splice(pos < 0 ? destino.itens.length : pos, 0, ...movidos);
    }

    await PlanoEstudoModel.updateOne({ user_id: userId }, { $set: { semanas } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PATCH /api/plano]", err);
    return NextResponse.json({ error: "Erro ao mover os itens." }, { status: 500 });
  }
}

/** Apaga o plano (o aluno volta a estudar livre). */
export async function DELETE(req: NextRequest) {
  try {
    const userId = usuarioDaRequisicao(req);
    if (!userId) return NextResponse.json({ error: "Faça login." }, { status: 401 });
    await connectDB();
    await PlanoEstudoModel.deleteOne({ user_id: userId });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/plano]", err);
    return NextResponse.json({ error: "Erro ao apagar o plano." }, { status: 500 });
  }
}
