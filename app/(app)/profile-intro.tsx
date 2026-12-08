import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useColors } from '../../src/hooks/useColors';
import { Typography, Spacing, Radii } from '../../src/constants/theme';

export default function ProfileIntroScreen() {
  const C = useColors();
  const router = useRouter();
  const { t } = useTranslation();
  const s = makeStyles(C);

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.topbar}>
        <TouchableOpacity onPress={() => router.replace('/(app)' as never)} style={s.backBtn} activeOpacity={0.8}>
          <Text style={s.back}>‹ {t('common.back')}</Text>
        </TouchableOpacity>
        <View style={{ width: 70 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 60, gap: 16 }}>
        <Text style={s.title}>{t('profileIntro.title')}</Text>
        <Text style={s.intro}>{t('profileIntro.intro')}</Text>

        <View style={s.card}>
          <Text style={s.cardTitle}>{t('profileIntro.whatTitle')}</Text>
          {(['w1', 'w2', 'w3', 'w4'] as const).map((k) => (
            <Text key={k} style={s.line}>{t(`profileIntro.${k}`)}</Text>
          ))}
        </View>

        <TouchableOpacity style={s.cta} onPress={() => router.replace('/(app)/profile' as never)} activeOpacity={0.85}>
          <Text style={s.ctaText}>{t('profileIntro.cta')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.background },
    topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[4], paddingVertical: 12 },
    backBtn: { backgroundColor: '#7C3AED', borderRadius: 999, paddingVertical: 10, paddingHorizontal: 18 },
    back: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#fff' },
    title: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography['2xl'], color: C.primary, textAlign: 'center' },
    intro: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: C.onSurface, lineHeight: 24, textAlign: 'center' },
    card: { backgroundColor: '#EDE9FE', borderRadius: Radii.xl, padding: Spacing[4], borderWidth: 3, borderColor: '#7C3AED', gap: 12 },
    cardTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#5B21B6' },
    line: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: '#1F1147', lineHeight: 23 },
    cta: { backgroundColor: C.primary, borderRadius: Radii.full, paddingVertical: 16, alignItems: 'center' },
    ctaText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.lg, color: '#fff' },
  });
}
