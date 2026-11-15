export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { SimuladoModel } from '@/lib/models';
import { SIMULADOS_SEED } from '@/data/simulados';
import { verifyAdmin } from '@/lib/adminAuth';
import { createNewContentNotification } from '@/lib/notifications';

export async function GET(req: NextRequest) {
  try {
    const auth = await verifyAdmin(req, 'simulados');
    if (auth !== true) return auth;

    await connectDB();
    const dbSimulados = await SimuladoModel.find().lean();

    const items = SIMULADOS_SEED.map((seed) => {
      const dbMatch = dbSimulados.find(
        (db: any) => db.seedId === seed._id || db.titulo === seed.titulo
      );

      return {
        seedId: seed._id,
        titulo: seed.titulo,
        descricao: seed.descricao,
        tempoLimiteMinutos: seed.tempoLimiteMinutos,
        totalQuestoes: seed.questoes?.length || 0,
        premium: seed.premium,
        dificuldade: seed.dificuldade || 'Médio',
        tags: seed.tags || [],
        isSynced: !!dbMatch,
        dbId: dbMatch ? String(dbMatch._id) : null,
        syncedAt: dbMatch ? (dbMatch as any).createdAt : null,
      };
    });

    const totalSeed = items.length;
    const totalSynced = items.filter((i) => i.isSynced).length;
    const totalPending = totalSeed - totalSynced;

    return NextResponse.json({
      items,
      totalSeed,
      totalSynced,
      totalPending,
    });
  } catch (error: any) {
    console.error('[API /api/admin/simulados GET Error]:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar simulados.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyAdmin(req, 'simulados');
    if (auth !== true) return auth;

    await connectDB();
    const body = await req.json();
    const { seedId, syncAll, notify = true, forceNotify = false } = body;

    let seedsToSync = [];
    if (syncAll) {
      seedsToSync = [...SIMULADOS_SEED];
    } else if (seedId) {
      const found = SIMULADOS_SEED.find((s) => s._id === seedId);
      if (!found) {
        return NextResponse.json({ error: 'Simulado não encontrado no seed.' }, { status: 404 });
      }
      seedsToSync = [found];
    } else if (body.titulo) {
      // Criação manual direta se enviada
      const simulado = await SimuladoModel.create({
        titulo: body.titulo,
        descricao: body.descricao || '',
        tempoLimiteMinutos: body.tempoLimiteMinutos || 50,
        tipoAcesso: body.tipoAcesso || 'premium',
        dificuldade: body.dificuldade || 'Médio',
        tags: body.tags || [],
        questoes: body.questoes || [],
      });

      if (notify) {
        createNewContentNotification({
          titulo: `Novo simulado disponível: ${simulado.titulo}`,
          mensagem: `O simulado "${simulado.titulo}" (${simulado.dificuldade || 'Geral'}) já está disponível para treino. Teste seus conhecimentos!`,
          link: '/exercicios?tab=simulados',
          criadoPor: 'Admin',
        }).catch((err) => {
          console.error('[admin/simulados POST] Erro ao criar notificação:', err);
        });
      }

      return NextResponse.json({ success: true, simulado }, { status: 201 });
    } else {
      return NextResponse.json({ error: 'Parâmetro seedId ou syncAll obrigatório.' }, { status: 400 });
    }

    const syncedResults = [];
    const newlyCreatedSeeds = [];
    const updatedSeeds = [];

    for (const seed of seedsToSync) {
      // Verifica se já existia no banco antes de gravar
      const existing = await SimuladoModel.findOne({
        $or: [{ seedId: seed._id }, { titulo: seed.titulo }],
      });

      const isNew = !existing;

      let doc;
      if (existing) {
        doc = await SimuladoModel.findByIdAndUpdate(
          existing._id,
          {
            $set: {
              seedId: seed._id,
              titulo: seed.titulo,
              descricao: seed.descricao || '',
              tempoLimiteMinutos: seed.tempoLimiteMinutos || 50,
              tipoAcesso: seed.premium ? 'premium' : 'free',
              dificuldade: seed.dificuldade || 'Médio',
              tags: seed.tags || [],
              questoes: seed.questoes || [],
            },
          },
          { new: true }
        );
      } else {
        doc = await SimuladoModel.create({
          seedId: seed._id,
          titulo: seed.titulo,
          descricao: seed.descricao || '',
          tempoLimiteMinutos: seed.tempoLimiteMinutos || 50,
          tipoAcesso: seed.premium ? 'premium' : 'free',
          dificuldade: seed.dificuldade || 'Médio',
          tags: seed.tags || [],
          questoes: seed.questoes || [],
        });
      }

      if (isNew || forceNotify) {
        newlyCreatedSeeds.push(seed);
      } else {
        updatedSeeds.push(seed);
      }

      syncedResults.push({ seedId: seed._id, titulo: seed.titulo, dbId: doc?._id, isNew });
    }

    // ── Lógica de Notificação ──────────────────────────────────────────
    // Se notify = true:
    // 1. Apenas simulados NOVOS (ou forceNotify) geram notificação (simulados já sincronizados sofrem atualização silenciosa).
    // 2. Se for apenas 1 novo simulado: dispara notificação individual com título específico.
    // 3. Se forem 2 ou mais novos simulados: dispara UMA notificação consolidada única em vez de rajada.
    if (notify && newlyCreatedSeeds.length > 0) {
      if (newlyCreatedSeeds.length === 1) {
        const single = newlyCreatedSeeds[0];
        createNewContentNotification({
          titulo: `Novo simulado disponível: ${single.titulo}`,
          mensagem: `O simulado "${single.titulo}" (${single.dificuldade || 'Geral'}) já está disponível para treino. Teste seus conhecimentos!`,
          link: '/exercicios?tab=simulados',
          criadoPor: 'Admin',
        }).catch((err) => {
          console.error('[admin/simulados sync] Erro ao criar notificação:', err);
        });
      } else {
        createNewContentNotification({
          titulo: `${newlyCreatedSeeds.length} novos simulados disponíveis`,
          mensagem: `${newlyCreatedSeeds.length} novos simulados foram adicionados à plataforma. Acesse a área de simulados para começar a treinar!`,
          link: '/exercicios?tab=simulados',
          criadoPor: 'Admin',
        }).catch((err) => {
          console.error('[admin/simulados sync] Erro ao criar notificação consolidada:', err);
        });
      }
    }

    return NextResponse.json({
      success: true,
      syncedCount: syncedResults.length,
      newCount: newlyCreatedSeeds.length,
      updatedCount: updatedSeeds.length,
      notified: notify && newlyCreatedSeeds.length > 0,
      consolidatedNotification: newlyCreatedSeeds.length > 1,
      syncedResults,
    });
  } catch (error: any) {
    console.error('[API /api/admin/simulados POST Error]:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao sincronizar simulados.' },
      { status: 500 }
    );
  }
}


