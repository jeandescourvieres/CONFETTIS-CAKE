type PetSex = string | null | undefined;

interface SpeciesForms {
  male: string;
  female: string;
  maleArticle: string;
  femaleArticle: string;
}

const SPECIES: Record<string, SpeciesForms> = {
  chien:         { male: 'chien',     female: 'chienne', maleArticle: 'le ', femaleArticle: 'la ' },
  chat:          { male: 'chat',      female: 'chatte',  maleArticle: 'le ', femaleArticle: 'la ' },
  lapin:         { male: 'lapin',     female: 'lapine',  maleArticle: 'le ', femaleArticle: 'la ' },
  cheval:        { male: 'cheval',    female: 'jument',  maleArticle: 'le ', femaleArticle: 'la ' },
  oiseau:        { male: 'oiseau',    female: 'oiseau',  maleArticle: 'l\'', femaleArticle: 'l\'' },
  hamster:       { male: 'hamster',   female: 'hamster', maleArticle: 'le ', femaleArticle: 'le ' },
  perroquet:     { male: 'perroquet', female: 'perroquet', maleArticle: 'le ', femaleArticle: 'le ' },
  cochon_d_inde: { male: 'cochon d\'Inde', female: 'cochon d\'Inde', maleArticle: 'le ', femaleArticle: 'le ' },
  souris:        { male: 'souris',    female: 'souris',  maleArticle: 'la ', femaleArticle: 'la ' },
  poisson:       { male: 'poisson',   female: 'poisson', maleArticle: 'le ', femaleArticle: 'le ' },
  tortue:        { male: 'tortue',    female: 'tortue',  maleArticle: 'la ', femaleArticle: 'la ' },
  autre:         { male: 'animal',    female: 'animal',  maleArticle: 'l\'', femaleArticle: 'l\'' },
};

const FEMALE_NOUN: Record<string, string> = {
  chien: 'chienne', chat: 'chatte', lapin: 'lapine', cheval: 'jument',
};

export function petSpeciesPhrase(petType: string | null | undefined, breed: string | null | undefined, sex: PetSex): string {
  // « Autre » n'est pas une vraie race : on retombe sur l'espèce (le chat, la chienne…)
  if (breed && !/^(autres?|other|inconnue?|unknown)$/i.test(breed.trim())) return `${sex === 'female' ? 'la' : 'le'} ${breed}`;
  const s = SPECIES[petType ?? ''] ?? SPECIES.autre;
  return sex === 'female' ? `${s.femaleArticle}${s.female}` : `${s.maleArticle}${s.male}`;
}

export function petSexLabels(petType: string | null | undefined, fallback: { male: string; female: string }): { male: string; female: string } {
  const f = FEMALE_NOUN[petType ?? ''];
  if (!f) return fallback;
  const m = SPECIES[petType as string].male;
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
  return { male: cap(m), female: cap(f) };
}

const ADJ_FEMININE: Record<string, string> = {
  gentil: 'gentille', content: 'contente', heureux: 'heureuse', fier: 'fière', prêt: 'prête',
  sûr: 'sûre', exceptionnel: 'exceptionnelle', parfait: 'parfaite', mignon: 'mignonne',
  petit: 'petite', grand: 'grande', malin: 'maligne', beau: 'belle', fatigué: 'fatiguée',
  épuisé: 'épuisée', vexé: 'vexée', offensé: 'offensée', ravi: 'ravie', touché: 'touchée',
  désolé: 'désolée', jaloux: 'jalouse', curieux: 'curieuse', paresseux: 'paresseuse',
  affamé: 'affamée', perdu: 'perdue', innocent: 'innocente', seul: 'seule', émerveillé: 'émerveillée',
  attendri: 'attendrie', débordé: 'débordée', gâté: 'gâtée', adorable: 'adorable',
};

// Accords féminins limités aux tournures où l'animal parle de lui-même ("je suis ...")
export function feminizePetSpeech(text: string, petType: string | null | undefined, sex: PetSex): string {
  if (sex !== 'female') return text;
  const noun = FEMALE_NOUN[petType ?? ''];
  let out = text;
  if (noun) {
    out = out.replace(/\b(je suis|j'suis|chuis) un (vrai |petit |bon )?(chien|chat|lapin|cheval)\b/gi,
      (_m, v, adj) => `${v} une ${adj ? adj.replace(/vrai/i, 'vraie').replace(/petit/i, 'petite').replace(/bon/i, 'bonne') : ''}${noun}`);
  }
  const adjs = Object.keys(ADJ_FEMININE).join('|');
  const re = new RegExp(`\\b(je suis|j'suis|chuis|je reste|j'étais|je me sens|je serai|je deviens)((?: (?:très|trop|si|tellement|vraiment|encore|toujours|assez|bien|un peu|pas|complètement|totalement|presque))*) (${adjs})\\b`, 'gi');
  out = out.replace(re, (_m, v, adv, adj) => `${v}${adv} ${ADJ_FEMININE[adj.toLowerCase()] ?? adj}`);
  return out;
}
