'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/components/AuthContext';

export function useStreak() {
  const { isLoggedIn, token } = useAuth();
  const [streak, setStreak] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchStreak = useCallback(async () => {
    if (!isLoggedIn || !token) {
      setStreak(0);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/user/topbar-data', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        if (typeof json.streak === 'number') {
          setStreak(json.streak);
        }
      }
    } catch (err) {
      console.error('[useStreak] Erro ao buscar streak:', err);
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn, token]);

  useEffect(() => {
    fetchStreak();

    const handleActivity = (e: Event) => {
      const customEvent = e as CustomEvent<{ streak?: number }>;
      if (typeof customEvent.detail?.streak === 'number') {
        setStreak(customEvent.detail.streak);
      }
      fetchStreak();
    };

    window.addEventListener('activityCompleted', handleActivity);
    return () => {
      window.removeEventListener('activityCompleted', handleActivity);
    };
  }, [fetchStreak]);

  return { streak, refreshStreak: fetchStreak, loading };
}
