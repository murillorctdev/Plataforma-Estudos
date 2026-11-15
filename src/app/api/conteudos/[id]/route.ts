export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { isValidId } from '@/lib/db/ids';
import { connectDB } from '@/lib/database';
import { ConteudoModel } from '@/lib/models';
import { CONTEUDOS_SEED } from '@/data/conteudos';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await connectDB();

    let conteudo: any = null;

    if (isValidId(id)) {
      conteudo = await ConteudoModel.findById(id).lean();
    }

    if (!conteudo) {
      // Tenta buscar por nome decodificado caso o id seja o nome
      const decodedNome = decodeURIComponent(id);
      conteudo = await ConteudoModel.findOne({ nome: decodedNome }).lean();
    }

    if (!conteudo) {
      // Fallback para o seed estático
      const decodedNome = decodeURIComponent(id);
      const seed = CONTEUDOS_SEED.find((c) => c.nome === decodedNome || c.nome === id);
      if (seed) {
        conteudo = {
          _id: seed.nome,
          nome: seed.nome,
          categoria: seed.categoria,
          tipoAcesso: seed.categoria === 'Fundamentos' ? 'free' : 'premium',
          descricao: seed.descricao,
          icone: seed.icone,
          totalAulas: seed.totalAulas,
          aulasGratuitas: seed.aulasGratuitas,
          totalmenteGratuito: seed.totalmenteGratuito,
        };
      }
    }

    if (!conteudo) {
      return NextResponse.json({ error: 'Conteúdo não encontrado' }, { status: 404 });
    }

    return NextResponse.json({
      ...conteudo,
      tipoAcesso: conteudo.tipoAcesso
        || (conteudo.nome === 'Fundamentos' || conteudo.categoria === 'Fundamentos' ? 'free' : 'premium'),
    });
  } catch (err) {
    console.error('[GET /api/conteudos/:id]', err);
    return NextResponse.json({ error: 'Erro ao buscar conteúdo' }, { status: 500 });
  }
}
