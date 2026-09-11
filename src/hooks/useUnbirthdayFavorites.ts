// ═══════════════════════════════════════════════════════════
//  Confettis & Cake — Non-Anniversaire : favoris (Supabase)
// ═══════════════════════════════════════════════════════════

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../services/supabase';
import type { UnbirthdayFavorite, UnbirthdayInspiration, UnbirthdayLanguage, UnbirthdayLength } from '../types/unbirthday';

const QUERY_KEY = ['unbirthday_favorites'];

export function useUnbirthdayFavorites() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('unbirthday_favorites')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as UnbirthdayFavorite[];
    },
  });
}

export function useAddUnbirthdayFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      contact_id: string | null;
      message_id: string;
      inspiration: UnbirthdayInspiration;
      langue: UnbirthdayLanguage;
      longueur: UnbirthdayLength;
      texte_snapshot: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non connecté');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from('unbirthday_favorites') as any)
        .insert({ ...payload, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return data as UnbirthdayFavorite;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useRemoveUnbirthdayFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (favoriteId: string) => {
      const { error } = await supabase.from('unbirthday_favorites').delete().eq('id', favoriteId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}
