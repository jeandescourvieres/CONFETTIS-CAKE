// ═══════════════════════════════════════════════
//  Confettis & Cake — Non-Anniversaire : config + chargement à la demande
// ═══════════════════════════════════════════════
//
// Aucun fichier de contenu (fr.ts, en.ts, ...) n'est importé statiquement
// ici : la map LOADERS ne contient que des fonctions. Le import() réel ne
// s'exécute que lorsque loadUnbirthdayPack(lang) est appelé, donc rien n'est
// chargé/parsé au démarrage de l'appli.

import type { UnbirthdayInspiration, UnbirthdayLanguage, UnbirthdayLanguagePack, UnbirthdayLength } from '../../types/unbirthday';

export const UNBIRTHDAY_INSPIRATIONS: { id: UnbirthdayInspiration; labelKey: string; emoji: string }[] = [
  { id: 'humour',         labelKey: 'unbirthday.inspiration.humour',         emoji: '😄' },
  { id: 'sourire',        labelKey: 'unbirthday.inspiration.sourire',        emoji: '😊' },
  { id: 'tendresse',      labelKey: 'unbirthday.inspiration.tendresse',      emoji: '🥰' },
  { id: 'amitie',         labelKey: 'unbirthday.inspiration.amitie',         emoji: '🤝' },
  { id: 'poetique',       labelKey: 'unbirthday.inspiration.poetique',       emoji: '🌙' },
  { id: 'romantique',     labelKey: 'unbirthday.inspiration.romantique',     emoji: '💕' },
  { id: 'bonne_humeur',   labelKey: 'unbirthday.inspiration.bonneHumeur',    emoji: '☀️' },
  { id: 'inspirant',      labelKey: 'unbirthday.inspiration.inspirant',     emoji: '✨' },
  { id: 'sincerite',      labelKey: 'unbirthday.inspiration.sincerite',     emoji: '💬' },
  { id: 'reconnaissance', labelKey: 'unbirthday.inspiration.reconnaissance', emoji: '🙏' },
];

export const UNBIRTHDAY_LENGTHS: { id: UnbirthdayLength; labelKey: string }[] = [
  { id: 'court', labelKey: 'unbirthday.length.court' },
  { id: 'moyen', labelKey: 'unbirthday.length.moyen' },
  { id: 'long',  labelKey: 'unbirthday.length.long' },
];

type PackLoader = () => Promise<{ default: UnbirthdayLanguagePack }>;

const LOADERS: Record<UnbirthdayLanguage, PackLoader> = {
  fr: () => import('./fr'),
  en: () => import('./en'),
  de: () => import('./de'),
  es: () => import('./es'),
  it: () => import('./it'),
  pt: () => import('./pt'),
};

/** Charge le pack de messages d'une seule langue, à la demande. */
export async function loadUnbirthdayPack(lang: UnbirthdayLanguage): Promise<UnbirthdayLanguagePack> {
  const mod = await LOADERS[lang]();
  return mod.default;
}
