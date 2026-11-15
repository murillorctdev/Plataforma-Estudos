/**
 * POST /api/admin/seed-exercicios
 *
 * Popula o banco com exercícios definidos em src/data/exercicios/
 * usando UPSERT — nunca duplica se rodado mais de uma vez.
 *
 * Lógica de upsert:
 *   - Por Exercicio (lista de questões): chave = (conteudo_id + titulo)
 *     → Se existir: atualiza tipoAcesso e faz merge/upsert das questões
 *     → Se não existir: cria novo
 *   - Por Questao: chave = slugId (se fornecido) OU hash do enunciado
 *     → Atualiza a questão existente ou adiciona nova
 *
 * Uso:
 *   curl -X POST http://localhost:3000/api/admin/seed-exercicios \
 *     -H "Authorization: Bearer <ADMIN_TOKEN>"
 *
 *   Ou com filtro de módulo:
 *   curl -X POST http://localhost:3000/api/admin/seed-exercicios \
 *     -H "Authorization: Bearer <ADMIN_TOKEN>" \
 *     -H "Content-Type: application/json" \
 *     -d '{"modulo": "equacoes-2-grau"}'
 *
 * Resposta:
 *   { ok: true, resultados: [{ modulo, exercicio, status, questoesUpserted }] }
 */

export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { ExercicioModel, ConteudoModel } from '@/lib/models';
import { verifyAdmin } from '@/lib/adminAuth';
import { ALL_MODULOS_EXERCICIOS } from '@/data/exercicios/index';
import type { ExercicioSeed, QuestaoSeed } from '@/data/exercicios/index';
import { CONTEUDOS_SEED } from '@/data/conteudos';

/** Gera um slugId a partir do enunciado quando não for fornecido explicitamente */
function gerarSlugId(modulo: string, titulo: string, enunciado: string): string {
  const base = `${modulo}::${titulo}::${enunciado}`;
  // Hash simples e determinístico (djb2)
  let hash = 5381;
  for (let i = 0; i < base.length; i++) {
    hash = ((hash << 5) + hash) ^ base.charCodeAt(i);
  }
  return `auto-${(hash >>> 0).toString(16)}`;
}

/** Faz upsert das questões dentro de um exercício existente */
function upsertQuestoes(
  questoesExistentes: any[],
  questoesNovas: QuestaoSeed[],
  moduloSlug: string,
  tituloExercicio: string
): { questoesFinais: any[]; upserted: number } {
  const resultado = [...questoesExistentes];
  let upserted = 0;

  for (const qNova of questoesNovas) {
    const slugId = qNova.slugId || gerarSlugId(moduloSlug, tituloExercicio, qNova.enunciado);

    const idxExistente = resultado.findIndex(
      (qe) => qe.slugId && qe.slugId === slugId
    );

    const questaoFormatada = {
      slugId,
      enunciado: qNova.enunciado,
      alternativas: qNova.alternativas,
      respostaCorreta: qNova.respostaCorreta,
      dificuldade: qNova.dificuldade || 'Fácil',
      explicacao: qNova.explicacao || '',
      imagem: qNova.imagem || '',
      imagemEnunciado: qNova.imagemEnunciado || '',
      imagemExplicacao: qNova.imagemExplicacao || '',
    };

    if (idxExistente >= 0) {
      // Atualiza questão existente
      resultado[idxExistente] = { ...resultado[idxExistente], ...questaoFormatada };
    } else {
      // Insere nova questão
      resultado.push(questaoFormatada);
    }
    upserted++;
  }

  return { questoesFinais: resultado, upserted };
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyAdmin(req, 'conteudo');
    if (auth !== true) return auth;

    await connectDB();

    // Filtro opcional: rodar seed só para um módulo específico
    let filtroModulo: string | null = null;
    let limparAntigos = true;
    let substituirQuestoes = true;
    try {
      const body = await req.json();
      filtroModulo = body?.modulo || null;
      if (body?.limparAntigos !== undefined) {
        limparAntigos = Boolean(body.limparAntigos);
      }
      if (body?.substituirQuestoes !== undefined) {
        substituirQuestoes = Boolean(body.substituirQuestoes);
      }
    } catch {
      // body vazio é OK
    }

    const url = new URL(req.url);
    if (url.searchParams.get('limparAntigos') === 'false') {
      limparAntigos = false;
    }
    if (url.searchParams.get('substituirQuestoes') === 'false') {
      substituirQuestoes = false;
    }
    if (!filtroModulo && url.searchParams.get('modulo')) {
      filtroModulo = url.searchParams.get('modulo');
    }

    const modulos = filtroModulo
      ? (ALL_MODULOS_EXERCICIOS[filtroModulo]
          ? { [filtroModulo]: ALL_MODULOS_EXERCICIOS[filtroModulo] }
          : null)
      : ALL_MODULOS_EXERCICIOS;

    if (!modulos) {
      return NextResponse.json(
        { error: `Módulo "${filtroModulo}" não encontrado em src/data/exercicios/index.ts` },
        { status: 404 }
      );
    }

    const resultados: any[] = [];

    for (const [slug, { moduloNome, exercicios }] of Object.entries(modulos)) {
      // Encontra o conteudo_id pelo nome do módulo
      let conteudo = await ConteudoModel.findOne({ nome: moduloNome }).lean();
      if (!conteudo) {
        // Se não existir no banco, tenta criar automaticamente a partir de CONTEUDOS_SEED
        const seedInfo = CONTEUDOS_SEED.find((c) => c.nome === moduloNome);
        if (seedInfo) {
          const novoConteudo = await ConteudoModel.create({
            nome: seedInfo.nome,
            categoria: seedInfo.categoria,
            tipoAcesso: seedInfo.categoria === 'Fundamentos' ? 'free' : 'premium',
            descricao: seedInfo.descricao || '',
            icone: seedInfo.icone || '📚',
            totalAulas: seedInfo.totalAulas || 0,
            aulasGratuitas: seedInfo.aulasGratuitas || 0,
          });
          conteudo = novoConteudo.toObject();
        }
      }

      if (!conteudo) {
        resultados.push({
          modulo: slug,
          moduloNome,
          status: 'erro',
          erro: `Módulo "${moduloNome}" não encontrado no banco nem em CONTEUDOS_SEED.`,
        });
        continue;
      }

      // Se limparAntigos estiver ativo, remove exercícios deste módulo que não constam na lista atual
      if (limparAntigos) {
        const titulosValidos = exercicios.map((e) => e.titulo);
        await ExercicioModel.deleteMany({
          conteudo_id: (conteudo as any)._id,
          titulo: { $nin: titulosValidos },
        });
      }

      for (const exercicioSeed of exercicios) {
        try {
          const questoesFormatadas = exercicioSeed.questoes.map((q) => ({
            ...q,
            slugId: q.slugId || gerarSlugId(slug, exercicioSeed.titulo, q.enunciado),
            dificuldade: q.dificuldade || 'Fácil',
            explicacao: q.explicacao || '',
            imagem: q.imagem || '',
            imagemEnunciado: q.imagemEnunciado || '',
            imagemExplicacao: q.imagemExplicacao || '',
          }));

          // Busca exercício existente pela chave (conteudo_id + titulo)
          const existente = await ExercicioModel.findOne({
            conteudo_id: (conteudo as any)._id,
            titulo: exercicioSeed.titulo,
          }).lean();

          if (existente) {
            let questoesFinais = questoesFormatadas;
            let upserted = exercicioSeed.questoes.length;

            if (!substituirQuestoes) {
              const res = upsertQuestoes(
                (existente as any).questoes || [],
                exercicioSeed.questoes,
                slug,
                exercicioSeed.titulo
              );
              questoesFinais = res.questoesFinais;
              upserted = res.upserted;
            }

            await ExercicioModel.findByIdAndUpdate(
              (existente as any)._id,
              {
                tipoAcesso: exercicioSeed.tipoAcesso,
                questoes: questoesFinais,
              },
              { runValidators: true }
            );

            resultados.push({
              modulo: slug,
              exercicio: exercicioSeed.titulo,
              status: 'atualizado',
              questoesUpserted: upserted,
              totalQuestoes: questoesFinais.length,
            });
          } else {
            // INSERT — novo exercício
            const questoesFormatadas = exercicioSeed.questoes.map((q) => ({
              ...q,
              slugId: q.slugId || gerarSlugId(slug, exercicioSeed.titulo, q.enunciado),
              dificuldade: q.dificuldade || 'Fácil',
              explicacao: q.explicacao || '',
              imagem: q.imagem || '',
              imagemEnunciado: q.imagemEnunciado || '',
              imagemExplicacao: q.imagemExplicacao || '',
            }));

            await ExercicioModel.create({
              titulo: exercicioSeed.titulo,
              conteudo_id: (conteudo as any)._id,
              tipoAcesso: exercicioSeed.tipoAcesso,
              questoes: questoesFormatadas,
            });

            resultados.push({
              modulo: slug,
              exercicio: exercicioSeed.titulo,
              status: 'criado',
              questoesUpserted: questoesFormatadas.length,
              totalQuestoes: questoesFormatadas.length,
            });
          }
        } catch (err: any) {
          resultados.push({
            modulo: slug,
            exercicio: exercicioSeed.titulo,
            status: 'erro',
            erro: err.message,
          });
        }
      }
    }

    const erros = resultados.filter((r) => r.status === 'erro');
    const criados = resultados.filter((r) => r.status === 'criado').length;
    const atualizados = resultados.filter((r) => r.status === 'atualizado').length;

    return NextResponse.json({
      ok: erros.length === 0,
      resumo: { criados, atualizados, erros: erros.length },
      resultados,
    });
  } catch (error: any) {
    console.error('[seed-exercicios] Erro:', error);
    return NextResponse.json({ error: error.message || 'Erro interno' }, { status: 500 });
  }
}
