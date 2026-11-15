import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { ConteudoModel, AulaModel, ExercicioModel } from '@/lib/models';
import { apiRateLimit, escapeRegex, getClientIp } from '@/lib/rateLimit';
import { getModuleSlugByConteudoId, getModuleSlugByExerciseId } from '@/data/modules';
import { disciplines } from '@/config/site';

export async function GET(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!apiRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q');

    if (!query || query.trim().length < 2 || query.length > 80) {
      return NextResponse.json({ results: [] });
    }

    await connectDB();

    const sanitized = escapeRegex(query.trim());
    const regex = new RegExp(sanitized, 'i');


    // Buscar em Conteudos (Cursos/Módulos)
    const conteudos = await ConteudoModel.find({ nome: regex }).limit(3);
    
    // Buscar em Aulas
    const aulas = await AulaModel.find({ titulo: regex }).limit(3);
    
    // Buscar em Exercícios
    const exercicios = await ExercicioModel.find({ titulo: regex }).limit(3);

    const parents = await ConteudoModel.find({ _id: { $in: aulas.map(a => a.conteudo_id) } }).lean();
    const results = [
      ...disciplines.filter(d => d.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim())).map(d => ({ _id: d.slug, tipo: 'disciplina', titulo: d.name, href: `/disciplinas/${d.slug}` })),
      ...conteudos.map(c => ({ _id: c._id, tipo: 'curso', titulo: c.nome,
        href: `/cursos/${getModuleSlugByConteudoId(c.nome) || 'fundamentos'}/${c._id}` })),
      ...aulas.map(a => {
        const parent = parents.find(c => String(c._id) === String(a.conteudo_id));
        return { _id: a._id, tipo: 'aula', titulo: a.titulo,
          href: `/cursos/${getModuleSlugByConteudoId(parent?.nome || '') || 'fundamentos'}/${a.conteudo_id}?aulaId=${a._id}` };
      }),
      ...exercicios.map(e => ({ _id: e._id, tipo: 'exercicio', titulo: e.titulo,
        href: `/exercicios/${getModuleSlugByExerciseId(String(e._id)) || getModuleSlugByExerciseId(e.titulo) || 'fundamentos'}/${e._id}` }))
    ];

    return NextResponse.json({ results });
  } catch (error) {
    console.error('Erro em search:', error);
    return NextResponse.json({ error: 'Erro interno no servidor' }, { status: 500 });
  }
}
