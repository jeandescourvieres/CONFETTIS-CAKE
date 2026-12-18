import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, Alert, Image, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../../src/services/supabase';
import { Colors, Typography, Spacing, Radii } from '../../../src/constants/theme';
import i18n from '../../../src/i18n';
import { useColors } from '../../../src/hooks/useColors';
import { BackHeader } from '../../../src/components/ui/BackHeader';
import { useTranslation } from 'react-i18next';
import { MODE_IMAGES } from '../../../src/constants/modeImages';
import { useAuthStore } from '../../../src/stores/authStore';
import { OCCASION_IMAGES } from '../../../src/constants/occasionImages';


const OCCASIONS = [
  { key: 'birthday',      emoji: '🎂', color: '#E91E63', bg: '#FCE4EC' },
  { key: 'nameday',       emoji: '🌸', color: '#9C27B0', bg: '#F3E5F5' },
  { key: 'valentines',    emoji: '💕', color: '#E91E63', bg: '#FCE4EC' },
  { key: 'wedding',       emoji: '💍', color: '#9C27B0', bg: '#EDE7F6' },
  { key: 'birth',         emoji: '👶', color: '#2196F3', bg: '#E3F2FD' },
  { key: 'graduation',    emoji: '🎓', color: '#FF9800', bg: '#FFF3E0' },
  { key: 'mothersday',    emoji: '💐', color: '#E91E63', bg: '#FCE4EC' },
  { key: 'fathersday',    emoji: '👔', color: '#1565C0', bg: '#E3F2FD' },
  { key: 'christmas',     emoji: '🎄', color: '#388E3C', bg: '#E8F5E9' },
  { key: 'newyear',       emoji: '🎆', color: '#F57F17', bg: '#FFFDE7' },
  { key: 'support',       emoji: '🤗', color: '#0288D1', bg: '#E1F5FE' },
  { key: 'thanks',        emoji: '🙏', color: '#558B2F', bg: '#F1F8E9' },
  { key: 'birthday_late', emoji: '⏰', color: '#795548', bg: '#EFEBE9' },
  { key: 'courage',       emoji: '🍀', color: '#E65100', bg: '#FBE9E7' },
  { key: 'weekend',       emoji: '😎', color: '#F9A825', bg: '#FFFDE7' },
  { key: 'universal',     emoji: '🌟', color: '#6A1B9A', bg: '#F3E5F5' },
];

export default function CardsOccasionScreen() {
  const { width: winW } = useWindowDimensions();
  const { t } = useTranslation();
  const C = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ occasion?: string; contactName?: string; contactId?: string; morse?: string }>();
  const isMorse = params.morse === '1';
  const [loading, setLoading] = useState<string | null>(null);
  const isPremium = useAuthStore((st) => st.profile?.plan === 'premium');
  const styles = useMemo(() => makeStyles(C), [C]);

  const handleOccasion = useCallback(async (occasionKey: string) => {
    setLoading(occasionKey);
    try {
      const { data, error } = await supabase
        .from('card_templates')
        .select('id')
        .eq('occasion', occasionKey)
        .eq('active', true)
        .order('sort_order')
        .limit(1)
        .maybeSingle() as { data: { id: string } | null; error: unknown };
      if (error) throw error;

      let templateId = data?.id ?? null;

      if (!templateId) {
        // Aucun template pour cette occasion — on retombe sur un template universel
        const { data: fallback, error: fallbackError } = await supabase
          .from('card_templates')
          .select('id')
          .eq('active', true)
          .order('sort_order')
          .limit(1)
          .maybeSingle() as { data: { id: string } | null; error: unknown };
        if (fallbackError) throw fallbackError;
        templateId = fallback?.id ?? null;
      }

      if (templateId) {
        router.push({
          pathname: '/(app)/cards/[id]',
          params: {
            id: templateId,
            contactName: params.contactName ?? '',
            contactId:   params.contactId   ?? '',
            ...(isMorse ? { morse: '1' } : {}),
          },
        } as never);
      } else {
        Alert.alert(t('cardsIndex.errOops'), t('cardsIndex.errNoCard'));
      }
    } catch {
      Alert.alert(t('common.error'), t('cardsIndex.errLoad'));
    } finally {
      setLoading(null);
    }
  }, [router, params, isMorse]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BackHeader title={isMorse ? t('home.tileMorseTitle') : t('cardsIndex.title')} />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Intro */}
        <View style={{ gap: 12 }}>
          <Image source={isMorse ? MODE_IMAGES.tileMorse : MODE_IMAGES.tileFestive} style={{ width: '100%', height: Math.round((Math.min(winW, 700) - 32) * 2 / 3), borderRadius: 18 }} resizeMode="contain" />
          <View style={{ backgroundColor: '#BE185D', borderRadius: 18, borderWidth: 3, borderColor: '#F9A8D4', paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14, shadowColor: '#BE185D', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}>
            <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 34 }}>{isMorse ? '🔐' : '🎉'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#FFFFFF', lineHeight: 26 }}>
                {isMorse ? t('cardsIndex.morseHeroTitle') : t('cardsIndex.introTitle')}
              </Text>
              {isMorse && (
                <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.base, color: '#FFFFFF', lineHeight: 22, marginTop: 4 }}>
                  {t('cardsIndex.morseHeroSub')}
                </Text>
              )}
            </View>
          </View>
          <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
              {isMorse ? t('cardsIndex.morseIntro') : t('cardsIndex.introText')}
            </Text>
          </View>
          {i18n.language === 'fr' ? (
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 14, color: Colors.onSurfaceVariant, lineHeight: 22 }}>
              {isMorse ? t('cardsIndex.morseIntroMore') : t('cardsIndex.introTextMore')}
            </Text>
          ) : null}
          {!isPremium && (
            <View style={{ alignSelf: 'center', backgroundColor: '#F3E8FF', borderRadius: 999, borderWidth: 1.5, borderColor: '#C084FC', paddingVertical: 8, paddingHorizontal: 16 }}>
              <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#6B21A8', textAlign: 'center' }}>
                {isMorse ? t('cardsIndex.quotaMorse') : t('cardsIndex.quotaFestif')}
              </Text>
            </View>
          )}
        </View>

        {/* Explication hero */}
        <LinearGradient
          colors={['#7C3AED', '#9b6bb5', '#c084fc']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.infoCard}
        >
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: '#fff', marginBottom: 6 }}>
            {t('cardsIndex.howTitle')}
          </Text>
          <View style={{ gap: 10 }}>
            {[
              { n: '1', emoji: '🎯', text: t('cardsIndex.step1') },
              { n: '2', emoji: '✍️', text: t('cardsIndex.step2') },
              { n: '3', emoji: '📲', text: t('cardsIndex.step3') },
            ].map((step) => (
              <View key={step.n} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 12, color: '#fff' }}>{step.n}</Text>
                </View>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                  <Text style={{ fontSize: 16 }}>{step.emoji}</Text>
                  <Text style={{ flex: 1, fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.92)', lineHeight: 19 }}>{step.text}</Text>
                </View>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            {[
              ['🎉', t('cardsIndex.chipAnimation')],
              ['🎵', t('cardsIndex.chipMusic')],
              ['💌', t('cardsIndex.chipMessage')],
              ['📲', t('cardsIndex.chipLink')],
            ].map(([emoji, label]) => (
              <View key={label} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: Radii.lg, paddingVertical: 8, alignItems: 'center', gap: 3 }}>
                <Text style={{ fontSize: 16 }}>{emoji}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 9, color: '#fff', textAlign: 'center' }}>{label}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        <Text style={styles.sectionTitle}>{params.contactName ? t('cardsIndex.sectionOccasionNamed', { name: params.contactName }) : t('cardsIndex.sectionOccasion')}</Text>

        <View style={styles.grid}>
          {OCCASIONS.map((occ) => (
            <TouchableOpacity
              key={occ.key}
              style={[styles.tile, { backgroundColor: occ.bg, borderColor: occ.color + '40' }]}
              onPress={() => handleOccasion(occ.key)}
              activeOpacity={0.8}
              disabled={!!loading}
            >
              {loading === occ.key ? (
                <ActivityIndicator size="small" color={occ.color} />
              ) : OCCASION_IMAGES[occ.key] ? (
                <Image source={OCCASION_IMAGES[occ.key]} style={{ width: '100%', height: 52, borderRadius: 10 }} resizeMode="cover" />
              ) : (
                <Text style={styles.tileEmoji}>{occ.emoji}</Text>
              )}
              <Text style={[styles.tileLabel, { color: occ.color }]}>{t(`cardsIndex.occasions.${occ.key}`)}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    content:   { padding: Spacing[4], gap: Spacing[4], paddingBottom: 80 },
    infoCard:  { borderRadius: Radii.xl, padding: Spacing[4], gap: 12, shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 14, elevation: 8 },
    infoTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.base },
    infoText:  { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, lineHeight: 20 },
    sectionTitle: {
      fontFamily: 'PlusJakartaSans_800ExtraBold',
      fontSize: Typography['2xl'],
      color: Colors.onSurface,
      marginTop: Spacing[2],
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    tile: {
      width: '30%',
      borderRadius: Radii.lg,
      borderWidth: 1.5,
      paddingVertical: Spacing[3],
      paddingHorizontal: Spacing[2],
      alignItems: 'center',
      gap: 5,
      minHeight: 72,
      justifyContent: 'center',
    },
    tileEmoji: { fontSize: 24 },
    tileLabel: {
      fontFamily: 'BeVietnamPro_600SemiBold',
      fontSize: Typography.xs,
      textAlign: 'center',
      lineHeight: 14,
    },
  });
}
