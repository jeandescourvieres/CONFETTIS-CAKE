import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors, Radii, Spacing, Typography } from '../../constants/theme';

/** Pavé d'accès à la Carte IA personnalisée (assistant en 5 étapes), affiché sur l'accueil. */
export function AiCardPave() {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      onPress={() => router.push('/(app)/cards/ai-create' as never)}
      activeOpacity={0.85}
      style={{ marginTop: 12, marginHorizontal: 16, backgroundColor: '#FFFFFF', borderRadius: Radii.xl, borderWidth: 3, borderColor: '#7C3AED', padding: Spacing[4], gap: 10 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={{ fontSize: 28 }}>🎨</Text>
        <Text style={{ flex: 1, fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#7C3AED' }}>{t('aiCards.title')}</Text>
      </View>
      <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 20 }}>
        {t('cardsIndex.aiCardSub')}
      </Text>
      <View style={{ alignSelf: 'flex-start', backgroundColor: '#7C3AED', borderRadius: Radii.full, paddingVertical: 10, paddingHorizontal: 18 }}>
        <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#FFFFFF' }}>{t('cardsIndex.aiCardBtn')}</Text>
      </View>
    </TouchableOpacity>
  );
}
