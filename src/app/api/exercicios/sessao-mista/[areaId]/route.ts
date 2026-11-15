export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { ConteudoModel, ExercicioModel } from "@/lib/models";
import { getAreaById, getModulesForArea } from "@/data/areas";
import { apiRateLimit } from "@/lib/rateLimit";
import { exercicioEhPremium, requisicaoTemPremium } from "@/lib/acessoExercicio";

/** id especial: sorteia de TODAS as áreas — usado pelo "Simulado personalizado". */
const AREA_GERAL_ID = "geral";

const N_PADRAO = 10;
const N_MAXIMO = 20;

function embaralhar<T>(arr: T[]): T[] {
  const copia = [...arr];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Sorteia N questões dentre TODOS os tópicos (módulos) de uma área — a
 * "sessão de prática mista" do fim da tela "Questões da área". Cada questão
 * carrega `exercicioId` + `questaoIndex`: a resposta ainda é conferida (e
 * persistida) via o mesmo `/api/exercicios/[id]/responder` de sempre, então
 * conta pro mesmo % de acerto do tópico — não é um dado paralelo.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ areaId: string }> }
) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown-ip";
    if (!apiRateLimit(ip)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { areaId } = await params;
    const decodedId = decodeURIComponent(areaId);
    const isGeral = decodedId === AREA_GERAL_ID;
    const area = isGeral ? null : getAreaById(decodedId);
    if (!isGeral && !area) {
      return NextResponse.json({ error: "Área não encontrada." }, { status: 404 });
    }

    const n = Math.min(
      N_MAXIMO,
      Math.max(1, Number(req.nextUrl.searchParams.get("n")) || N_PADRAO)
    );

    await connectDB();

    let exercicios;
    if (isGeral) {
      // Simulado personalizado: sorteia de TODAS as áreas/módulos.
      exercicios = await ExercicioModel.find({}).select("_id questoes tipoAcesso premium").lean();
    } else {
      const modulosDaArea = getModulesForArea(area!);
      const categorias = modulosDaArea.map((m) => m.nome);

      const conteudos = await ConteudoModel.find({ categoria: { $in: categorias } })
        .select("_id")
        .lean();
      const conteudoIds = conteudos.map((c: any) => c._id);

      exercicios = await ExercicioModel.find({ conteudo_id: { $in: conteudoIds } })
        .select("_id questoes tipoAcesso premium")
        .lean();
    }

    // Quem não é premium só recebe questões de exercícios gratuitos
    const premium = await requisicaoTemPremium(req);
    const bloqueados = premium ? 0 : (exercicios as any[]).filter((ex) => exercicioEhPremium(ex)).length;
    if (!premium) exercicios = (exercicios as any[]).filter((ex) => !exercicioEhPremium(ex));

    const pool: Array<{
      exercicioId: string;
      questaoIndex: number;
      enunciado: string;
      alternativas: Record<string, string>;
      imagem?: string;
      dificuldade?: string;
    }> = [];

    for (const ex of exercicios as any[]) {
      (ex.questoes || []).forEach((q: any, idx: number) => {
        pool.push({
          exercicioId: String(ex._id),
          questaoIndex: idx,
          enunciado: q.enunciado,
          alternativas: q.alternativas,
          imagem: q.imagem || undefined,
          dificuldade: q.dificuldade || undefined,
        });
      });
    }

    const sorteadas = embaralhar(pool).slice(0, n);

    return NextResponse.json({
      area: isGeral
        ? { id: AREA_GERAL_ID, titulo: "Simulado Personalizado" }
        : { id: area!.id, titulo: area!.titulo },
      questoes: sorteadas,
      // Para a tela explicar por que veio vazio (tudo premium) em vez de "não há questões"
      exerciciosPremiumBloqueados: bloqueados,
    });
  } catch (err) {
    console.error("[GET /api/exercicios/sessao-mista/:areaId]", err);
    return NextResponse.json({ error: "Erro ao sortear questões." }, { status: 500 });
  }
}
