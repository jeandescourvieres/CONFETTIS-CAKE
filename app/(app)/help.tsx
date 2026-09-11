import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Linking,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTabScrollToTop } from '../../src/hooks/useTabScrollToTop';
import { scrollToTopRegistry } from '../../src/utils/scrollRegistry';
import { Colors, Typography, Spacing, Radii, Shadows } from '../../src/constants/theme';
import { useColors } from '../../src/hooks/useColors';
import { BackHeader } from '../../src/components/ui/BackHeader';
import { useTranslation } from 'react-i18next';
import { Config } from '../../src/constants/config';

// ── Types ─────────────────────────────────────────────────────────────────────
type SubStep = { emoji: string; title: string; desc: string };
type Step =
  | { n: string; emoji: string; title: string; desc: string; subSteps?: never }
  | { n: string; emoji: string; title: string; desc?: never; subSteps: SubStep[] };

type QuickStep = { n: string; emoji: string; title: string; desc: string; route: string; scrollKey?: string };

interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  ctaLabel: string;
  onCta: (router: ReturnType<typeof useRouter>) => void;
}

// ── Métadonnées (non traduites : emojis, numéros, routes) ─────────────────────
const STEP_META: { n: string; emoji: string; subCount?: number }[] = [
  { n: '1',  emoji: '👥' },
  { n: '2',  emoji: '🔔' },
  { n: '3',  emoji: '✦' },
  { n: '4',  emoji: '↺' },
  { n: '5',  emoji: '✏️' },
  { n: '6',  emoji: '📊', subCount: 3 },
  { n: '7',  emoji: '🎁' },
  { n: '8',  emoji: '🎉' },
  { n: '9',  emoji: '🤖' },
  { n: '10', emoji: '⏰' },
  { n: '11', emoji: '📜' },
  { n: '12', emoji: '👥' },
  { n: '13', emoji: '📱' },
  { n: '14', emoji: '🎟️' },
  { n: '15', emoji: '🎨' },
  { n: '16', emoji: '💑' },
  { n: '17', emoji: '🗓' },
  { n: '18', emoji: '🎴' },
  { n: '19', emoji: '🎛️' },
  { n: '20', emoji: '🌤️' },
  { n: '21', emoji: '📖' },
  { n: '22', emoji: '🔊' },
  { n: '23', emoji: '📢' },
  { n: '24', emoji: '🔔' },
  { n: '25', emoji: '💬' },
  { n: '26', emoji: '⬛' },
];

const SUB_EMOJI: Record<string, string[]> = { '6': ['💜', '✦', '⭐'] };

const QUICK_META: { n: string; emoji: string; route: string; scrollKey?: string }[] = [
  { n: '1', emoji: '👥', route: '/(app)/contacts', scrollKey: 'contacts/index' },
  { n: '2', emoji: '✨', route: '/(app)/create' },
  { n: '3', emoji: '📤', route: '/(app)/create' },
  { n: '4', emoji: '🔔', route: '/(app)/notifications' },
];

const FAQ_META: { id: string; catKey: string; route: string }[] = [
  { id: 'faq_add_contact',    catKey: 'contacts',      route: '/(app)/contacts' },
  { id: 'faq_civility',       catKey: 'contacts',      route: '/(app)/profile' },
  { id: 'faq_pet',            catKey: 'contacts',      route: '/(app)/contacts' },
  { id: 'faq_child',          catKey: 'contacts',      route: '/(app)/contacts' },
  { id: 'faq_interests',      catKey: 'contacts',      route: '/(app)/contacts' },
  { id: 'faq_send_msg',       catKey: 'messages',      route: '/(app)/contacts' },
  { id: 'faq_auto_send',      catKey: 'messages',      route: '/(app)/auto-sends' },
  { id: 'faq_music',          catKey: 'messages',      route: '/(app)/create' },
  { id: 'faq_broadcast',      catKey: 'messages',      route: '/(app)/broadcast/new' },
  { id: 'faq_group_reminder', catKey: 'messages',      route: '/(app)/group-reminders' },
  { id: 'faq_reactions',      catKey: 'messages',      route: '/(app)/reactions' },
  { id: 'faq_writing_style',  catKey: 'messages',      route: '/(app)/create' },
  { id: 'faq_notif_enable',   catKey: 'notifications', route: '/(app)/settings' },
  { id: 'faq_notif_freq',     catKey: 'notifications', route: '/(app)/settings' },
  { id: 'faq_notif_missing',  catKey: 'notifications', route: '/(app)/settings' },
  { id: 'faq_numerologie',    catKey: 'numerology',    route: '/(app)/explore/prenoms' },
  { id: 'faq_chemin_vie',     catKey: 'numerology',    route: '/(app)/contacts' },
  { id: 'faq_compat',         catKey: 'numerology',    route: '/(app)/couple' },
  { id: 'faq_carte_animee',   catKey: 'cards',         route: '/(app)/cards' },
  { id: 'faq_morse',          catKey: 'cards',         route: '/(app)/cards' },
  { id: 'faq_couple_mode',    catKey: 'cards',         route: '/(app)/couple' },
  { id: 'faq_qr_code',        catKey: 'cards',         route: '/(app)/qr' },
  { id: 'faq_changer_mode',   catKey: 'cards',         route: '/(app)/settings' },
  { id: 'faq_traduction',     catKey: 'cards',         route: '/(app)/create' },
  { id: 'faq_poeme',          catKey: 'cards',         route: '/(app)/create' },
  { id: 'faq_livre_or',       catKey: 'cards',         route: '/(app)/guestbook' },
  { id: 'faq_backup',         catKey: 'technique',     route: '/(app)/settings' },
  { id: 'faq_new_phone',      catKey: 'technique',     route: '/(app)/settings' },
  { id: 'faq_delete',         catKey: 'technique',     route: '/(app)/settings' },
];

const FAQ_CAT_ORDER = ['contacts', 'messages', 'notifications', 'numerology', 'cards', 'technique'];

// ── Sections ─────────────────────────────────────────────────────────────────
type Section = 'start' | 'faq' | 'guide' | 'video' | 'contact';

const SECTIONS: { key: Section; emoji: string }[] = [
  { key: 'start',   emoji: '🎯' },
  { key: 'faq',     emoji: '❓' },
  { key: 'guide',   emoji: '📚' },
  { key: 'video',   emoji: '🎬' },
  { key: 'contact', emoji: '📩' },
];

// ── Main screen ───────────────────────────────────────────────────────────────
export default function HelpScreen() {
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const scrollRef = useRef<ScrollView>(null);
  const router = useRouter();
  const { t } = useTranslation();

  const sectionLabel = useMemo<Record<Section, string>>(() => ({
    start:   t('help.sectionStart'),
    faq:     t('help.sectionFaq'),
    guide:   t('help.sectionGuide'),
    video:   t('help.sectionVideo'),
    contact: t('help.sectionContact'),
  }), [t]);

  const STEPS = useMemo<Step[]>(() => STEP_META.map((m) => {
    if (m.subCount) {
      const emojis = SUB_EMOJI[m.n] ?? [];
      return {
        n: m.n,
        emoji: m.emoji,
        title: t(`help.steps.s${m.n}.title`),
        subSteps: Array.from({ length: m.subCount }, (_, i) => ({
          emoji: emojis[i] ?? '',
          title: t(`help.steps.s${m.n}.sub.${i}.title`),
          desc: t(`help.steps.s${m.n}.sub.${i}.desc`),
        })),
      };
    }
    return { n: m.n, emoji: m.emoji, title: t(`help.steps.s${m.n}.title`), desc: t(`help.steps.s${m.n}.desc`) };
  }), [t]);

  const QUICK_STEPS = useMemo<QuickStep[]>(() => QUICK_META.map((m) => ({
    n: m.n,
    emoji: m.emoji,
    route: m.route,
    scrollKey: m.scrollKey,
    title: t(`help.quick.q${m.n}.title`),
    desc: t(`help.quick.q${m.n}.desc`),
  })), [t]);

  const FAQ_ITEMS = useMemo<FaqItem[]>(() => FAQ_META.map((m) => ({
    id: m.id,
    category: t(`help.faqCats.${m.catKey}`),
    question: t(`help.faqItems.${m.id}.question`),
    answer: t(`help.faqItems.${m.id}.answer`),
    ctaLabel: t(`help.faqItems.${m.id}.ctaLabel`),
    onCta: (r: ReturnType<typeof useRouter>) => r.push(m.route as never),
  })), [t]);

  const FAQ_CATEGORIES = useMemo(() => FAQ_CAT_ORDER.map((k) => t(`help.faqCats.${k}`)), [t]);

  const [section, setSection] = useState<Section>('start');
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  // Contact support form
  const [supportEmail, setSupportEmail] = useState('');
  const [supportMsg, setSupportMsg] = useState('');
  const [supportLoading, setSupportLoading] = useState(false);

  useTabScrollToTop('help', () => scrollRef.current?.scrollTo({ y: 0, animated: false }));

  const handleSupportSend = async () => {
    if (!supportEmail.trim() || !supportMsg.trim()) {
      Alert.alert(t('help.alertRequiredTitle'), t('help.alertRequiredMsg'));
      return;
    }
    setSupportLoading(true);
    try {
      await Linking.openURL(
        `mailto:support@confetticake.fr?subject=Support Confetticake&body=${encodeURIComponent(`De : ${supportEmail}\n\n${supportMsg}`)}`
      );
    } catch {
      Alert.alert(t('help.alertErrorTitle'), t('help.alertErrorMsg'));
    } finally {
      setSupportLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BackHeader title={t('help.headerTitle')} />

      {/* Section selector — 2 lignes */}
      <View style={styles.sectionGrid}>
        {/* Ligne 1 : 3 onglets */}
        <View style={styles.sectionRow}>
          {SECTIONS.slice(0, 3).map((s) => (
            <TouchableOpacity
              key={s.key}
              style={[styles.sectionTab, section === s.key && { borderColor: C.primary, backgroundColor: C.primaryContainer + '40' }]}
              onPress={() => { setSection(s.key); scrollRef.current?.scrollTo({ y: 0, animated: true }); }}
              activeOpacity={0.8}
            >
              <Text style={styles.sectionTabEmoji}>{s.emoji}</Text>
              <Text style={[styles.sectionTabLabel, section === s.key && { color: C.primary }]}>{sectionLabel[s.key]}</Text>
              {section === s.key && <View style={[styles.sectionActiveLine, { backgroundColor: C.primary }]} />}
            </TouchableOpacity>
          ))}
        </View>
        {/* Ligne 2 : 2 onglets */}
        <View style={styles.sectionRow}>
          {SECTIONS.slice(3).map((s) => (
            <TouchableOpacity
              key={s.key}
              style={[styles.sectionTab, styles.sectionTabWide, section === s.key && { borderColor: C.primary, backgroundColor: C.primaryContainer + '40' }]}
              onPress={() => { setSection(s.key); scrollRef.current?.scrollTo({ y: 0, animated: true }); }}
              activeOpacity={0.8}
            >
              <Text style={styles.sectionTabEmoji}>{s.emoji}</Text>
              <Text style={[styles.sectionTabLabel, section === s.key && { color: C.primary }]}>{sectionLabel[s.key]}</Text>
              {section === s.key && <View style={[styles.sectionActiveLine, { backgroundColor: C.primary }]} />}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* ── Guide A-Z ───────────────────────────────── */}
        <TouchableOpacity
          onPress={() => router.push('/(app)/glossaire' as never)}
          activeOpacity={0.85}
          style={{ marginBottom: Spacing[4], backgroundColor: C.primaryContainer, borderRadius: Radii.xl, padding: Spacing[4], flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: C.primary + '40' }}
        >
          <Text style={{ fontSize: 28 }}>📚</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.md, color: C.primary }}>{t('help.guideAZTitle')}</Text>
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, marginTop: 2, lineHeight: 17 }}>{t('help.guideAZSub')}</Text>
          </View>
          <Text style={{ color: C.primary, fontSize: 20 }}>›</Text>
        </TouchableOpacity>

        {/* ── 🚀 Démarrage rapide ─────────────────────── */}
        {section === 'start' && (
          <>
            <View style={styles.pageHeader}>
              <Text style={styles.pageTitle}>{t('help.startTitle')}</Text>
              <Text style={styles.pageSub}>{t('help.startSub')}</Text>
            </View>
            <View style={styles.stepsCard}>
              {QUICK_STEPS.map((step, i) => (
                <View key={step.n}>
                  <View style={styles.stepRow}>
                    <View style={[styles.stepBadge, { backgroundColor: C.primary }]}>
                      <Text style={styles.stepBadgeText}>{step.n}</Text>
                    </View>
                    <View style={styles.stepBody}>
                      <Text style={styles.stepTitle}>{step.emoji}  {step.title}</Text>
                      <Text style={styles.stepDesc}>{step.desc}</Text>
                      <TouchableOpacity
                        style={[styles.ctaSmall, { backgroundColor: C.primaryContainer }]}
                        onPress={() => {
                          router.navigate(step.route as never);
                          if (step.scrollKey) scrollToTopRegistry.trigger(step.scrollKey);
                        }}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.ctaSmallText, { color: C.primary }]}>{t('help.quickStepCta')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  {i < QUICK_STEPS.length - 1 && <View style={styles.stepDivider} />}
                </View>
              ))}
            </View>
          </>
        )}

        {/* ── ❓ FAQ ────────────────────────────────────── */}
        {section === 'faq' && (
          <>
            <View style={styles.pageHeader}>
              <Text style={styles.pageTitle}>{t('help.faqTitle')}</Text>
              <Text style={styles.pageSub}>{t('help.faqSub')}</Text>
            </View>
            {FAQ_CATEGORIES.map((cat) => (
              <View key={cat} style={styles.faqCatBlock}>
                <Text style={[styles.faqCatTitle, { color: C.primary }]}>{cat}</Text>
                <View style={styles.faqCard}>
                  {FAQ_ITEMS.filter((f) => f.category === cat).map((faq, i, arr) => (
                    <View key={faq.id}>
                      <TouchableOpacity
                        style={styles.faqRow}
                        onPress={() => setOpenFaqId(openFaqId === faq.id ? null : faq.id)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.faqQuestion} numberOfLines={openFaqId === faq.id ? undefined : 2}>
                          {faq.question}
                        </Text>
                        <Text style={[styles.faqChevron, { color: C.primary }]}>
                          {openFaqId === faq.id ? '▲' : '▼'}
                        </Text>
                      </TouchableOpacity>
                      {openFaqId === faq.id && (
                        <View style={styles.faqAnswer}>
                          <Text style={styles.faqAnswerText}>{faq.answer}</Text>
                          <TouchableOpacity
                            style={[styles.faqCta, { backgroundColor: C.primary }]}
                            onPress={() => faq.onCta(router)}
                            activeOpacity={0.85}
                          >
                            <Text style={styles.faqCtaText}>{faq.ctaLabel}</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                      {i < arr.length - 1 && <View style={styles.stepDivider} />}
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </>
        )}

        {/* ── 📖 Guide complet ─────────────────────────── */}
        {section === 'guide' && (
          <>
            <View style={styles.pageHeader}>
              <Text style={styles.pageTitle}>{t('help.guideTitle')}</Text>
              <Text style={styles.pageSub}>{t('help.guideSub')}</Text>
            </View>
            <View style={styles.stepsCard}>
              {STEPS.map((step, i) => (
                <View key={step.n}>
                  <View style={styles.stepRow}>
                    <View style={[styles.stepBadge, { backgroundColor: C.primary }]}>
                      <Text style={styles.stepBadgeText}>{step.n}</Text>
                    </View>
                    <View style={styles.stepBody}>
                      <Text style={styles.stepTitle}>{step.emoji}  {step.title}</Text>
                      {step.desc ? (
                        <Text style={styles.stepDesc}>{step.desc}</Text>
                      ) : step.subSteps ? (
                        <View style={styles.subStepsList}>
                          {step.subSteps.map((sub, j) => (
                            <View key={j} style={styles.subStepItem}>
                              <Text style={styles.subStepTitle}>{sub.emoji}  {sub.title}</Text>
                              <Text style={styles.stepDesc}>{sub.desc}</Text>
                            </View>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  </View>
                  {i < STEPS.length - 1 && <View style={styles.stepDivider} />}
                </View>
              ))}
            </View>
            <TouchableOpacity
              style={styles.notionBtn}
              onPress={() => Linking.openURL(Config.manualUrl)}
              activeOpacity={0.85}
            >
              <Text style={styles.notionBtnEmoji}>📖</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.notionBtnTitle}>{t('help.guideOnlineTitle')}</Text>
                <Text style={styles.notionBtnSub}>{t('help.guideOnlineSub')}</Text>
              </View>
              <Text style={[styles.notionBtnArrow, { color: C.primary }]}>›</Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── 🎬 Tutoriel vidéo ────────────────────────── */}
        {section === 'video' && (
          <>
            <View style={styles.pageHeader}>
              <Text style={styles.pageTitle}>{t('help.videoTitle')}</Text>
              <Text style={styles.pageSub}>{t('help.videoSub')}</Text>
            </View>
            <View style={styles.videoPlaceholder}>
              <Text style={styles.videoEmoji}>🎬</Text>
              <Text style={styles.videoTitle}>{t('help.videoCardTitle')}</Text>
              <Text style={styles.videoText}>{t('help.videoCardText')}</Text>
              <TouchableOpacity
                style={[styles.videoBtn, { backgroundColor: C.primary }]}
                onPress={() => setSection('guide')}
                activeOpacity={0.85}
              >
                <Text style={styles.videoBtnText}>{t('help.videoCardBtn')}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* ── 📩 Contact support ───────────────────────── */}
        {section === 'contact' && (
          <>
            <View style={styles.pageHeader}>
              <Text style={styles.pageTitle}>{t('help.contactTitle')}</Text>
              <Text style={styles.pageSub}>{t('help.contactSub')}</Text>
            </View>
            <View style={styles.contactCard}>
              <Text style={styles.contactLabel}>{t('help.contactLabelEmail')}</Text>
              <TextInput
                style={styles.contactInput}
                value={supportEmail}
                onChangeText={setSupportEmail}
                placeholder={t('help.contactPlaceholderEmail')}
                placeholderTextColor={Colors.outlineVariant}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text style={[styles.contactLabel, { marginTop: 12 }]}>{t('help.contactLabelMsg')}</Text>
              <TextInput
                style={[styles.contactInput, styles.contactTextArea]}
                value={supportMsg}
                onChangeText={setSupportMsg}
                placeholder={t('help.contactPlaceholderMsg')}
                placeholderTextColor={Colors.outlineVariant}
                multiline
                textAlignVertical="top"
              />
              <TouchableOpacity
                style={[styles.contactSendBtn, { backgroundColor: C.primary }, (!supportEmail.trim() || !supportMsg.trim()) && { opacity: 0.5 }]}
                onPress={handleSupportSend}
                disabled={!supportEmail.trim() || !supportMsg.trim() || supportLoading}
                activeOpacity={0.85}
              >
                {supportLoading
                  ? <ActivityIndicator size="small" color={Colors.white} />
                  : <Text style={styles.contactSendBtnText}>{t('help.contactSendBtn')}</Text>}
              </TouchableOpacity>
              <Text style={styles.contactNote}>{t('help.contactNote')}</Text>
            </View>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  content: { paddingBottom: 80, gap: 16, paddingTop: 8 },

  sectionGrid: {
    paddingHorizontal: Spacing[3], paddingVertical: Spacing[2], gap: 8,
    borderBottomWidth: 0.5, borderBottomColor: Colors.surfaceContainerHighest,
  },
  sectionRow: { flexDirection: 'row', gap: 8 },
  sectionTab: {
    flex: 1, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 6,
    borderRadius: Radii.lg, borderWidth: 1.5,
    borderColor: Colors.surfaceContainerHighest, backgroundColor: Colors.white,
    position: 'relative', gap: 3,
  },
  sectionTabWide: { flex: 1 },
  sectionTabActive: {},
  sectionTabEmoji: { fontSize: 18 },
  sectionTabLabel: {
    fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 11,
    color: Colors.onSurfaceVariant, textAlign: 'center',
  },
  sectionActiveLine: {
    position: 'absolute', bottom: 0, left: 4, right: 4, height: 2, borderRadius: 1,
  },

  pageHeader: { paddingHorizontal: Spacing[4], paddingTop: Spacing[2], alignItems: 'center' },
  pageTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography['2xl'], color: Colors.onSurface,
  },
  pageSub: {
    fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md,
    color: C.primary, marginTop: 4,
  },

  stepsCard: {
    marginHorizontal: Spacing[4],
    backgroundColor: Colors.white, borderRadius: Radii.xl,
    overflow: 'hidden', ...Shadows.sm,
  },
  stepRow: { flexDirection: 'row', padding: Spacing[4], gap: 14, alignItems: 'flex-start' },
  stepBadge: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2,
  },
  stepBadgeText: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.sm, color: Colors.white },
  stepBody: { flex: 1, gap: 6 },
  subStepsList: { gap: 12, marginTop: 6 },
  subStepItem: { gap: 3, paddingLeft: 4, borderLeftWidth: 2, borderLeftColor: Colors.surfaceContainerHighest },
  subStepTitle: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.onSurface },
  stepTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: Colors.onSurface },
  stepDesc: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md, color: Colors.onSurface, lineHeight: 22 },
  stepDivider: { height: 0.5, backgroundColor: Colors.surfaceContainer, marginLeft: Spacing[4] },
  ctaSmall: {
    alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 14,
    borderRadius: Radii.full, marginTop: 4,
  },
  ctaSmallText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },

  // FAQ
  faqCatBlock: { paddingHorizontal: Spacing[4], gap: 8 },
  faqCatTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, textTransform: 'uppercase', letterSpacing: 0.5 },
  faqCard: { marginHorizontal: Spacing[4], backgroundColor: Colors.white, borderRadius: Radii.xl, overflow: 'hidden', ...Shadows.sm },
  faqRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing[4], paddingVertical: Spacing[3], gap: 8,
  },
  faqQuestion: { flex: 1, fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.base, color: Colors.onSurface },
  faqChevron: { fontSize: 12, fontFamily: 'BeVietnamPro_700Bold' },
  faqAnswer: {
    paddingHorizontal: Spacing[4], paddingBottom: Spacing[3],
    gap: 10, borderTopWidth: 0.5, borderTopColor: Colors.surfaceContainer,
  },
  faqAnswerText: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurface, lineHeight: 22, paddingTop: Spacing[3] },
  faqCta: {
    alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 16,
    borderRadius: Radii.full,
  },
  faqCtaText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.white },

  // Video
  videoPlaceholder: {
    marginHorizontal: Spacing[4], backgroundColor: Colors.white,
    borderRadius: Radii.xl, padding: Spacing[6], alignItems: 'center', gap: 14, ...Shadows.sm,
  },
  videoEmoji: { fontSize: 56 },
  videoTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.lg, color: Colors.onSurface, textAlign: 'center' },
  videoText: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: Colors.onSurfaceVariant, textAlign: 'center', lineHeight: 24 },
  videoBtn: { borderRadius: Radii.full, paddingVertical: 13, paddingHorizontal: 24, ...Shadows.sm },
  videoBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: Colors.white },

  // Contact form
  contactCard: {
    marginHorizontal: Spacing[4], backgroundColor: Colors.white,
    borderRadius: Radii.xl, padding: Spacing[5], gap: 4, ...Shadows.sm,
  },
  contactLabel: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.onSurface },
  contactInput: {
    borderWidth: 1.5, borderColor: Colors.surfaceContainerHighest, borderRadius: Radii.lg,
    paddingHorizontal: Spacing[3], paddingVertical: 11,
    fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: Colors.onSurface,
    marginTop: 6,
  },
  contactTextArea: { height: 120, textAlignVertical: 'top' },
  contactSendBtn: { borderRadius: Radii.full, paddingVertical: 13, alignItems: 'center', marginTop: 8, ...Shadows.sm },
  contactSendBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: Colors.white },
  contactNote: {
    fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs,
    color: Colors.onSurfaceVariant, textAlign: 'center', marginTop: 4,
  },

  // Notion button
  notionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    marginHorizontal: Spacing[4], padding: Spacing[4],
    backgroundColor: Colors.white, borderRadius: Radii.xl,
    borderWidth: 1.5, borderColor: C.primaryContainer, ...Shadows.sm,
  },
  notionBtnEmoji: { fontSize: 28 },
  notionBtnTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.md, color: Colors.onSurface },
  notionBtnSub: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, marginTop: 2 },
  notionBtnArrow: { fontSize: 22, lineHeight: 26 },
  });
}
