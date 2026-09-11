import type { UnbirthdayMessage } from '../types/unbirthday';

/**
 * Tire un message au hasard dans un pool, en évitant de reproposer
 * immédiatement le message d'id `excludeId` (sauf si c'est le seul disponible).
 */
export function pickRandomMessage(pool: UnbirthdayMessage[], excludeId?: string): UnbirthdayMessage | null {
  if (pool.length === 0) return null;
  const candidates = excludeId && pool.length > 1 ? pool.filter((m) => m.id !== excludeId) : pool;
  const index = Math.floor(Math.random() * candidates.length);
  return candidates[index];
}
