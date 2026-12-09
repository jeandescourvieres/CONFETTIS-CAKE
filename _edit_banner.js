const fs = require('fs');
function edit(p, fn) { let s = fs.readFileSync(p, 'utf8'); const crlf = s.includes('\r\n'); if (crlf) s = s.replace(/\r\n/g, '\n'); s = fn(s); if (crlf) s = s.replace(/\n/g, '\r\n'); fs.writeFileSync(p, s); }
function rep(s, a, b) { if (!s.includes(a)) throw new Error('NF: ' + a.slice(0, 70)); return s.replace(a, () => b); }
const T = {
  fr: ["    vocalModeDesc: \"L'IA rédigera ton message. Dans l'aperçu, tu pourras l'écouter lu par une voix IA 🎧\",", "    vocalModeDesc: \"Dans le message vocal, c'est l'IA qui va rédiger ton message. Dans l'aperçu, tu pourras l'écouter lu par une voix IA 🎧\","],
  en: ["    vocalModeDesc: 'AI will draft your message. In the preview, you can listen to it read by an AI voice 🎧',", "    vocalModeDesc: 'In a voice message, the AI writes your message for you. In the preview, you can listen to it read by an AI voice 🎧',"],
  de: ["    vocalModeDesc: 'KI verfasst deine Nachricht. In der Vorschau kannst du sie von einer KI-Stimme vorlesen lassen 🎧',", "    vocalModeDesc: 'Bei der Sprachnachricht verfasst die KI deine Nachricht. In der Vorschau kannst du sie von einer KI-Stimme vorlesen lassen 🎧',"],
  es: ["    vocalModeDesc: 'La IA redactará tu mensaje. En la vista previa, podrás escucharlo leído por una voz IA 🎧',", "    vocalModeDesc: 'En el mensaje de voz, es la IA quien redactará tu mensaje. En la vista previa, podrás escucharlo leído por una voz IA 🎧',"],
  it: ["    vocalModeDesc: 'L\'IA redigerà il tuo messaggio. Nell\'anteprima potrai ascoltarlo letto da una voce IA 🎧',", "    vocalModeDesc: 'Nel messaggio vocale, è l\'IA che redigerà il tuo messaggio. Nell\'anteprima potrai ascoltarlo letto da una voce IA 🎧',"],
  pt: ["    vocalModeDesc: 'A IA vai redigir a tua mensagem. Na pré-visualização, poderás ouvi-la lida por uma voz IA 🎧',", "    vocalModeDesc: 'Na mensagem de voz, é a IA que vai redigir a tua mensagem. Na pré-visualização, poderás ouvi-la lida por uma voz IA 🎧',"],
};
for (const [l, [a, b]] of Object.entries(T)) edit(`src/i18n/locales/${l}.ts`, (s) => rep(s, a, b));

edit('app/(app)/create/index.tsx', (s) => {
  const a = `            <View style={{ backgroundColor: '#FFF1F7', borderRadius: 14, borderWidth: 1.5, borderColor: '#FBCFE8', padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={{ fontSize: 28 }}>🎙️</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.base, color: '#BE185D' }}>{t('create.vocalModeActive')}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#9D174D', lineHeight: 18, marginTop: 2 }}>
                  {t('create.vocalModeDesc')}
                </Text>
              </View>
            </View>`;
  const b = `            <View style={{ backgroundColor: '#BE185D', borderRadius: 18, borderWidth: 3, borderColor: '#F9A8D4', paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14, shadowColor: '#BE185D', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}>
              <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 34 }}>🎙️</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#FFFFFF' }}>{t('create.vocalModeActive')}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.base, color: '#FFFFFF', lineHeight: 22, marginTop: 4 }}>
                  {t('create.vocalModeDesc')}
                </Text>
              </View>
            </View>`;
  return rep(s, a, b);
});
console.log('ok');
