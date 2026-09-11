#!/usr/bin/env -S npx tsx
/**
 * Validation de la bibliothèque de messages Non-Anniversaire.
 * Vérifie, pour chacune des 6 langues : IDs uniques, texte/titre non vides,
 * présence du littéral "{{firstName}}", et cohérence inspiration/longueur/langue
 * avec la clé sous laquelle le message est rangé.
 *
 * Usage : npx tsx scripts/validate-unbirthday-messages.ts
 * Code de sortie 1 si une anomalie est détectée.
 */
import fr from '../src/constants/unbirthdayMessages/fr';
import en from '../src/constants/unbirthdayMessages/en';
import de from '../src/constants/unbirthdayMessages/de';
import es from '../src/constants/unbirthdayMessages/es';
import it from '../src/constants/unbirthdayMessages/it';
import pt from '../src/constants/unbirthdayMessages/pt';
import type { UnbirthdayLanguage, UnbirthdayLanguagePack } from '../src/types/unbirthday';

const PACKS: Record<UnbirthdayLanguage, UnbirthdayLanguagePack> = { fr, en, de, es, it, pt };

let errorCount = 0;
function fail(msg: string) {
  console.error(`❌ ${msg}`);
  errorCount++;
}

for (const [langue, pack] of Object.entries(PACKS) as [UnbirthdayLanguage, UnbirthdayLanguagePack][]) {
  const seenIds = new Set<string>();
  let total = 0;

  for (const [inspiration, lengths] of Object.entries(pack)) {
    for (const [longueur, messages] of Object.entries(lengths ?? {})) {
      for (const m of messages ?? []) {
        total++;
        const where = `${langue}/${inspiration}/${longueur}/${m.id || '(sans id)'}`;

        if (!m.id) fail(`${where} — id manquant`);
        else if (seenIds.has(m.id)) fail(`${where} — id dupliqué dans ${langue}.ts`);
        else seenIds.add(m.id);

        if (!m.title || !m.title.trim()) fail(`${where} — title vide`);
        if (!m.texte || !m.texte.trim()) fail(`${where} — texte vide`);
        else if (!m.texte.includes('{{firstName}}')) fail(`${where} — ne contient pas {{firstName}}`);

        if (m.inspiration !== inspiration) fail(`${where} — inspiration déclarée "${m.inspiration}" ne correspond pas à la clé "${inspiration}"`);
        if (m.longueur !== longueur) fail(`${where} — longueur déclarée "${m.longueur}" ne correspond pas à la clé "${longueur}"`);
        if (m.langue !== langue) fail(`${where} — langue déclarée "${m.langue}" ne correspond pas au fichier "${langue}.ts"`);
      }
    }
  }

  console.log(`${langue}.ts : ${total} message(s), ${seenIds.size} id(s) unique(s)`);
}

if (errorCount > 0) {
  console.error(`\n${errorCount} anomalie(s) détectée(s).`);
  process.exit(1);
} else {
  console.log('\n✅ Bibliothèque Non-Anniversaire valide.');
}
