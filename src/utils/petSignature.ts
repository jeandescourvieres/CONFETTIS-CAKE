import { petSpeciesPhrase } from './petGrammar';

type Lang = 'fr' | 'en' | 'de' | 'es' | 'it' | 'pt';
type Pair = [male: string, female: string];

// Espèce avec article, par langue : [mâle, femelle]
const SPECIES: Record<Exclude<Lang, 'fr'>, Record<string, Pair>> = {
  en: {
    chien: ['dog', 'dog'], chat: ['cat', 'cat'], lapin: ['rabbit', 'rabbit'], oiseau: ['bird', 'bird'], cheval: ['horse', 'horse'],
    hamster: ['hamster', 'hamster'], perroquet: ['parrot', 'parrot'], cochon_d_inde: ['guinea pig', 'guinea pig'], souris: ['mouse', 'mouse'],
    poisson: ['fish', 'fish'], tortue: ['turtle', 'turtle'], autre: ['pet', 'pet'],
  },
  de: {
    chien: ['der Hund', 'die Hündin'], chat: ['der Kater', 'die Katze'], lapin: ['das Kaninchen', 'das Kaninchen'], oiseau: ['der Vogel', 'der Vogel'],
    cheval: ['das Pferd', 'die Stute'], hamster: ['der Hamster', 'der Hamster'], perroquet: ['der Papagei', 'der Papagei'],
    cochon_d_inde: ['das Meerschweinchen', 'das Meerschweinchen'], souris: ['die Maus', 'die Maus'], poisson: ['der Fisch', 'der Fisch'],
    tortue: ['die Schildkröte', 'die Schildkröte'], autre: ['das Haustier', 'das Haustier'],
  },
  es: {
    chien: ['el perro', 'la perra'], chat: ['el gato', 'la gata'], lapin: ['el conejo', 'la coneja'], oiseau: ['el pájaro', 'el pájaro'],
    cheval: ['el caballo', 'la yegua'], hamster: ['el hámster', 'el hámster'], perroquet: ['el loro', 'el loro'],
    cochon_d_inde: ['el conejillo de indias', 'el conejillo de indias'], souris: ['el ratón', 'la ratona'], poisson: ['el pez', 'el pez'],
    tortue: ['la tortuga', 'la tortuga'], autre: ['la mascota', 'la mascota'],
  },
  it: {
    chien: ['il cane', 'la cagna'], chat: ['il gatto', 'la gatta'], lapin: ['il coniglio', 'la coniglia'], oiseau: ["l'uccellino", "l'uccellina"],
    cheval: ['il cavallo', 'la cavalla'], hamster: ['il criceto', 'il criceto'], perroquet: ['il pappagallo', 'il pappagallo'],
    cochon_d_inde: ["il porcellino d'India", "il porcellino d'India"], souris: ['il topo', 'la topolina'], poisson: ['il pesce', 'il pesce'],
    tortue: ['la tartaruga', 'la tartaruga'], autre: ["l'animale", "l'animale"],
  },
  pt: {
    chien: ['o cão', 'a cadela'], chat: ['o gato', 'a gata'], lapin: ['o coelho', 'a coelha'], oiseau: ['o pássaro', 'o pássaro'],
    cheval: ['o cavalo', 'a égua'], hamster: ['o hamster', 'o hamster'], perroquet: ['o papagaio', 'o papagaio'],
    cochon_d_inde: ['a cobaia', 'a cobaia'], souris: ['o rato', 'a rata'], poisson: ['o peixe', 'o peixe'],
    tortue: ['a tartaruga', 'a tartaruga'], autre: ['o animal', 'o animal'],
  },
};

/** 2e ligne de signature : « le chat de Jean Richard » dans la langue de l'appli. */
export function petOwnerSignatureLine(
  lang: string,
  petType: string | null | undefined,
  breed: string | null | undefined,
  gender: 'male' | 'female' | string | null | undefined,
  ownerFullName: string,
): string {
  const sex = gender === 'female' ? 'female' : gender === 'male' ? 'male' : null;
  if (!(lang in SPECIES)) return `${petSpeciesPhrase(petType, breed, sex)} de ${ownerFullName}`;
  const l = lang as Exclude<Lang, 'fr'>;
  const pair = SPECIES[l][petType ?? ''] ?? SPECIES[l].autre;
  const noun = sex === 'female' ? pair[1] : pair[0];
  if (l === 'en') return `${ownerFullName}'s ${noun}`;
  if (l === 'de') return `${noun} von ${ownerFullName}`;
  if (l === 'it') return `${noun} di ${ownerFullName}`;
  return `${noun} de ${ownerFullName}`;
}
