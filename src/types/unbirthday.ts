// ═══════════════════════════════════════════════
//  Confettis & Cake — Non-Anniversaire (Unbirthday)
// ═══════════════════════════════════════════════

import type { AppLanguage } from './models';

export type UnbirthdayLanguage = AppLanguage;

export type UnbirthdayLength = 'court' | 'moyen' | 'long';

export type UnbirthdayInspiration =
  | 'humour'
  | 'sourire'
  | 'tendresse'
  | 'amitie'
  | 'poetique'
  | 'romantique'
  | 'bonne_humeur'
  | 'inspirant'
  | 'sincerite'
  | 'reconnaissance';

export interface UnbirthdayMessage {
  id: string;
  inspiration: UnbirthdayInspiration;
  langue: UnbirthdayLanguage;
  longueur: UnbirthdayLength;
  title: string;
  texte: string; // contient le littéral "{{firstName}}"
}

// Partial<Record<...>> : seule "long" est peuplée aujourd'hui, "court"/"moyen"
// pourront être ajoutées plus tard sans changer ce type.
export type UnbirthdayLanguagePack = Record<
  UnbirthdayInspiration,
  Partial<Record<UnbirthdayLength, UnbirthdayMessage[]>>
>;

export interface UnbirthdaySelection {
  contactId: string | null;
  langue: UnbirthdayLanguage;
  longueur: UnbirthdayLength;
  inspiration: UnbirthdayInspiration | null;
}

export interface UnbirthdayFavorite {
  id: string;
  user_id: string;
  contact_id: string | null;
  message_id: string;
  inspiration: UnbirthdayInspiration;
  langue: UnbirthdayLanguage;
  longueur: UnbirthdayLength;
  texte_snapshot: string;
  created_at: string;
}

export type UnbirthdayShareChannel = 'whatsapp' | 'sms' | 'email' | 'copy';

export interface UnbirthdaySend {
  id: string;
  user_id: string;
  contact_id: string;
  message_id: string;
  inspiration: UnbirthdayInspiration;
  langue: UnbirthdayLanguage;
  longueur: UnbirthdayLength;
  channel: UnbirthdayShareChannel | null;
  sent_at: string;
}
