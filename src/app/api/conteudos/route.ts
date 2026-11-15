export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { ConteudoModel, AulaModel, ProgressoModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';
import { apiRateLimit } from '@/lib/rateLimit';

export async function GET(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown-ip';
    if (!apiRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    await connectDB();

    const conteudos = await ConteudoModel.find().sort({ categoria: 1, nome: 1 }).lean();

    // Check auth token (optional — enrich with progress if logged in)
    const auth = req.headers.get('authorization');
    let userId: string | null = null;
    if (auth?.startsWith('Bearer ')) {
      const payload = verifyToken(auth.slice(7));
      if (payload) userId = payload.id;
    }

    // Busca TODOS os progressos do usuário de uma vez.
    let aulasConcluidas = new Set<string>();
    if (userId) {
      const progressos = await ProgressoModel.find({
        user_id: userId,
        concluido: true,
      }).select('aula_id').lean();

      aulasConcluidas = new Set(progressos.map((p: any) => p.aula_id.toString()));
    }

    const result = await Promise.all(
      conteudos.map(async (c: any) => {
        // Busca as aulas reais desse conteúdo (precisa do tipo para contar gratuitas)
        const aulas = await AulaModel.find({ conteudo_id: c._id }).select('_id tipo').lean();

        // Conta aulas gratuitas dinamicamente a partir do campo real no banco
        const aulasGratisDinamica = (aulas as any[]).filter((a) => a.tipo === 'free').length;

        let aulasConcluidasCount = 0;
        if (userId) {
          if (aulas.length > 0) {
            // Aulas reais existem — cruza com o set de concluídas (ambos como string)
            const aulaIds = (aulas as any[]).map((a) => a._id.toString());
            aulasConcluidasCount = aulaIds.filter((id) => aulasConcluidas.has(id)).length;
          } else {
            // Fallback: sem aulas reais — usa IDs mock gerados por mockAulas() em ConteudoPage
            const prefix = mockAulaPrefix(c.nome);
            aulasConcluidasCount = [...aulasConcluidas].filter((id) =>
              id.startsWith(prefix)
            ).length;
          }
        }
        const percentual = c.totalAulas > 0
          ? Math.round((aulasConcluidasCount / c.totalAulas) * 100)
          : 0;

        const tipoAcesso = c.tipoAcesso
          || (c.nome === 'Fundamentos' || c.categoria === 'Fundamentos' ? 'free' : 'premium');

        return { ...c, tipoAcesso, aulasGratuitas: aulasGratisDinamica, aulasConcluidasCount, percentual };
      })
    );

    return NextResponse.json(result);
  } catch (err) {
    console.error('[GET /conteudos]', err);
    return NextResponse.json({ error: 'Erro ao buscar conteúdos.' }, { status: 500 });
  }
}

// Replica a lógica de geração de _id de mockAulas() em ConteudoPage.tsx (linha 268):
// `aula-${nome.replace(/\s/g, "-").toLowerCase()}-${i}`
function mockAulaPrefix(nome: string): string {
  return `aula-${nome.replace(/\s/g, '-').toLowerCase()}-`;
}
