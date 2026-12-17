// ═══════════════════════════════════════════════════════════════
//  Confettis & Cake — Explorer les noms de famille (Phase 4)
// ═══════════════════════════════════════════════════════════════

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Share,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { supabase } from '../../../src/services/supabase';
import { Colors, Typography, Spacing, Radii } from '../../../src/constants/theme';
import { useColors } from '../../../src/hooks/useColors';
import { calcNumerology, getNumerologyProfile } from '../../../src/utils/numerology';
import { FeatureIntroCard } from '../../../src/components/ui/FeatureIntroCard';
import { useTranslation } from 'react-i18next';

const SUGGESTIONS = ['Martin', 'Dupont', 'Bernard', 'Moreau', 'Petit', 'Durand', 'Leroy', 'Simon'];

function withTimeout<T>(promise: Promise<T>, ms = 12000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), ms)
    ),
  ]);
}

export default function ExploreNoms() {
  const router = useRouter();
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);

  const { t } = useTranslation();

  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [meaning, setMeaning] = useState<string | null>(null);
  const [currentName, setCurrentName] = useState<string | null>(null);
  const [helpVisible, setHelpVisible] = useState(false);
  const [numHelpVisible, setNumHelpVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    setCurrentName(trimmed);
    setMeaning(null);
    setError(null);
    setIsLoading(true);

    try {
      const { data } = await withTimeout(supabase.functions.invoke('name-meaning', {
        body: { name: trimmed, type: 'nom de famille' },
      }));
      setMeaning(data?.meaning ?? t('exploreNoms.meaningNotFound'));
    } catch (e: any) {
      if (e?.message === 'timeout') {
        setError(t('exploreNoms.errorTimeout'));
      } else {
        setError(t('exploreNoms.errorGeneric'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async () => {
    if (!currentName || !meaning) return;
    const numProfile = getNumerologyProfile(calcNumerology(currentName));
    const text = t('exploreNoms.shareMsg', { name: currentName, meaning, number: numProfile.number, numName: numProfile.name, keywords: numProfile.keywords.join(' · ') });
    await Share.share({ message: text });
  };

  const numProfile = currentName ? getNumerologyProfile(calcNumerology(currentName)) : null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>

        {/* Topbar */}
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
            <Text style={[styles.backLinkText, { color: Colors.onSurface }]}>{t('exploreNoms.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t('exploreNoms.title')}</Text>
          <TouchableOpacity onPress={() => setHelpVisible(true)} style={styles.helpBtn}>
            <Text style={styles.helpBtnText}>ℹ️</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* Intro */}
          <FeatureIntroCard
            introText={t('exploreNoms.introText')}
            modeEmploiLines={t('exploreNoms.modeEmploiLines', { returnObjects: true }) as string[]}
          />

          {/* Barre de recherche */}
          <View style={styles.searchBar}>
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder={t('exploreNoms.placeholder')}
              placeholderTextColor={Colors.outlineVariant}
              autoCapitalize="words"
              returnKeyType="search"
              onSubmitEditing={() => handleSearch(query)}
            />
            <TouchableOpacity
              style={[styles.searchBtn, { backgroundColor: C.primary }]}
              onPress={() => handleSearch(query)}
              disabled={isLoading || !query.trim()}
              activeOpacity={0.85}
            >
              {isLoading
                ? <ActivityIndicator size="small" color={Colors.white} />
                : <Text style={styles.searchBtnText}>{t('exploreNoms.searchBtn')}</Text>}
            </TouchableOpacity>
          </View>

          {/* Suggestions */}
          {!currentName && (
            <>
              <Text style={styles.suggestionsLabel}>{t('exploreNoms.suggestionsLabel')}</Text>
              <View style={styles.suggestionsRow}>
                {SUGGESTIONS.map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.suggestionChip, { borderColor: C.primaryContainer }]}
                    onPress={() => handleSearch(s)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.suggestionText, { color: C.primary }]}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {/* Erreur */}
          {error && (
            <View style={styles.errorCard}>
              <Text style={styles.errorText}>⚠️ {error}</Text>
            </View>
          )}

          {/* Résultat */}
          {currentName && !isLoading && meaning && (
            <>
              {/* En-tête */}
              <View style={[styles.nameHeader, { backgroundColor: C.primaryContainer }]}>
                <Text style={[styles.nameHeaderText, { color: C.primary }]}>{currentName}</Text>
                <TouchableOpacity onPress={handleShare} style={[styles.shareBtn, { borderColor: C.primary }]}>
                  <Text style={[styles.shareBtnText, { color: C.primary }]}>{t('exploreNoms.shareBtn')}</Text>
                </TouchableOpacity>
              </View>

              {/* Étymologie & histoire */}
              <View style={styles.meaningCard}>
                <Text style={styles.meaningTitle}>{t('exploreNoms.etymologyTitle')}</Text>
                <Text style={styles.meaningText}>{meaning}</Text>
              </View>

              {/* Numérologie — intro */}
              {numProfile && (
                <FeatureIntroCard
                  introText={t('exploreNoms.numIntroText')}
                  modeEmploiLines={t('exploreNoms.numModeEmploiLines', { returnObjects: true }) as string[]}
                  accentColor={numProfile.color}
                />
              )}

              {/* Numérologie */}
              {numProfile && (
                <View style={[styles.numCard, { borderLeftColor: numProfile.color }]}>
                  <View style={styles.numTitleRow}>
                    <Text style={styles.numTitle}>{t('exploreNoms.numCardTitle')}</Text>
                    <TouchableOpacity onPress={() => setNumHelpVisible(true)} style={styles.numHelpBtn}>
                      <Text style={styles.numHelpBtnText}>ℹ️</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.numHeader}>
                    <View style={[styles.numCircle, { backgroundColor: numProfile.color }]}>
                      <Text style={styles.numCircleText}>{numProfile.number}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.numName, { color: numProfile.color }]}>{numProfile.name}</Text>
                      <View style={[styles.numColorPill, { backgroundColor: numProfile.color + '20', borderColor: numProfile.color + '60' }]}>
                        <Text style={[styles.numColorPillText, { color: numProfile.color }]}>{numProfile.colorName}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.numKeywords}>
                    {numProfile.keywords.map((k) => (
                      <View key={k} style={[styles.numKwPill, { borderColor: numProfile.color + '60' }]}>
                        <Text style={[styles.numKwText, { color: numProfile.color }]}>{k}</Text>
                      </View>
                    ))}
                  </View>
                  <Text style={styles.numDesc}>{numProfile.description}</Text>
                  <Text style={styles.numNote}>
                    {t('exploreNoms.numNote')}
                  </Text>
                </View>
              )}

              {/* Partage de carte — intro */}
              <FeatureIntroCard
                introText={t('exploreNoms.shareIntroText')}
                modeEmploiLines={t('exploreNoms.shareModeEmploiLines', { returnObjects: true }) as string[]}
              />

              {/* Nouveau nom */}
              <TouchableOpacity
                style={[styles.newSearchBtn, { borderColor: C.primary }]}
                onPress={() => { setCurrentName(null); setMeaning(null); setQuery(''); setError(null); }}
              >
                <Text style={[styles.newSearchText, { color: C.primary }]}>{t('exploreNoms.newSearchBtn')}</Text>
              </TouchableOpacity>
            </>
          )}

          {isLoading && (
            <View style={styles.loadingCard}>
              <ActivityIndicator color={C.primary} size="large" />
              <Text style={styles.loadingText}>{t('exploreNoms.loadingText')}</Text>
            </View>
          )}

          {/* Voir aussi — Explorer les prénoms */}
          <TouchableOpacity
            style={[styles.seeAlsoBtn, { borderColor: C.primaryContainer, backgroundColor: C.primaryContainer }]}
            activeOpacity={0.8}
            onPress={() => router.push('/(app)/explore/prenoms' as never)}
          >
            <Text style={[styles.seeAlsoText, { color: C.primary }]}>{t('exploreNoms.seeAlsoBtn')}</Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal aide — Numérologie */}
      <Modal visible={numHelpVisible} transparent animationType="fade" onRequestClose={() => setNumHelpVisible(false)}>
        <TouchableOpacity style={styles.helpModalOverlay} activeOpacity={1} onPress={() => setNumHelpVisible(false)}>
          <View style={styles.helpModalCard}>
            <View style={styles.helpModalHeader}>
              <Text style={styles.helpModalTitle}>{t('exploreNoms.numHelpTitle')}</Text>
              <TouchableOpacity onPress={() => setNumHelpVisible(false)}><Text style={styles.helpModalClose}>{t('exploreNoms.helpClose')}</Text></TouchableOpacity>
            </View>
            {(t('exploreNoms.numHelpItems', { returnObjects: true }) as Array<{ title: string; body: string }>).map((s) => (
              <View key={s.title} style={styles.helpModalSection}>
                <Text style={styles.helpModalSectionTitle}>{s.title}</Text>
                <Text style={styles.helpModalSectionBody}>{s.body}</Text>
              </View>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal aide */}
      <Modal visible={helpVisible} transparent animationType="fade" onRequestClose={() => setHelpVisible(false)}>
        <TouchableOpacity
          style={styles.helpModalOverlay}
          activeOpacity={1}
          onPress={() => setHelpVisible(false)}
        >
          <View style={styles.helpModalCard}>
            <View style={styles.helpModalHeader}>
              <Text style={styles.helpModalTitle}>{t('exploreNoms.helpTitle')}</Text>
              <TouchableOpacity onPress={() => setHelpVisible(false)}>
                <Text style={styles.helpModalClose}>{t('exploreNoms.helpClose')}</Text>
              </TouchableOpacity>
            </View>
            {(t('exploreNoms.helpItems', { returnObjects: true }) as Array<{ title: string; body: string }>).map((s) => (
              <View key={s.title} style={styles.helpModalSection}>
                <Text style={styles.helpModalSectionTitle}>{s.title}</Text>
                <Text style={styles.helpModalSectionBody}>{s.body}</Text>
              </View>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },

  topbar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing[4], paddingVertical: 12,
    borderBottomWidth: 0.5, borderBottomColor: C.primaryContainer,
    backgroundColor: Colors.surfaceContainerLow,
  },
  backLink: { justifyContent: 'center', minWidth: 70 },
  backLinkText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },
  topbarTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography['2xl'], color: Colors.onSurface, flex: 1, textAlign: 'center' },
  helpBtn: { marginLeft: 34, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: C.primaryContainer },
  helpBtnText: { fontSize: 18 },

  content: { padding: Spacing[4], gap: Spacing[3] },

  introCard: {
    borderLeftWidth: 3, backgroundColor: C.primaryContainer,
    borderRadius: Radii.md, padding: 12,
  },
  introText: {
    fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm,
    color: Colors.onSurface, lineHeight: 20,
  },

  searchBar: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchInput: {
    flex: 1, height: 48, backgroundColor: Colors.white,
    borderRadius: Radii.lg, borderWidth: 1.5, borderColor: Colors.outlineVariant,
    paddingHorizontal: 14, fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base, color: Colors.onSurface,
  },
  searchBtn: {
    height: 48, paddingHorizontal: 16, borderRadius: Radii.lg,
    alignItems: 'center', justifyContent: 'center',
  },
  searchBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: Colors.white },

  suggestionsLabel: {
    fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.xs,
    textTransform: 'uppercase', letterSpacing: 1, color: Colors.onSurfaceVariant,
  },
  suggestionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  suggestionChip: {
    paddingVertical: 6, paddingHorizontal: 14,
    borderRadius: Radii.full, borderWidth: 1,
    backgroundColor: Colors.white,
  },
  suggestionText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },

  errorCard: {
    backgroundColor: '#FFE4E4', borderRadius: Radii.md, padding: 14,
    borderWidth: 0.5, borderColor: Colors.error,
  },
  errorText: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.error },

  nameHeader: {
    borderRadius: Radii.xl, padding: 20,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  nameHeaderText: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 32 },
  shareBtn: {
    paddingVertical: 7, paddingHorizontal: 14,
    borderRadius: Radii.full, borderWidth: 1.5,
  },
  shareBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm },

  meaningCard: {
    backgroundColor: Colors.white, borderRadius: Radii.lg,
    padding: Spacing[4], borderWidth: 0.5, borderColor: C.primaryContainer,
  },
  meaningTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl,
    color: Colors.onSurface, marginBottom: 10,
  },
  meaningText: {
    fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md,
    color: Colors.onSurface, lineHeight: 24,
  },

  numCard: {
    backgroundColor: Colors.white, borderRadius: Radii.lg,
    padding: Spacing[4], borderLeftWidth: 4,
    borderWidth: 0.5, borderColor: C.primaryContainer,
    gap: 12,
  },
  numTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  numTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: Colors.onSurface },
  numHelpBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: C.primaryContainer },
  numHelpBtnText: { fontSize: 16 },
  numHeader: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  numCircle: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center',
  },
  numCircleText: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 24, color: '#fff' },
  numName: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl },
  numColorPill: {
    paddingVertical: 3, paddingHorizontal: 10,
    borderRadius: Radii.full, borderWidth: 1,
    alignSelf: 'flex-start', marginTop: 4,
  },
  numColorPillText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.xs },
  numKeywords: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  numKwPill: {
    paddingVertical: 4, paddingHorizontal: 10,
    borderRadius: Radii.full, borderWidth: 1,
    backgroundColor: Colors.white,
  },
  numKwText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs },
  numDesc: {
    fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md,
    color: Colors.onSurface, lineHeight: 22,
  },
  numNote: {
    fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs,
    color: Colors.onSurfaceVariant, fontStyle: 'italic', lineHeight: 18,
  },

  newSearchBtn: {
    paddingVertical: 13, borderRadius: Radii.full,
    borderWidth: 1.5, alignItems: 'center',
  },
  newSearchText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md },

  seeAlsoBtn: {
    borderRadius: Radii.md, borderWidth: 1, padding: 12, alignItems: 'center',
  },
  seeAlsoText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },

  loadingCard: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: Spacing[8], gap: 16,
  },
  loadingText: {
    fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md,
    color: Colors.onSurfaceVariant,
  },

  helpModalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center', justifyContent: 'center', padding: 20,
  },
  helpModalCard: {
    width: '100%', maxHeight: '80%',
    backgroundColor: Colors.white, borderRadius: Radii.xl,
    padding: 20, gap: 16,
  },
  helpModalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
  },
  helpModalTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography['2xl'],
    color: Colors.onSurface, flex: 1, marginRight: 8,
  },
  helpModalClose: {
    fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: C.primary,
  },
  helpModalSection: { gap: 4 },
  helpModalSectionTitle: {
    fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: C.primary,
  },
  helpModalSectionBody: {
    fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm,
    color: Colors.onSurfaceVariant, lineHeight: 20,
  },
  shareIntroCard: {
    backgroundColor: Colors.white,
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 12,
  },
  shareIntroText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurface,
    lineHeight: 20,
  },
  });
}
