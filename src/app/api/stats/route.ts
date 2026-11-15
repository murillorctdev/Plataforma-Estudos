import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { questionCount } from '@/lib/db/reports';
import { UserModel, ConteudoModel, AulaModel } from '@/lib/models';
import { apiRateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown-ip';
    if (!apiRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    await connectDB();
    
    const [activeStudents, contents, videoLessons, questoes] = await Promise.all([
      UserModel.countDocuments(),
      ConteudoModel.countDocuments(),
      AulaModel.countDocuments(),
      questionCount(),
    ]);

    return NextResponse.json({
      activeStudents,
      contents,
      videoLessons,
      totalQuestoes: questoes,
      averageRating: null, // Ainda não implementado no banco
    });
  } catch (err) {
    console.error('[GET /api/stats]', err);
    return NextResponse.json({ error: 'Erro ao carregar estatísticas.' }, { status: 500 });
  }
}
