const fs = require('fs');
const T = {
  fr: "Choisis l'occasion, un fond (paysage ou ta photo) et l'IA écrit le message pour toi.",
  en: 'Pick the occasion and a background (landscape or your own photo), and the AI writes the message for you.',
  de: 'Wähle den Anlass und einen Hintergrund (Landschaft oder dein Foto) – die KI schreibt die Nachricht für dich.',
  es: 'Elige la ocasión y un fondo (paisaje o tu foto) y la IA escribe el mensaje por ti.',
  it: "Scegli l'occasione e uno sfondo (paesaggio o la tua foto) e l'IA scrive il messaggio per te.",
  pt: 'Escolhe a ocasião e um fundo (paisagem ou a tua foto) e a IA escreve a mensagem por ti.',
};
const q = (v) => v.includes("'") ? '"' + v + '"' : "'" + v + "'";
for (const [lang, v] of Object.entries(T)) {
  const p = `src/i18n/locales/${lang}.ts`;
  let s = fs.readFileSync(p, 'utf8');
  const n = (s.match(/\n *aiCardSub: .*\n/g) || []).length;
  if (n !== 1) throw new Error(lang + ' count ' + n);
  s = s.replace(/(\n *)aiCardSub: .*\n/, (m, i) => `${i}aiCardSub: ${q(v)},\n`);
  fs.writeFileSync(p, s);
}
console.log('ok');
