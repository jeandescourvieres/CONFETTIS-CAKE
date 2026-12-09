import React, { useState, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
  Modal, TextInput, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useContacts } from '../../src/hooks/useContacts';
import { getAge } from '../../src/utils/dateHelpers';
import { Colors, Typography, Spacing, Radii, Shadows } from '../../src/constants/theme';
import { useColors } from '../../src/hooks/useColors';
import { useTranslation } from 'react-i18next';
import type { Contact } from '../../src/types/models';

// ── Catégories disponibles ────────────────────────────────────────────────────

type CategoryConfig = {
  id: string;
  emoji: string;
  count: number;
  color: string;
  bgColor: string;
  sectionId: string;
  route: string;
  getParams: (c: Contact) => Record<string, string>;
};

// Les libellés (titres, sous-titres, sections, labels) sont traduits au rendu
// via t('modeJeune.categories.<id>.*'), t('modeJeune.sections.<id>') et
// t('modeJeune.occasionLabels.<key>').
const CATEGORIES: CategoryConfig[] = [
  // Anniversaire
  {
    id: 'b_ado', emoji: '🎂', count: 120,
    color: '#7C3AED', bgColor: '#F3EFFF', sectionId: 'anniv',
    route: '/(app)/youth-message-library',
    getParams: (c) => ({ contactId: c.id, contactName: firstName(c), occasion: 'birthday', contactAge: '15' }),
  },
  {
    id: 'b_young', emoji: '🎂', count: 120,
    color: '#6D28D9', bgColor: '#EDE9FE', sectionId: 'anniv',
    route: '/(app)/youth-message-library',
    getParams: (c) => ({ contactId: c.id, contactName: firstName(c), occasion: 'birthday', contactAge: '20' }),
  },
  // Fête du prénom
  {
    id: 'n_ado', emoji: '🌸', count: 120,
    color: '#DB2777', bgColor: '#FDF2F8', sectionId: 'fete',
    route: '/(app)/youth-message-library',
    getParams: (c) => ({ contactId: c.id, contactName: firstName(c), occasion: 'nameday', contactAge: '15' }),
  },
  {
    id: 'n_young', emoji: '🌸', count: 120,
    color: '#BE185D', bgColor: '#FCE7F3', sectionId: 'fete',
    route: '/(app)/youth-message-library',
    getParams: (c) => ({ contactId: c.id, contactName: firstName(c), occasion: 'nameday', contactAge: '20' }),
  },
  // Occasions
  {
    id: 'grad', emoji: '🎓', count: 100,
    color: '#059669', bgColor: '#ECFDF5', sectionId: 'etapes',
    route: '/(app)/youth-message-library',
    getParams: (c) => ({ contactId: c.id, contactName: firstName(c), occasion: 'graduation', contactAge: '15' }),
  },
  {
    id: 'job', emoji: '💼', count: 100,
    color: '#0284C7', bgColor: '#EFF6FF', sectionId: 'etapes',
    route: '/(app)/youth-message-library',
    getParams: (c) => ({ contactId: c.id, contactName: firstName(c), occasion: 'first_job', contactAge: '22' }),
  },
  {
    id: 'parent', emoji: '🫂', count: 100,
    color: '#D97706', bgColor: '#FFFBEB', sectionId: 'etapes',
    route: '/(app)/ado-parent-library',
    getParams: (c) => ({ contactId: c.id, contactName: firstName(c), contactCivilite: c.civilite ?? '' }),
  },
  // Nouvelles occasions
  {
    id: 'cremaillere', emoji: '🏠', count: 100,
    color: '#7C3AED', bgColor: '#EDE9FE', sectionId: 'tournants',
    route: '/(app)/cremaillere-library',
    getParams: (c) => ({ contactId: c.id, contactName: firstName(c) }),
  },
  {
    id: 'depart', emoji: '✈️', count: 100,
    color: '#0EA5E9', bgColor: '#E0F2FE', sectionId: 'tournants',
    route: '/(app)/depart-library',
    getParams: (c) => ({ contactId: c.id, contactName: firstName(c) }),
  },
  {
    id: '18ans', emoji: '🔞', count: 100,
    color: '#F59E0B', bgColor: '#FFFBEB', sectionId: 'tournants',
    route: '/(app)/dix-huit-ans-library',
    getParams: (c) => ({ contactId: c.id, contactName: firstName(c) }),
  },
];

const DETESTE_ITEMS = [
  { id: 'dt_b', emoji: '🎂', labelKey: 'birthday', occasion: 'birthday' },
  { id: 'dt_n', emoji: '🌸', labelKey: 'nameday', occasion: 'nameday' },
  { id: 'dt_g', emoji: '🎓', labelKey: 'graduation', occasion: 'graduation' },
  { id: 'dt_j', emoji: '💼', labelKey: 'firstJob', occasion: 'first_job' },
  { id: 'dt_p', emoji: '🫂', labelKey: 'adoParent', occasion: 'ado_parent' },
];

const TIMIDE_ITEMS = [
  { id: 'tm_b', emoji: '🎂', labelKey: 'birthday', occasion: 'birthday' },
  { id: 'tm_n', emoji: '🌸', labelKey: 'nameday', occasion: 'nameday' },
  { id: 'tm_g', emoji: '🎓', labelKey: 'graduation', occasion: 'graduation' },
  { id: 'tm_d', emoji: '✈️', labelKey: 'departure', occasion: 'departure' },
  { id: 'tm_c', emoji: '🏠', labelKey: 'cremaillere', occasion: 'cremaillere' },
];

function firstName(c: Contact) {
  const parts = c.name.trim().split(/\s+/);
  const first = parts.filter((w) => !(w === w.toUpperCase() && /[A-Z]/.test(w)));
  return first.join(' ') || parts[0] || c.name;
}

// ── Contact Picker Modal ──────────────────────────────────────────────────────

function ContactPicker({
  visible, onSelect, onClose,
}: {
  visible: boolean;
  onSelect: (c: Contact) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const C = useColors();
  const { data: contacts = [] } = useContacts();
  const [search, setSearch] = useState('');
  const filtered = useMemo(
    () => contacts.filter((c) => c.name.toLowerCase().includes(search.toLowerCase())),
    [contacts, search],
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={pickerStyles.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={[pickerStyles.sheet, { backgroundColor: C.background }]}>
          <View style={pickerStyles.handle} />
          <Text style={[pickerStyles.title, { color: C.onSurface }]}>{t('modeJeune.pickerTitle')}</Text>
          <TextInput
            style={[pickerStyles.input, { backgroundColor: C.surface, color: C.onSurface }]}
            value={search}
            onChangeText={setSearch}
            placeholder={t('modeJeune.pickerPlaceholder')}
            placeholderTextColor={Colors.outlineVariant}
            autoFocus
          />
          <FlatList
            data={filtered}
            keyExtractor={(c) => c.id}
            style={{ maxHeight: 360 }}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item: c }) => (
              <TouchableOpacity
                style={[pickerStyles.row, { borderBottomColor: C.surfaceContainerHighest }]}
                onPress={() => { setSearch(''); onSelect(c); }}
                activeOpacity={0.75}
              >
                <View style={[pickerStyles.avatar, { backgroundColor: '#7C3AED' }]}>
                  <Text style={{ color: '#fff', fontFamily: 'BeVietnamPro_700Bold', fontSize: 14 }}>
                    {(firstName(c))[0]?.toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[pickerStyles.rowName, { color: C.onSurface }]}>{firstName(c)}</Text>
                  {c.birthday && (
                    <Text style={[pickerStyles.rowSub, { color: C.onSurfaceVariant }]}>
                      {(() => { const a = getAge(c.birthday!, false); return a !== null ? t('modeJeune.years', { count: a }) : ''; })()}
                    </Text>
                  )}
                </View>
                <Text style={{ color: C.outlineVariant, fontSize: 20 }}>›</Text>
              </TouchableOpacity>
            )}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function ModeJeuneScreen() {
  const { t } = useTranslation();
  const C = useColors();
  const router = useRouter();
  const { preselectedContactId } = useLocalSearchParams<{ preselectedContactId?: string }>();
  const { data: contacts = [] } = useContacts();

  const [introOpen, setIntroOpen] = useState(true);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pendingAction, setPendingAction] = useState<null | ((c: Contact) => void)>(null);

  const preselected = preselectedContactId ? contacts.find((c) => c.id === preselectedContactId) : null;

  const navigate = (cat: CategoryConfig, c: Contact) => {
    router.push({ pathname: cat.route as never, params: cat.getParams(c) } as never);
  };

  const navigateDeteste = (occasion: string, c: Contact) => {
    router.push({
      pathname: '/(app)/deteste-message-library',
      params: { contactId: c.id, contactName: firstName(c), occasion, contactCivilite: c.civilite ?? '' },
    } as never);
  };

  const handleCategoryPress = (cat: CategoryConfig) => {
    if (preselected) {
      navigate(cat, preselected);
      return;
    }
    setPendingAction(() => (c: Contact) => navigate(cat, c));
    setPickerVisible(true);
  };

  const handleDestestePress = (occasion: string) => {
    if (preselected) {
      navigateDeteste(occasion, preselected);
      return;
    }
    setPendingAction(() => (c: Contact) => navigateDeteste(occasion, c));
    setPickerVisible(true);
  };

  const navigateTimide = (occasion: string, c: Contact) => {
    router.push({
      pathname: '/(app)/timide-library',
      params: { contactId: c.id, contactName: firstName(c), occasion },
    } as never);
  };

  const handleTimidePress = (occasion: string) => {
    if (preselected) {
      navigateTimide(occasion, preselected);
      return;
    }
    setPendingAction(() => (c: Contact) => navigateTimide(occasion, c));
    setPickerVisible(true);
  };

  const handleContactSelect = (c: Contact) => {
    setPickerVisible(false);
    if (pendingAction) {
      pendingAction(c);
      setPendingAction(null);
    }
  };

  // Grouper les catégories par section
  const sections = useMemo(() => {
    const map = new Map<string, CategoryConfig[]>();
    for (const cat of CATEGORIES) {
      if (!map.has(cat.sectionId)) map.set(cat.sectionId, []);
      map.get(cat.sectionId)!.push(cat);
    }
    return Array.from(map.entries());
  }, []);

  const totalMessages = CATEGORIES.reduce((a, c) => a + c.count, 0) + 100;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: C.background }]} edges={['top']}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
          <Text style={[styles.backLinkText, { color: C.onBackground }]}>{'‹ '}{t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.topbarTitle}>{t('modeJeune.title')}</Text>
        <View style={{ minWidth: 70 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <LinearGradient
          colors={['#4C1D95', '#7C3AED', '#A855F7']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <Text style={styles.heroEmoji}>😎</Text>
          <Text style={styles.heroTitle}>{t('modeJeune.title')}</Text>
          <Text style={styles.heroSub}>
            {t('modeJeune.heroSub', { count: totalMessages })}
          </Text>
        </LinearGradient>

        {/* Intro : comment ça marche + présentation des thèmes */}
        <View style={[styles.introCard, { backgroundColor: C.surface }]}>
          <TouchableOpacity onPress={() => setIntroOpen((v) => !v)} activeOpacity={0.8} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[styles.introTitle, { color: '#7C3AED' }]}>{t('modeJeune.introTitle')}</Text>
            <Text style={{ color: '#7C3AED', fontSize: 18, fontWeight: '700' }}>{introOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          {introOpen && <Text style={[styles.introBody, { color: C.onSurfaceVariant }]}>{t('modeJeune.introBody')}</Text>}
          {introOpen && ([
            { emoji: '🎂', key: 'introAnniv' },
            { emoji: '🌸', key: 'introFete' },
            { emoji: '🎓', key: 'introEtapes' },
            { emoji: '🏠', key: 'introTournants' },
            { emoji: '🙄', key: 'introDeteste' },
            { emoji: '🫣', key: 'introTimide' },
          ] as const).map((row) => {
            const txt = t(`modeJeune.${row.key}`);
            const i = txt.indexOf(':');
            return (
              <View key={row.key} style={styles.introRow}>
                <Text style={styles.introEmoji}>{row.emoji}</Text>
                <Text style={[styles.introText, { color: C.onSurface }]}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold' }}>{txt.slice(0, i + 1)}</Text>{txt.slice(i + 1)}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Sections catégories */}
        {sections.map(([sectionId, cats]) => (
          <View key={sectionId} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: C.onSurface }]}>{t(`modeJeune.sections.${sectionId}`)}</Text>
            {cats.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catCard, { backgroundColor: cat.bgColor, borderColor: cat.color + '40', borderWidth: 2 }]}
                onPress={() => handleCategoryPress(cat)}
                activeOpacity={0.85}
              >
                <Text style={styles.catEmoji}>{cat.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.catTitle, { color: cat.color }]}>{t(`modeJeune.categories.${cat.id}.title`)}</Text>
                  <Text style={[styles.catSub, { color: C.onSurfaceVariant }]}>{t(`modeJeune.categories.${cat.id}.sub`)}</Text>
                </View>
                <View style={[styles.catBadge, { backgroundColor: cat.color }]}>
                  <Text style={styles.catBadgeText}>{cat.count}</Text>
                </View>
                <Text style={[styles.arrow, { color: cat.color }]}>›</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}

        {/* Section Je déteste les messages */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: C.onSurface }]}>{t('modeJeune.sectionDeteste')}</Text>
          <View style={[styles.destesteHero, { backgroundColor: '#F9FAFB', borderColor: '#D1D5DB', borderWidth: 1.5 }]}>
            <Text style={[styles.destesteDesc, { color: C.onSurfaceVariant }]}>
              {t('modeJeune.destesteDesc')}
            </Text>
          </View>
          <View style={styles.destesteGrid}>
            {DETESTE_ITEMS.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.destesteCard, { backgroundColor: C.surface, borderColor: '#E5E7EB', borderWidth: 1.5 }]}
                onPress={() => handleDestestePress(item.occasion)}
                activeOpacity={0.82}
              >
                <Text style={styles.destesteEmoji}>{item.emoji}</Text>
                <Text style={[styles.destesteLabel, { color: C.onSurface }]} numberOfLines={2}>{t(`modeJeune.occasionLabels.${item.labelKey}`)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Section Timide qui ose */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: C.onSurface }]}>{t('modeJeune.sectionTimide')}</Text>
          <View style={[styles.destesteHero, { backgroundColor: '#F9FAFB', borderColor: '#D1D5DB', borderWidth: 1.5 }]}>
            <Text style={[styles.destesteDesc, { color: C.onSurfaceVariant }]}>
              {t('modeJeune.timideDesc')}
            </Text>
          </View>
          <View style={styles.destesteGrid}>
            {TIMIDE_ITEMS.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.destesteCard, { backgroundColor: C.surface, borderColor: '#E5E7EB', borderWidth: 1.5 }]}
                onPress={() => handleTimidePress(item.occasion)}
                activeOpacity={0.82}
              >
                <Text style={styles.destesteEmoji}>{item.emoji}</Text>
                <Text style={[styles.destesteLabel, { color: C.onSurface }]} numberOfLines={2}>{t(`modeJeune.occasionLabels.${item.labelKey}`)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: C.onSurfaceVariant }]}>
            {t('modeJeune.footer', { count: totalMessages })}
          </Text>
        </View>
      </ScrollView>

      {/* Contact Picker */}
      <ContactPicker
        visible={pickerVisible}
        onSelect={handleContactSelect}
        onClose={() => { setPickerVisible(false); setPendingAction(null); }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topbar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing[4], paddingVertical: 10, gap: 8 },
  backLink: { justifyContent: 'center', minWidth: 70 },
  backLinkText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },
  topbarTitle: { flex: 1, fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, textAlign: 'center', color: Colors.onSurface },
  content: { padding: Spacing[4], paddingBottom: 80, gap: 20 },

  hero: { borderRadius: 20, padding: 16, alignItems: 'center', gap: 6 },
  heroEmoji: { fontSize: 32 },
  heroTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: '#fff', textAlign: 'center' },
  heroSub: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#E9D5FF', textAlign: 'center' },
  heroTagline: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#EDE9FE', textAlign: 'center', lineHeight: 20 },

  introCard: { borderRadius: 16, padding: 16, gap: 10, borderWidth: 2, borderColor: '#7C3AED40' },
  introTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 18 },
  introBody: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, lineHeight: 20 },
  introRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  introEmoji: { fontSize: 20, width: 28, textAlign: 'center' },
  introText: { flex: 1, fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, lineHeight: 20 },

  section: { gap: 10 },
  sectionTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 17, marginBottom: 2 },

  catCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 16, ...Shadows.sm },
  catEmoji: { fontSize: 28 },
  catTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, marginBottom: 2 },
  catSub: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm },
  catBadge: { borderRadius: Radii.full, paddingHorizontal: 8, paddingVertical: 3, minWidth: 36, alignItems: 'center' },
  catBadgeText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: 11, color: '#fff' },
  arrow: { fontSize: 22 },

  destesteHero: { borderRadius: 12, padding: 14 },
  destesteDesc: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, lineHeight: 20, fontStyle: 'italic' },
  destesteGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  destesteCard: { borderRadius: 12, padding: 12, alignItems: 'center', gap: 6, width: '18%', minWidth: 60, flexGrow: 1, ...Shadows.sm },
  destesteEmoji: { fontSize: 22 },
  destesteLabel: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 11, textAlign: 'center', lineHeight: 14 },

  footer: { alignItems: 'center', paddingTop: 8 },
  footerText: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs },
});

const pickerStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36, maxHeight: '80%' },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#D1D5DB', alignSelf: 'center', marginBottom: 16 },
  title: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.lg, marginBottom: 12, textAlign: 'center' },
  input: { borderRadius: 12, padding: 12, fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 0.5 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  rowName: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },
  rowSub: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, marginTop: 1 },
});
