// Catalogue de fonds de cartes (paysages / thèmes) — images générées une fois par l'IA,
// stockées dans le bucket public « card-backgrounds » de Supabase.
const SUPABASE_URL = 'https://rlwxcbnsqokpirhzzurj.supabase.co';

export const CARD_BACKGROUNDS: { slug: string; emoji: string }[] = [
  { slug: 'aurore',           emoji: '🌌' },
  { slug: 'lanternes',        emoji: '🏮' },
  { slug: 'lucioles',         emoji: '🍄' },
  { slug: 'iles_flottantes',  emoji: '🏝️' },
  { slug: 'cerisiers',        emoji: '🌸' },
  { slug: 'recif',            emoji: '🐠' },
  { slug: 'desert_etoile',    emoji: '🏜️' },
  { slug: 'bibliotheque',     emoji: '📚' },
  { slug: 'serre',            emoji: '🦋' },
  { slug: 'nuages_bonbon',    emoji: '🍭' },
  { slug: 'cabane',           emoji: '🏡' },
  { slug: 'nenuphars',        emoji: '🌺' },
  { slug: 'confettis_or',     emoji: '🎊' },
  { slug: 'aquarelle_fleurs', emoji: '🎨' },
  { slug: 'ruelle_fleurie',   emoji: '🌼' },
];

export function cardBackgroundUrl(slug: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/card-backgrounds/${slug}.jpg`;
}
