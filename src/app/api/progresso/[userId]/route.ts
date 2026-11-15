export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { ProgressoModel, ConteudoModel, AulaModel } from '@/lib/models';
import { verifyToken } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const auth = req.headers.get('authorization');
    if (!auth?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }
    const { userId } = await params;
    const payload = verifyToken(auth.slice(7));
    if (!payload || payload.id !== userId) {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
    }

    await connectDB();

    const progressos = await ProgressoModel.find({
      user_id: userId,
    }).lean();

    const aulasConcluidas = new Set(progressos.filter((p: any) => p.concluido).map((p: any) => p.aula_id.toString()));
    const acessos = new Map(progressos.map((p: any) => [String(p.aula_id), p.ultimo_acesso || p.data_conclusao]));

    const conteudos = await ConteudoModel.find().lean();
    const todasAulas = await AulaModel.find().sort({ ordem: 1 }).lean();
    const result = conteudos.map((c: any) => {
        const aulas = todasAulas.filter((a: any) => String(a.conteudo_id) === String(c._id));
        const total = aulas.length;
        const concluidas = aulas.filter((a: any) => aulasConcluidas.has(a._id.toString())).length;
        
        // Encontra a primeira aula não concluída
        const proxima = aulas.find((a: any) => !aulasConcluidas.has(a._id.toString()));
        const ultima = [...aulas].filter((a: any) => acessos.get(String(a._id))).sort((a: any, b: any) => new Date(acessos.get(String(b._id))!).getTime() - new Date(acessos.get(String(a._id))!).getTime())[0];

        return {
          conteudo_id: c._id,
          nome: c.nome,
          categoria: c.categoria,
          icone: c.icone,
          total,
          concluidas,
          percentual: total > 0 ? Math.round((concluidas / total) * 100) : 0,
          ultimoAcesso: ultima ? acessos.get(String(ultima._id)) : null,
          ultimaAula: ultima ? { id: ultima._id, titulo: ultima.titulo, ordem: ultima.ordem, concluida: aulasConcluidas.has(String(ultima._id)) } : null,
          proximaAula: proxima ? {
            id: proxima._id,
            titulo: proxima.titulo,
            duracao: proxima.duracao,
            ordem: proxima.ordem
          } : null
        };
      });

    return NextResponse.json(result);

  } catch (err) {
    console.error('[GET /progresso/:userId]', err);
    return NextResponse.json({ error: 'Erro ao buscar progresso.' }, { status: 500 });
  }
}
