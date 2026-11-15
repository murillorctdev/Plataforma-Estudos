export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/database';
import { ExercicioModel } from '@/lib/models';
import { verifyAdmin } from '@/lib/adminAuth';

export async function GET(req: NextRequest) {
  try {
    const auth = await verifyAdmin(req, 'conteudo');
    if (auth !== true) return auth;

    await connectDB();
    const url = new URL(req.url);
    const conteudoId = url.searchParams.get('conteudoId');
    const dificuldade = url.searchParams.get('dificuldade');

    const filter: any = {};
    if (conteudoId && conteudoId !== 'todos') filter.conteudo_id = conteudoId;
    if (dificuldade && dificuldade !== 'todas') filter['questoes.dificuldade'] = dificuldade;

    const exercicios = await ExercicioModel.find(filter)
      .populate('conteudo_id', 'nome')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(exercicios);
  } catch (error: any) {
    console.error('[API /api/admin/exercicios GET Error]:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao carregar exercícios.' },
      { status: 500 }
    );
  }
}

function temImagem(img: any): boolean {
  if (!img) return false;
  if (typeof img === 'string') return img.trim().length > 0;
  if (typeof img === 'object') {
    if (img.url && typeof img.url === 'string') return img.url.trim().length > 0;
    if (img.src && typeof img.src === 'string') return img.src.trim().length > 0;
    return true;
  }
  return Boolean(img);
}

function temTexto(txt: any): boolean {
  if (!txt) return false;
  if (typeof txt === 'string') return txt.trim().length > 0;
  return Boolean(txt);
}

function validarQuestoes(questoes: any[]): string | null {
  for (let i = 0; i < questoes.length; i++) {
    const q = questoes[i];
    const possuiTexto = temTexto(q.enunciado);
    const possuiImagem = temImagem(q.imagemEnunciado || q.imagem || q.imageUrl || q.imagemUrl || q.image);

    if (!possuiTexto && !possuiImagem) {
      return `Questão ${i + 1}: Adicione um enunciado em texto ou anexe uma imagem.`;
    }

    if (
      !q.alternativas?.A?.trim() ||
      !q.alternativas?.B?.trim() ||
      !q.alternativas?.C?.trim() ||
      !q.alternativas?.D?.trim()
    ) {
      return `Questão ${i + 1}: As alternativas A, B, C e D são obrigatórias (mínimo 4 alternativas).`;
    }

    const ePreenchida = Boolean(q.alternativas?.E?.trim());
    const validLetters = ['A', 'B', 'C', 'D', ...(ePreenchida ? ['E'] : [])];

    if (!q.respostaCorreta || !validLetters.includes(q.respostaCorreta)) {
      return `Questão ${i + 1}: A resposta correta ("${q.respostaCorreta || ''}") deve corresponder a uma alternativa efetivamente preenchida.`;
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyAdmin(req, 'conteudo');
    if (auth !== true) return auth;

    await connectDB();
    const body = await req.json();

    if (!body.titulo || !body.conteudo_id) {
      return NextResponse.json({ error: 'Título e Módulo são obrigatórios.' }, { status: 400 });
    }

    if (Array.isArray(body.questoes)) {
      const err = validarQuestoes(body.questoes);
      if (err) {
        return NextResponse.json({ error: err }, { status: 400 });
      }
    }

    const exercicio = await ExercicioModel.create({
      titulo: body.titulo,
      conteudo_id: body.conteudo_id,
      tipoAcesso: body.tipoAcesso || 'premium',
      questoes: body.questoes || [],
    });

    return NextResponse.json(exercicio, { status: 201 });
  } catch (error: any) {
    console.error('[API /api/admin/exercicios POST Error]:', error);
    const msg = error.name === 'ValidationError'
      ? `Erro de validação: ${Object.values(error.errors || {}).map((e: any) => e.message).join(', ')}`
      : error.message || 'Erro ao criar exercício.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await verifyAdmin(req, 'conteudo');
    if (auth !== true) return auth;

    await connectDB();
    const { id, ...update } = await req.json();
    if (!id) return NextResponse.json({ error: 'id obrigatório.' }, { status: 400 });

    if (Array.isArray(update.questoes)) {
      const err = validarQuestoes(update.questoes);
      if (err) {
        return NextResponse.json({ error: err }, { status: 400 });
      }
    }

    const exercicio = await ExercicioModel.findByIdAndUpdate(id, update, { new: true, runValidators: true });
    if (!exercicio) return NextResponse.json({ error: 'Exercício não encontrado.' }, { status: 404 });

    return NextResponse.json(exercicio);
  } catch (error: any) {
    console.error('[API /api/admin/exercicios PATCH Error]:', error);
    const msg = error.name === 'ValidationError'
      ? `Erro de validação: ${Object.values(error.errors || {}).map((e: any) => e.message).join(', ')}`
      : error.message || 'Erro ao atualizar exercício.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await verifyAdmin(req, 'conteudo');
    if (auth !== true) return auth;

    await connectDB();
    const { id } = await req.json();
    if (!id) return NextResponse.json({ error: 'id obrigatório.' }, { status: 400 });

    await ExercicioModel.findByIdAndDelete(id);
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error('[API /api/admin/exercicios DELETE Error]:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao deletar exercício.' },
      { status: 500 }
    );
  }
}
