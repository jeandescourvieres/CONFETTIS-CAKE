// ═══════════════════════════════════════════════════════════
//  Confettis & Cake — Non-Anniversaire : chargement du contenu
// ═══════════════════════════════════════════════════════════

import { useQuery } from '@tanstack/react-query';
import { loadUnbirthdayPack } from '../constants/unbirthdayMessages';
import type { UnbirthdayLanguage } from '../types/unbirthday';

/**
 * Charge le pack de messages d'une seule langue, à la demande.
 * react-query met en cache le résultat par langue : changer de langue
 * ne recharge que le pack manquant, jamais les 6 d'un coup.
 */
export function useUnbirthdayMessages(langue: UnbirthdayLanguage) {
  return useQuery({
    queryKey: ['unbirthdayPack', langue],
    queryFn: () => loadUnbirthdayPack(langue),
    staleTime: Infinity, // contenu statique embarqué dans le bundle, jamais périmé
  });
}
