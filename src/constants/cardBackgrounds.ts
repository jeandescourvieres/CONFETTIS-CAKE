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

// ── Thèmes (fonds par occasion), classés en onglets ──
export type BgTab = 'paysages' | 'anniversaires' | 'amour' | 'reussite' | 'fetes' | 'attentions';

export const BG_TABS: { id: BgTab; emoji: string; label: string }[] = [
  { id: 'paysages',      emoji: '🌄', label: 'Paysages' },
  { id: 'anniversaires', emoji: '🎂', label: 'Anniversaires' },
  { id: 'amour',         emoji: '💞', label: 'Amour et famille' },
  { id: 'reussite',      emoji: '🎓', label: 'Réussite' },
  { id: 'fetes',         emoji: '🎄', label: 'Fêtes et saisons' },
  { id: 'attentions',    emoji: '🤗', label: 'Petites attentions' },
];

export const THEME_BACKGROUNDS: { slug: string; emoji: string; label: string; tab: BgTab }[] = [
  { slug: 'theme_anniversaire',  emoji: '🎂', label: 'Anniversaire',        tab: 'anniversaires' },
  { slug: 'theme_anniv_tardif',  emoji: '⏰', label: 'Anniversaire tardif', tab: 'anniversaires' },
  { slug: 'theme_fete_prenom',   emoji: '🌸', label: 'Fête du prénom',      tab: 'anniversaires' },
  { slug: 'theme_saint_valentin',emoji: '💝', label: 'Saint-Valentin',      tab: 'amour' },
  { slug: 'theme_mariage',       emoji: '💍', label: 'Mariage',             tab: 'amour' },
  { slug: 'theme_fiancailles',   emoji: '💎', label: 'Fiançailles',         tab: 'amour' },
  { slug: 'theme_naissance',     emoji: '👶', label: 'Naissance',           tab: 'amour' },
  { slug: 'theme_bapteme',       emoji: '🕊️', label: 'Baptême',             tab: 'amour' },
  { slug: 'theme_fete_meres',    emoji: '👩', label: 'Fête des Mères',      tab: 'amour' },
  { slug: 'theme_fete_peres',    emoji: '👨', label: 'Fête des Pères',      tab: 'amour' },
  { slug: 'theme_diplome',       emoji: '🎓', label: 'Diplôme',             tab: 'reussite' },
  { slug: 'theme_promotion',     emoji: '📈', label: 'Promotion',           tab: 'reussite' },
  { slug: 'theme_retraite',      emoji: '🌴', label: 'Retraite',            tab: 'reussite' },
  { slug: 'theme_communion',     emoji: '✝️', label: 'Communion',           tab: 'reussite' },
  { slug: 'theme_noel',          emoji: '🎄', label: 'Noël',                tab: 'fetes' },
  { slug: 'theme_nouvel_an',     emoji: '🎆', label: 'Nouvel an',           tab: 'fetes' },
  { slug: 'theme_paques',        emoji: '🐣', label: 'Pâques',              tab: 'fetes' },
  { slug: 'theme_halloween',     emoji: '🎃', label: 'Halloween',           tab: 'fetes' },
  { slug: 'theme_merci',         emoji: '🙏', label: 'Merci',               tab: 'attentions' },
  { slug: 'theme_courage',       emoji: '🍀', label: 'Bon courage',         tab: 'attentions' },
  { slug: 'theme_soutien',       emoji: '🤍', label: 'Soutien',             tab: 'attentions' },
  { slug: 'theme_weekend',       emoji: '😎', label: 'Bon week-end',        tab: 'attentions' },
  { slug: 'theme_bonjour',       emoji: '👋', label: 'Petit bonjour',       tab: 'attentions' },
];

// Onglet ouvert d'office selon l'occasion de la carte
export const OCCASION_TAB: Record<string, BgTab> = {
  birthday: 'anniversaires', birthday_late: 'anniversaires', nameday: 'anniversaires',
  valentines: 'amour', wedding: 'amour', engagement: 'amour', birth: 'amour', baptism: 'amour', mothersday: 'amour', fathersday: 'amour',
  graduation: 'reussite', promotion: 'reussite', retirement: 'reussite', communion: 'reussite',
  christmas: 'fetes', newyear: 'fetes', easter: 'fetes', halloween: 'fetes',
  thanks: 'attentions', courage: 'attentions', support: 'attentions', weekend: 'attentions', greetings: 'attentions', universal: 'attentions',
};
