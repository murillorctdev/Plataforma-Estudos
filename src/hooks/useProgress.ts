'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/components/AuthContext';

export interface ProgressoItem {
  conteudo_id: string;
  nome: string;
  categoria?: string;
  icone?: string;
  total: number;
  concluidas: number;
  percentual: number;
  proximaAula?: {
    id: string;
    titulo: string;
    duracao?: string;
    ordem?: number;
  } | null;
}

export function useProgress() {
  const { isLoggedIn, token, user } = useAuth();
  const [progresso, setProgresso] = useState<ProgressoItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchProgress = useCallback(async () => {
    if (!isLoggedIn || !token || !user?._id) {
      setProgresso([]);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/progresso/${user._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setProgresso(data);
        }
      }
    } catch (err) {
      console.error('[useProgress] Erro ao buscar progresso:', err);
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn, token, user?._id]);

  useEffect(() => {
    fetchProgress();

    const handleActivity = () => {
      fetchProgress();
    };

    window.addEventListener('activityCompleted', handleActivity);
    return () => {
      window.removeEventListener('activityCompleted', handleActivity);
    };
  }, [fetchProgress]);

  // Cálculos consolidados do progresso
  const totalAulas = progresso.reduce((s, p) => s + p.total, 0);
  const totalConcluidas = progresso.reduce((s, p) => s + p.concluidas, 0);
  const totalPct = totalAulas > 0 ? Math.round((totalConcluidas / totalAulas) * 100) : 0;

  const cursosAtivos = progresso.filter(
    (p) => p.concluidas > 0 && p.percentual < 100
  ).length;

  const emAndamento = progresso.filter(
    (p) => p.concluidas > 0 && p.percentual < 100
  );

  const concluidos = progresso.filter((p) => p.percentual === 100);

  const sugestao =
    emAndamento.find((p) => p.proximaAula) ||
    progresso.find((p) => p.proximaAula);

  return {
    progresso,
    loading,
    totalAulas,
    totalConcluidas,
    totalPct,
    cursosAtivos,
    emAndamento,
    concluidos,
    sugestao,
    refreshProgress: fetchProgress,
  };
}
