import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Modal, Pressable, TouchableWithoutFeedback } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useColors } from '../../src/hooks/useColors';
import { Colors, Spacing, Typography, Radii, TAB_BAR_CONTENT_HEIGHT } from '../../src/constants/theme';
import { BackHeader } from '../../src/components/ui/BackHeader';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

type Entry = {
  letter: string;
  term: string;
  desc: string;
  route?: string;
};

// Clés i18n + route de chaque entrée. Le terme et la description sont traduits
// via t('glossaire.entries.<key>.term' / '.desc'). La lettre de classement est
// dérivée du terme traduit pour que le regroupement A-Z reste correct dans
// chaque langue.
const GLOSSARY_KEYS: { key: string; route?: string }[] = [
  { key: 'agenda', route: '/(app)/agenda' },
  { key: 'alertes', route: '/(app)/reminders' },
  { key: 'animaux', route: '/(app)/animaux' },
  { key: 'cagnotte', route: '/(app)/pot' },
  { key: 'calendrier', route: '/(app)/calendar' },
  { key: 'cartesAnimees', route: '/(app)/cards' },
  { key: 'compatibilite', route: '/(app)/compat' },
  { key: 'contactEnfant', route: '/(app)/contacts' },
  { key: 'contacts', route: '/(app)/contacts' },
  { key: 'creditsIa', route: '/(app)/dashboard' },
  { key: 'diffusionGroupee', route: '/(app)/broadcast/new' },
  { key: 'envoisAutomatiques', route: '/(app)/auto-sends' },
  { key: 'format' },
  { key: 'langueMessage' },
  { key: 'livreOr', route: '/(app)/guestbook' },
  { key: 'messageIa' },
  { key: 'messageManuel' },
  { key: 'messageVocal' },
  { key: 'modeles' },
  { key: 'modeApprentissage' },
  { key: 'modeComplet' },
  { key: 'modeCouple', route: '/(app)/couple' },
  { key: 'modeMorse' },
  { key: 'notes', route: '/(app)/contacts' },
  { key: 'numerologie', route: '/(app)/numerologie' },
  { key: 'occasions' },
  { key: 'parrainage', route: '/(app)/referral' },
  { key: 'partageContacts', route: '/(app)/contacts' },
  { key: 'policeEcriture' },
  { key: 'profil', route: '/(app)/profile' },
  { key: 'qrCode', route: '/(app)/qr' },
  { key: 'rappelsCollectifs', route: '/(app)/group-reminders' },
  { key: 'reactions', route: '/(app)/reactions' },
  { key: 'regeneration' },
  { key: 'signature' },
  { key: 'tonalite' },
  { key: 'zodiaque', route: '/(app)/zodiac-season' },
];

const DIACRITICS = /[̀-ͯ]/g;
const firstLetter = (term: string) =>
  term.normalize('NFD').replace(DIACRITICS, '').charAt(0).toUpperCase();

function getEntries(t: TFunction): Entry[] {
  return GLOSSARY_KEYS.map(({ key, route }) => {
    const term = t(`glossaire.entries.${key}.term`);
    return {
      letter: firstLetter(term),
      term,
      desc: t(`glossaire.entries.${key}.desc`),
      route,
    };
  });
}

export default function GlossaireScreen() {
  const C = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const styles = useMemo(() => makeStyles(C), [C]);
  const { t } = useTranslation();
  const entries = useMemo(() => getEntries(t), [t]);
  const [search, setSearch] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<Entry | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return entries;
    const q = search.toLowerCase();
    return entries.filter((e) => e.term.toLowerCase().includes(q) || e.desc.toLowerCase().includes(q));
  }, [search, entries]);

  const grouped = useMemo(() => {
    const map: Record<string, Entry[]> = {};
    filtered.forEach((e) => {
      if (!map[e.letter]) map[e.letter] = [];
      map[e.letter].push(e);
    });
    return map;
  }, [filtered]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BackHeader title={t('glossaire.title')} />

      <View style={styles.searchWrap}>
        <Text style={{ fontSize: 16, marginRight: 6 }}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder={t('glossaire.placeholder')}
          placeholderTextColor={Colors.onSurfaceVariant}
          autoCapitalize="none"
        />
        {!!search && (
          <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={{ color: Colors.onSurfaceVariant, fontSize: 16 }}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 40 + TAB_BAR_CONTENT_HEIGHT + insets.bottom }]} showsVerticalScrollIndicator={false}>
        {!search && (
          <Text style={styles.intro}>
            {t('glossaire.intro')}
          </Text>
        )}

        {Object.keys(grouped).sort().map((letter) => (
          <View key={letter}>
            <View style={styles.letterHeader}>
              <Text style={[styles.letter, { color: C.primary }]}>{letter}</Text>
              <View style={[styles.letterLine, { backgroundColor: C.primary + '30' }]} />
            </View>
            {grouped[letter].map((entry) => (
              <TouchableOpacity
                key={entry.term}
                style={styles.entry}
                onPress={() => setSelectedEntry(entry)}
                activeOpacity={0.7}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.term}>{entry.term}</Text>
                  <Text style={styles.desc} numberOfLines={2}>{entry.desc}</Text>
                </View>
                <Text style={[styles.arrow, { color: C.primary }]}>{entry.route ? '›' : 'ℹ️'}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}

        {filtered.length === 0 && (
          <View style={{ alignItems: 'center', paddingTop: 40 }}>
            <Text style={{ fontSize: 36 }}>🔍</Text>
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: Colors.onSurfaceVariant, marginTop: 12 }}>
              {t('glossaire.noResults', { query: search })}
            </Text>
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      <Modal visible={!!selectedEntry} transparent animationType="fade" onRequestClose={() => setSelectedEntry(null)}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={() => setSelectedEntry(null)}>
            <View style={StyleSheet.absoluteFillObject} />
          </TouchableWithoutFeedback>
          <View style={[styles.modalCard, { backgroundColor: Colors.surfaceContainerLow }]}>
            <Text style={[styles.modalTerm, { color: C.primary }]}>{selectedEntry?.term}</Text>
            <ScrollView key={selectedEntry?.term} showsVerticalScrollIndicator nestedScrollEnabled style={{ maxHeight: 380 }}>
              <Text style={styles.modalDesc}>{selectedEntry?.desc}</Text>
            </ScrollView>
            <View style={styles.modalActions}>
              {selectedEntry?.route && (
                <TouchableOpacity
                  style={[styles.modalBtn, styles.modalBtnPrimary, { backgroundColor: C.primary }]}
                  onPress={() => {
                    setSelectedEntry(null);
                    router.navigate(selectedEntry.route as never);
                  }}
                >
                  <Text style={styles.modalBtnPrimaryText}>{t('glossaire.accessBtn')}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnSecondary, { borderColor: C.primary }]}
                onPress={() => setSelectedEntry(null)}
              >
                <Text style={[styles.modalBtnSecondaryText, { color: C.primary }]}>{t('glossaire.closeBtn')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.background },
    searchWrap: { flexDirection: 'row', alignItems: 'center', margin: Spacing[4], marginBottom: Spacing[2], backgroundColor: Colors.surfaceContainerLow, borderRadius: Radii.full, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: Colors.outlineVariant },
    searchInput: { flex: 1, fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: Colors.onSurface },
    content: { paddingHorizontal: Spacing[4], paddingBottom: 40 },
    intro: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 18, marginBottom: Spacing[4], textAlign: 'center' },
    letterHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: Spacing[4], marginBottom: Spacing[2] },
    letter: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, width: 28 },
    letterLine: { flex: 1, height: 1.5 },
    entry: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: Colors.outlineVariant + '80' },
    term: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: Colors.onSurface, marginBottom: 2 },
    desc: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 18 },
    arrow: { fontFamily: 'BeVietnamPro_700Bold', fontSize: 22, marginTop: 2 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: Spacing[5] },
    modalCard: { width: '100%', maxHeight: '85%', borderRadius: Radii.lg, padding: Spacing[5], gap: Spacing[3] },
    modalTerm: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, marginBottom: Spacing[3] },
    modalDesc: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: Colors.onSurface, lineHeight: 24 },
    modalActions: { flexDirection: 'row', gap: Spacing[3], justifyContent: 'flex-end', marginTop: Spacing[2] },
    modalBtn: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: Radii.full },
    modalBtnPrimary: {},
    modalBtnPrimaryText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#fff' },
    modalBtnSecondary: { borderWidth: 1.5 },
    modalBtnSecondaryText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base },
  });
}
