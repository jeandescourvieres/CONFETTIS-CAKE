// Messages d'enfant selon la tranche d'âge de l'enfant qui écrit.
// Une tranche vide ([]) = on utilise les modèles par défaut (fromChildMessages / fromChildOtherMessages).
import type { FromChildMessage } from './fromChildMessages';
import { PARENT_BIRTHDAY_BY_AGE, PARENT_NAMEDAY_BY_AGE } from './fromChildParentByAge';
import { OTHER_BIRTHDAY_BY_AGE, OTHER_NAMEDAY_BY_AGE } from './fromChildOtherByAge';

export type ChildAgeBand = 'tout_petit' | 'petit' | 'preado' | 'ado';

export const CHILD_AGE_BANDS: { value: ChildAgeBand; label: string; min: number; max: number }[] = [
  { value: 'tout_petit', label: '3-5 ans',   min: 0,  max: 5 },
  { value: 'petit',      label: '6-9 ans',   min: 6,  max: 9 },
  { value: 'preado',     label: '10-12 ans', min: 10, max: 12 },
  { value: 'ado',        label: '13 ans et +', min: 13, max: 99 },
];

export function getChildAgeBand(age: number | null | undefined): ChildAgeBand | null {
  if (age === null || age === undefined || age < 0) return null;
  return CHILD_AGE_BANDS.find((b) => age >= b.min && age <= b.max)?.value ?? null;
}

type ByAge = Record<ChildAgeBand, FromChildMessage[]>;

// Enfant → son parent ({role}, {le_la}, {meilleur_e}, {prenom} disponibles)
export const FROM_CHILD_BIRTHDAY_BY_AGE: ByAge = PARENT_BIRTHDAY_BY_AGE;
export const FROM_CHILD_NAMEDAY_BY_AGE: ByAge = PARENT_NAMEDAY_BY_AGE;

// Enfant → quelqu'un d'autre ({prenom} = destinataire)
export const FROM_CHILD_OTHER_BIRTHDAY_BY_AGE: ByAge = OTHER_BIRTHDAY_BY_AGE;
export const FROM_CHILD_OTHER_NAMEDAY_BY_AGE: ByAge = OTHER_NAMEDAY_BY_AGE;

export function pickByAge(
  byAge: ByAge,
  fallback: FromChildMessage[],
  age: number | null | undefined,
): FromChildMessage[] {
  const band = getChildAgeBand(age);
  const list = band ? byAge[band] : [];
  return list.length > 0 ? list : fallback;
}

export const CHILD_WRITE_MIN_AGE = 3;
export const CHILD_WRITE_MAX_AGE = 17;

/** Âge d'après la date de naissance (null si inconnue ou sans année). */
export function ageFromBirthday(birthday: string | null | undefined): number | null {
  if (!birthday || birthday.startsWith('0000-')) return null;
  const b = new Date(birthday);
  if (isNaN(b.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  if (now < new Date(now.getFullYear(), b.getMonth(), b.getDate())) age--;
  return age < 0 ? null : age;
}

/** Un enfant peut « écrire » de 3 à 17 ans ; sans date de naissance, on le propose. */
export function childCanWrite(birthday: string | null | undefined): boolean {
  const age = ageFromBirthday(birthday);
  return age === null || (age >= CHILD_WRITE_MIN_AGE && age <= CHILD_WRITE_MAX_AGE);
}
