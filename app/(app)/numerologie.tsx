// ═══════════════════════════════════════════════════════════════
//  Confettis & Cake — Numérologie (Phase 5)
// ═══════════════════════════════════════════════════════════════

import React, { useState, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Typography, Spacing, Radii, Shadows } from '../../src/constants/theme';
import { useColors } from '../../src/hooks/useColors';
import { calcNumerology, calcLifePath, getNumerologyProfile } from '../../src/utils/numerology';
import { useAuthStore } from '../../src/stores/authStore';
import { extractFirstName, extractLastName } from '../../src/utils/nameHelpers';
import { useTranslation } from 'react-i18next';
import { FeatureIntroCard } from '../../src/components/ui/FeatureIntroCard';

// ── Suggestions ──────────────────────────────────────────────────────────────

const SUGGESTIONS_PRENOM = ['Emma', 'Lucas', 'Jade', 'Léo', 'Anaïs', 'Jean', 'Sophie', 'Thomas'];
const SUGGESTIONS_NOM    = ['Martin', 'Dupont', 'Bernard', 'Moreau', 'Petit'];

// ── Composant ────────────────────────────────────────────────────────────────

export default function NumerologieScreen() {
  const router = useRouter();
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const { t } = useTranslation();

  const [prenom, setPrenom] = useState('');
  const [nom, setNom]       = useState('');
  const [birthday, setBirthday] = useState('');
  const scrollRef = useRef<ScrollView>(null);
  const { profile } = useAuthStore();
  const showOwnNumerology = () => {
    if (profile?.full_name) {
      const first = extractFirstName(profile.full_name);
      const last = extractLastName(profile.full_name);
      setPrenom(first);
      if (last && last !== first) setNom(last);
    }
    if (profile?.birthday && /^\d{4}-\d{2}-\d{2}$/.test(profile.birthday) && !profile.birthday.startsWith('0000')) {
      const [y, m, d] = profile.birthday.split('-');
      setBirthday(`${d}/${m}/${y}`);
    }
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleBirthdayChange = (text: string) => {
    // Garde uniquement les chiffres, max 8
    const digits = text.replace(/\D/g, '').slice(0, 8);
    // Insère les / automatiquement : JJ/MM/AAAA
    let formatted = digits;
    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    setBirthday(formatted);
  };
  const [helpVisible, setHelpVisible] = useState(false);
  const [showCalcDetail, setShowCalcDetail] = useState(false);

  // Repart d'une page vierge à chaque nouvelle arrivée sur l'écran
  useFocusEffect(useCallback(() => {
    setPrenom('');
    setNom('');
    setBirthday('');
    setShowCalcDetail(false);
  }, []));

  // ── Calculs ────────────────────────────────────────────────────────────────

  const chiffrePrenom = useMemo(
    () => prenom.trim() ? calcNumerology(prenom.trim()) : null,
    [prenom],
  );

  const chiffreNom = useMemo(
    () => nom.trim() ? calcNumerology(nom.trim()) : null,
    [nom],
  );

  const chiffreExpression = useMemo(
    () => prenom.trim() && nom.trim()
      ? calcNumerology(`${prenom.trim()} ${nom.trim()}`)
      : null,
    [prenom, nom],
  );

  const cheminDeVie = useMemo(() => {
    if (!birthday.trim()) return null;
    const parts = birthday.includes('/') ? birthday.split('/') : null;
    if (parts && parts.length === 3) {
      const iso = `${parts[2]}-${parts[1].padStart(2,'0')}-${parts[0].padStart(2,'0')}`;
      return calcLifePath(iso);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(birthday)) return calcLifePath(birthday);
    return null;
  }, [birthday]);

  // Somme brute des chiffres de la date (pour affichage du détail chemin de vie)
  const lifePathDigitsSum = useMemo(() => {
    if (!birthday.trim()) return null;
    const parts = birthday.includes('/') ? birthday.split('/') : null;
    let iso = birthday;
    if (parts && parts.length === 3) {
      iso = `${parts[2]}-${parts[1].padStart(2,'0')}-${parts[0].padStart(2,'0')}`;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.startsWith('0000-')) return null;
    const digits = iso.replace(/-/g, '').split('').map(Number);
    return { digits, sum: digits.reduce((a, d) => a + d, 0) };
  }, [birthday]);

  const profilePrenom     = chiffrePrenom     ? getNumerologyProfile(chiffrePrenom)     : null;
  const profileNom        = chiffreNom        ? getNumerologyProfile(chiffreNom)        : null;
  const profileExpression = chiffreExpression ? getNumerologyProfile(chiffreExpression) : null;
  const profileCdv        = cheminDeVie       ? getNumerologyProfile(cheminDeVie)       : null;

  // ── Helpers UI ─────────────────────────────────────────────────────────────

  const numberBadge = useCallback(
    (n: number, color: string, label: string) => (
      <View style={[styles.numberBadge, { backgroundColor: color + '22', borderColor: color }]}>
        <Text style={[styles.numberBadgeNum, { color }]}>{n}</Text>
        <Text style={[styles.numberBadgeLabel, { color }]}>{label}</Text>
      </View>
    ),
    [styles],
  );

  const profileCard = useCallback(
    (title: string, n: number, color: string, name: string, keywords: string[], description: string) => (
      <View style={[styles.profileCard, { borderLeftColor: color }]}>
        <View style={styles.profileCardHeader}>
          <View style={[styles.profileBigBadge, { backgroundColor: color + '22', borderColor: color }]}>
            <Text style={[styles.profileBigNum, { color }]}>{n}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.profileCardTitle}>{title}</Text>
            <Text style={[styles.profileCardName, { color }]}>{name}</Text>
          </View>
        </View>
        <View style={styles.keywordsRow}>
          {keywords.map((kw) => (
            <View key={kw} style={[styles.keywordChip, { backgroundColor: color + '18' }]}>
              <Text style={[styles.keywordText, { color }]}>{kw}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.profileDesc}>{description}</Text>
      </View>
    ),
    [styles],
  );

  const hasResult = chiffrePrenom !== null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t('numerologie.title')}</Text>
        <TouchableOpacity onPress={() => setHelpVisible(true)} style={styles.helpBtn}>
          <Text style={styles.helpBtnText}>ℹ️</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Intro ── */}
          <FeatureIntroCard
            introText={t('numerologie.introText')}
            modeEmploiLines={t('numerologie.modeEmploiLines', { returnObjects: true }) as string[]}
          />

          {/* ── Formulaire ── */}
          <View style={styles.formCard}>
            <Text style={styles.formLabel}>{t('numerologie.labelFirstName')}</Text>
            <TextInput
              style={styles.input}
              value={prenom}
              onChangeText={setPrenom}
              placeholder={t('numerologie.placeholderFirstName')}
              placeholderTextColor={Colors.onSurfaceVariant + '88'}
              autoCapitalize="words"
              returnKeyType="next"
            />

            {/* Suggestions prénom */}
            {!prenom && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.suggestionsRow}>
                {SUGGESTIONS_PRENOM.map((s) => (
                  <TouchableOpacity
                    key={s}
                    onPress={() => setPrenom(s)}
                    style={[styles.suggestionChip, { borderColor: C.primary }]}
                  >
                    <Text style={[styles.suggestionText, { color: C.primary }]}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <Text style={[styles.formLabel, { marginTop: 12 }]}>{t('numerologie.labelLastName')} <Text style={styles.optionalLabel}>{t('numerologie.optional')}</Text></Text>
            <TextInput
              style={styles.input}
              value={nom}
              onChangeText={setNom}
              placeholder={t('numerologie.placeholderLastName')}
              placeholderTextColor={Colors.onSurfaceVariant + '88'}
              autoCapitalize="words"
              returnKeyType="next"
            />

            {!nom && prenom && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.suggestionsRow}>
                {SUGGESTIONS_NOM.map((s) => (
                  <TouchableOpacity
                    key={s}
                    onPress={() => setNom(s)}
                    style={[styles.suggestionChip, { borderColor: C.primary }]}
                  >
                    <Text style={[styles.suggestionText, { color: C.primary }]}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <Text style={[styles.formLabel, { marginTop: 12 }]}>{t('numerologie.labelBirthday')} <Text style={styles.optionalLabel}>{t('numerologie.optionalLifePath')}</Text></Text>
            <TextInput
              style={styles.input}
              value={birthday}
              onChangeText={handleBirthdayChange}
              placeholder={t('numerologie.placeholderBirthday')}
              placeholderTextColor={Colors.onSurfaceVariant + '88'}
              keyboardType="numeric"
              returnKeyType="done"
              maxLength={10}
            />
          </View>

          {/* ── Résultats ── */}
          {hasResult && (
            <>
              {/* Résumé des chiffres */}
              <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>
                  {prenom.trim()}{nom.trim() ? ` ${nom.trim()}` : ''}
                </Text>
                <View style={styles.summaryBadges}>
                  {profilePrenom && numberBadge(chiffrePrenom!, profilePrenom.color, t('numerologie.badgeFirstName'))}
                  {profileNom && numberBadge(chiffreNom!, profileNom.color, t('numerologie.badgeLastName'))}
                  {profileExpression && numberBadge(chiffreExpression!, profileExpression.color, t('numerologie.badgeExpression'))}
                  {profileCdv && numberBadge(cheminDeVie!, profileCdv.color, t('numerologie.badgeLifePath'))}
                </View>

                <TouchableOpacity
                  onPress={() => setShowCalcDetail(!showCalcDetail)}
                  style={styles.calcDetailBtn}
                >
                  <Text style={[styles.calcDetailBtnText, { color: C.primary }]}>
                    {showCalcDetail ? t('numerologie.hideCalc') : t('numerologie.showCalc')}
                  </Text>
                </TouchableOpacity>

                {showCalcDetail && (
                  <View style={styles.calcDetail}>
                    <CalcDetail label={t('numerologie.calcDetailFirstName', { name: prenom.trim() })} text={prenom.trim()} />
                    {nom.trim() && <CalcDetail label={t('numerologie.calcDetailLastName', { name: nom.trim() })} text={nom.trim()} />}
                    {nom.trim() && (
                      <CalcDetail label={t('numerologie.calcDetailExpression', { name: `${prenom.trim()} ${nom.trim()}` })} text={`${prenom.trim()} ${nom.trim()}`} />
                    )}
                    {birthday.trim() && cheminDeVie !== null && lifePathDigitsSum && (
                      <View style={{ gap: 3 }}>
                        <Text style={styles.calcRowLabel}>{t('numerologie.calcDetailLifePath', { date: birthday.trim() })}</Text>
                        {/* Somme brute des chiffres */}
                        <Text style={styles.calcRowValue}>
                          {lifePathDigitsSum.digits.join('+')} = {lifePathDigitsSum.sum}
                        </Text>
                        {/* Étapes de réduction */}
                        {reductionSteps(lifePathDigitsSum.sum).map((step, i, arr) => (
                          <Text key={i} style={[styles.calcRowValue, { paddingLeft: 8 }]}>
                            {'→ '}
                            {i < arr.length - 1
                              ? step
                              : <Text>{step.split(' = ')[0]}{' = '}<Text style={{ fontFamily: 'BeVietnamPro_700Bold', color: Colors.onSurface }}>{step.split(' = ')[1]}</Text></Text>
                            }
                          </Text>
                        ))}
                        {/* Cas où la somme est déjà un chiffre unique ou nombre maître */}
                        {reductionSteps(lifePathDigitsSum.sum).length === 0 && (
                          <Text style={styles.calcRowValue}>
                            {'→ '}
                            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', color: Colors.onSurface }}>{cheminDeVie}</Text>
                            {(cheminDeVie === 11 || cheminDeVie === 22) ? t('numerologie.masterNumber') : ''}
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                )}
              </View>

              {/* Profil chiffre du prénom */}
              {profilePrenom && profileCard(
                t('numerologie.titleFirstName', { color: profilePrenom.colorName }),
                chiffrePrenom!,
                profilePrenom.color,
                profilePrenom.name,
                profilePrenom.keywords,
                profilePrenom.description,
              )}

              {profileNom && profileNom.number !== profilePrenom?.number && profileCard(
                t('numerologie.titleLastName', { color: profileNom.colorName }),
                chiffreNom!,
                profileNom.color,
                profileNom.name,
                profileNom.keywords,
                profileNom.description,
              )}

              {profileExpression && profileExpression.number !== profilePrenom?.number && profileExpression.number !== profileNom?.number && profileCard(
                t('numerologie.titleExpression', { color: profileExpression.colorName }),
                chiffreExpression!,
                profileExpression.color,
                profileExpression.name,
                profileExpression.keywords,
                profileExpression.description,
              )}

              {/* Encadré explicatif — Chemin de vie */}
              {cheminDeVie !== null && (
                <View style={[styles.lifePathExplainCard, profileCdv ? { borderLeftColor: profileCdv.color } : {}]}>
                  <Text style={[styles.lifePathExplainTitle, { color: profileCdv?.color ?? C.primary }]}>{t('numerologie.lifePathCardTitle')}</Text>
                  <View style={styles.lifePathExplainRows}>
                    <View style={styles.lifePathExplainRow}>
                      <Text style={styles.lifePathExplainIcon}>📐</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.lifePathExplainLabel}>{t('numerologie.lifePathCalcLabel')}</Text>
                        <Text style={styles.lifePathExplainBody}>{t('numerologie.lifePathCalcBody')}</Text>
                      </View>
                    </View>
                    <View style={styles.lifePathExplainRow}>
                      <Text style={styles.lifePathExplainIcon}>🌟</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.lifePathExplainLabel}>{t('numerologie.lifePathRevealLabel')}</Text>
                        <Text style={styles.lifePathExplainBody}>{t('numerologie.lifePathRevealBody')}</Text>
                      </View>
                    </View>
                    <View style={styles.lifePathExplainRow}>
                      <Text style={styles.lifePathExplainIcon}>💡</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.lifePathExplainLabel}>{t('numerologie.lifePathInsightLabel')}</Text>
                        <Text style={styles.lifePathExplainBody}>{t('numerologie.lifePathInsightBody')}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              )}

              {/* Profil chemin de vie */}
              {profileCdv && profileCard(
                t('numerologie.titleLifePath', { color: profileCdv.colorName }),
                cheminDeVie!,
                profileCdv.color,
                profileCdv.name,
                profileCdv.keywords,
                profileCdv.description,
              )}

              {/* Comprendre les 3 chiffres */}
              <View style={[styles.explainCard, { backgroundColor: C.primaryContainer }]}>
                <Text style={[styles.explainTitle, { color: C.primary }]}>{t('numerologie.understandTitle')}</Text>
                <View style={styles.explainRows}>
                  <View style={styles.explainRow}>
                    <Text style={styles.explainNum}>1.</Text>
                    <Text style={styles.explainText}>{t('numerologie.understand1')}</Text>
                  </View>
                  <View style={styles.explainRow}>
                    <Text style={styles.explainNum}>2.</Text>
                    <Text style={styles.explainText}>{t('numerologie.understand2')}</Text>
                  </View>
                  <View style={styles.explainRow}>
                    <Text style={styles.explainNum}>3.</Text>
                    <Text style={styles.explainText}>{t('numerologie.understand3')}</Text>
                  </View>
                  {cheminDeVie !== null && (
                    <View style={styles.explainRow}>
                      <Text style={styles.explainNum}>✦</Text>
                      <Text style={styles.explainText}>{t('numerologie.understand4')}</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Bouton reset */}
              <TouchableOpacity
                onPress={() => { setPrenom(''); setNom(''); setBirthday(''); setShowCalcDetail(false); }}
                style={[styles.resetBtn, { borderColor: C.primary }]}
              >
                <Text style={[styles.resetBtnText, { color: C.primary }]}>{t('numerologie.resetBtn')}</Text>
              </TouchableOpacity>
            </>
          )}

          {/* ── CTA contacts ── */}
          {!hasResult && (
            <View style={styles.ctaGroup}>
              <TouchableOpacity
                style={[styles.contactsBtn, { backgroundColor: C.primary }]}
                onPress={showOwnNumerology}
                activeOpacity={0.85}
              >
                <Text style={styles.contactsBtnText}>{t('numerologie.ctaOwnBtn')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.contactsBtn, { backgroundColor: C.primary }]}
                onPress={() => router.push({ pathname: '/(app)/contacts/list', params: { redirectTo: 'numerologie' } } as never)}
                activeOpacity={0.85}
              >
                <Text style={styles.contactsBtnText}>{t('numerologie.ctaContactBtn')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.compatBtn, { borderColor: C.primary }]}
                onPress={() => router.push('/(app)/compat' as never)}
                activeOpacity={0.85}
              >
                <Text style={[styles.compatBtnText, { color: C.primary }]}>{t('numerologie.ctaCompatBtn')}</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={{ height: 120 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Modal Aide ── */}
      <Modal visible={helpVisible} transparent animationType="fade" onRequestClose={() => setHelpVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setHelpVisible(false)}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('numerologie.modalTitle')}</Text>
              <TouchableOpacity onPress={() => setHelpVisible(false)}>
                <Text style={[styles.modalClose, { color: C.primary }]}>{t('numerologie.modalClose')}</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {(t('numerologie.helpItems', { returnObjects: true }) as Array<{ title: string; body: string }>).map(({ title, body }) => (
                <View key={title} style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: C.primary }]}>{title}</Text>
                  <Text style={styles.modalSectionBody}>{body}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

// ── Composant détail calcul ───────────────────────────────────────────────────

const LETTER_VALUES: Record<string, number> = {
  A:1,J:1,S:1, B:2,K:2,T:2, C:3,L:3,U:3, D:4,M:4,V:4, E:5,N:5,W:5,
  F:6,O:6,X:6, G:7,P:7,Y:7, H:8,Q:8,Z:8, I:9,R:9,
};

function normalize(c: string): string {
  return c.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
}

/**
 * Retourne les étapes de réduction d'un nombre.
 * Ex: 12  → ["1+2 = 3"]
 *     28  → ["2+8 = 10", "1+0 = 1"]
 *     11  → []  (nombre maître — pas de réduction)
 *     4   → []  (déjà chiffre unique)
 */
function reductionSteps(n: number): string[] {
  if (n < 10 || n === 11 || n === 22) return [];
  const steps: string[] = [];
  let current = n;
  while (current >= 10 && current !== 11 && current !== 22) {
    const digits = String(current).split('');
    const next = digits.reduce((acc, d) => acc + parseInt(d, 10), 0);
    steps.push(`${digits.join('+')} = ${next}`);
    current = next;
  }
  return steps;
}

function CalcDetail({ label, text }: { label: string; text: string }) {
  const letters = text.split('').map(normalize).filter((c) => LETTER_VALUES[c] !== undefined);
  const sum = letters.reduce((acc, c) => acc + LETTER_VALUES[c], 0);
  const steps = reductionSteps(sum);

  return (
    <View style={{ gap: 3 }}>
      <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 12, color: Colors.onSurface }}>{label}</Text>
      {/* Ligne 1 : somme des lettres */}
      <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: Colors.onSurfaceVariant, lineHeight: 18 }}>
        {letters.map((l) => `${l}=${LETTER_VALUES[l]}`).join(' + ')}{' '}={' '}{sum}
      </Text>
      {/* Lignes de réduction */}
      {steps.map((step, i) => (
        <Text
          key={i}
          style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: Colors.onSurfaceVariant, lineHeight: 18, paddingLeft: 8 }}
        >
          {'→ '}{i < steps.length - 1
            ? step
            : <Text>{steps[i].split(' = ')[0]}{' = '}<Text style={{ fontFamily: 'BeVietnamPro_700Bold', color: Colors.onSurface }}>{steps[i].split(' = ')[1]}</Text></Text>
          }
        </Text>
      ))}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    container:    { flex: 1, backgroundColor: C.background },
    header:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing[4], paddingVertical: Spacing[3], gap: 8, borderBottomWidth: 0.5, borderBottomColor: C.primaryContainer, backgroundColor: Colors.surfaceContainerLow },
    backBtn:      { justifyContent: 'center', minWidth: 70 },
    backBtnText:  { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.onSurface },
    headerTitle:  { flex: 1, fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography['2xl'], color: Colors.onSurface, textAlign: 'center' },
    helpBtn:      { padding: 4, minWidth: 70, alignItems: 'flex-end' },
    helpBtnText:  { fontSize: 20 },
    content:      { paddingHorizontal: Spacing[4], gap: 16, paddingTop: Spacing[2], paddingBottom: 40 },

    formCard: {
      backgroundColor: Colors.white, borderRadius: Radii.xl,
      padding: Spacing[4], gap: 6, ...Shadows.sm,
    },
    formLabel:    { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurface },
    optionalLabel:{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant },
    input: {
      borderWidth: 1.5, borderColor: Colors.outline,
      borderRadius: Radii.lg, paddingHorizontal: 14, paddingVertical: 10,
      fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: Colors.onSurface,
    },
    suggestionsRow: { marginTop: 6 },
    suggestionChip: {
      borderWidth: 1.5, borderRadius: Radii.full,
      paddingHorizontal: 12, paddingVertical: 5, marginRight: 8,
    },
    suggestionText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },

    summaryCard: {
      backgroundColor: Colors.white, borderRadius: Radii.xl,
      padding: Spacing[4], gap: 12, alignItems: 'center', ...Shadows.sm,
    },
    summaryTitle: { fontFamily: 'BeVietnamPro_800ExtraBold', fontSize: Typography['2xl'], color: Colors.onSurface },
    summaryBadges:{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },

    numberBadge: {
      borderWidth: 2, borderRadius: Radii.xl,
      paddingHorizontal: 16, paddingVertical: 8,
      alignItems: 'center', minWidth: 72,
    },
    numberBadgeNum:   { fontFamily: 'BeVietnamPro_800ExtraBold', fontSize: 28 },
    numberBadgeLabel: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, marginTop: 2 },

    calcDetailBtn:     { marginTop: 4 },
    calcDetailBtnText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },
    calcDetail:        { width: '100%', gap: 6, backgroundColor: Colors.background, borderRadius: Radii.lg, padding: 12 },
    calcRow:           { gap: 2 },
    calcRowLabel:      { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.xs, color: Colors.onSurface },
    calcRowValue:      { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant, lineHeight: 18 },

    profileCard: {
      backgroundColor: Colors.white, borderRadius: Radii.xl,
      padding: Spacing[4], gap: 12, borderLeftWidth: 4, ...Shadows.sm,
    },
    profileCardHeader:{ flexDirection: 'row', gap: 12, alignItems: 'center' },
    profileBigBadge:  { borderWidth: 2, borderRadius: 16, width: 60, height: 60, alignItems: 'center', justifyContent: 'center' },
    profileBigNum:    { fontFamily: 'BeVietnamPro_800ExtraBold', fontSize: 26 },
    profileCardTitle: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant },
    profileCardName:  { fontFamily: 'BeVietnamPro_800ExtraBold', fontSize: Typography.xl },
    keywordsRow:      { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    keywordChip:      { borderRadius: Radii.full, paddingHorizontal: 10, paddingVertical: 4 },
    keywordText:      { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs },
    profileDesc:      { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurface, lineHeight: 22 },

    lifePathExplainCard: {
      backgroundColor: Colors.white,
      borderRadius: Radii.xl,
      padding: Spacing[4],
      gap: 14,
      borderLeftWidth: 4,
      borderLeftColor: '#9b6bb5',
      ...Shadows.sm,
    },
    lifePathExplainTitle: {
      fontFamily: 'BeVietnamPro_800ExtraBold',
      fontSize: Typography.base,
      marginBottom: 2,
    },
    lifePathExplainRows:  { gap: 12 },
    lifePathExplainRow:   { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    lifePathExplainIcon:  { fontSize: 17, marginTop: 2 },
    lifePathExplainLabel: {
      fontFamily: 'BeVietnamPro_700Bold',
      fontSize: Typography.sm,
      color: Colors.onSurface,
      marginBottom: 3,
    },
    lifePathExplainBody: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.sm,
      color: Colors.onSurface,
      lineHeight: 20,
    },

    explainCard:   { borderRadius: Radii.xl, padding: Spacing[4], gap: 10 },
    explainTitle:  { fontFamily: 'BeVietnamPro_800ExtraBold', fontSize: Typography.base },
    explainRows:   { gap: 8 },
    explainRow:    { flexDirection: 'row', gap: 8 },
    explainNum:    { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: Colors.onSurface, width: 20 },
    explainText:   { flex: 1, fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurface, lineHeight: 20 },

    resetBtn: {
      borderWidth: 1.5, borderRadius: Radii.full,
      paddingVertical: 12, alignItems: 'center',
    },
    resetBtnText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },

    ctaGroup: { gap: Spacing[3] },
    contactsBtn: {
      borderRadius: Radii.xl, paddingVertical: 14, paddingHorizontal: 18,
      alignItems: 'center', ...Shadows.sm,
    },
    contactsBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: Colors.white, textAlign: 'center' },
    compatBtn: {
      borderRadius: Radii.full, paddingVertical: 13,
      alignItems: 'center',
      borderWidth: 1.5,
      backgroundColor: 'transparent',
    },
    compatBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base },

    // Modal aide
    modalOverlay:  { flex: 1, backgroundColor: '#0006', justifyContent: 'flex-end' },
    modalContent:  { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: Spacing[5], maxHeight: '80%' },
    modalHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    modalTitle:    { fontFamily: 'BeVietnamPro_800ExtraBold', fontSize: Typography.lg, color: Colors.onSurface, flex: 1, marginRight: 8 },
    modalClose:    { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },
    modalSection:  { marginBottom: 14 },
    modalSectionTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, marginBottom: 4 },
    modalSectionBody:  { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurface, lineHeight: 20 },
  });
}
