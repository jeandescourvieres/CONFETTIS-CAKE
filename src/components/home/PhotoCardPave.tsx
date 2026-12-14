import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors, Radii, Spacing, Typography } from '../../constants/theme';

/** Pavé d'accès à la Carte photo IA, affiché sur l'accueil (même style que le pavé Carte IA personnalisée). */
export function PhotoCardPave() {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      onPress={() => router.push('/(app)/photo-card' as never)}
      activeOpacity={0.85}
      style={{ marginTop: 12, marginHorizontal: 16, backgroundColor: '#FFFFFF', borderRadius: Radii.xl, borderWidth: 3, borderColor: '#7C3AED', padding: Spacing[4], gap: 10 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={{ fontSize: 28 }}>📸</Text>
        <Text style={{ flex: 1, fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#7C3AED' }}>{t('photoCardPave.title')}</Text>
      </View>
      <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 20 }}>
        {t('photoCardPave.sub')}
      </Text>

      {/* Avant / après : photo réelle → carte transformée par l'IA */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Image source={require('../../../assets/photo-card/avant.jpg')} style={{ height: 230, aspectRatio: 308 / 391, borderRadius: 14 }} resizeMode="cover" />
          <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurfaceVariant }}>{t('photoCardPave.before')}</Text>
        </View>
        <Text style={{ fontSize: 26, color: '#7C3AED' }}>➜</Text>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Image source={require('../../../assets/photo-card/apres.jpg')} style={{ height: 230, aspectRatio: 450 / 1000, borderRadius: 14 }} resizeMode="cover" />
          <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#7C3AED' }}>{t('photoCardPave.after')}</Text>
        </View>
      </View>

      <View style={{ alignSelf: 'flex-start', backgroundColor: '#7C3AED', borderRadius: Radii.full, paddingVertical: 10, paddingHorizontal: 18 }}>
        <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#FFFFFF' }}>{t('photoCardPave.btn')}</Text>
      </View>
    </TouchableOpacity>
  );
}
