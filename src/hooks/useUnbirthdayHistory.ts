// ═══════════════════════════════════════════════════════════
//  Confettis & Cake — Non-Anniversaire : historique des envois (Supabase)
// ═══════════════════════════════════════════════════════════

import { useMutation, useQuery } from '@tanstack/react-query';
import { supabase } from '../services/supabase';
import type {
  UnbirthdayInspiration,
  UnbirthdayLanguage,
  UnbirthdayLength,
  UnbirthdaySend,
  UnbirthdayShareChannel,
} from '../types/unbirthday';

export function useRecordUnbirthdaySend() {
  return useMutation({
    mutationFn: async (payload: {
      contact_id: string;
      message_id: string;
      inspiration: UnbirthdayInspiration;
      langue: UnbirthdayLanguage;
      longueur: UnbirthdayLength;
      channel: UnbirthdayShareChannel | null;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non connecté');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from('unbirthday_sends') as any).insert({
        ...payload,
        user_id: user.id,
      });
      if (error) throw error;
    },
  });
}

/** Derniers messages envoyés à un contact pour ce filtre (base pour éviter les redites). */
export function useUnbirthdayHistory(
  contactId: string | null,
  inspiration: UnbirthdayInspiration | null,
  langue: UnbirthdayLanguage,
  longueur: UnbirthdayLength,
) {
  return useQuery({
    queryKey: ['unbirthday_sends', contactId, inspiration, langue, longueur],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('unbirthday_sends')
        .select('*')
        .eq('contact_id', contactId as string)
        .eq('inspiration', inspiration as string)
        .eq('langue', langue)
        .eq('longueur', longueur)
        .order('sent_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      return (data ?? []) as UnbirthdaySend[];
    },
    enabled: !!contactId && !!inspiration,
  });
}
