import React from 'react';
import { Dimensions, Image, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors, Radii, Spacing, Typography } from '../../constants/theme';
import { useAuthStore } from '../../stores/authStore';

// Largeur disponible pour les 2 images : écran moins marges, bordure, padding, flèche et espaces
const PAIR_W = Dimensions.get('window').width - 32 - 6 - 32 - 26 - 20 - 8 - 40;

/** Pavé d'accès à la Carte photo IA, affiché sur l'accueil (même style que le pavé Carte IA personnalisée). */
export function PhotoCardPave() {
  const router = useRouter();
  const { t } = useTranslation();
  // Fonction Premium : un compte gratuit voit le pavé, mais il mène à l'abonnement
  const locked = useAuthStore((st) => st.profile?.plan !== 'premium');
  return (
    <TouchableOpacity
      onPress={() => router.push((locked ? '/(app)/profile/premium' : '/(app)/photo-card') as never)}
      activeOpacity={0.85}
      style={{ marginTop: 12, marginHorizontal: 16, backgroundColor: '#FFFFFF', borderRadius: Radii.xl, borderWidth: 3, borderColor: '#7C3AED', padding: Spacing[4], gap: 10, overflow: 'hidden' }}
    >
      {/* Bandeau « Nouveau ! » en travers du coin haut droit */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 20, right: -46, width: 170, paddingVertical: 5, backgroundColor: '#DC2626', transform: [{ rotate: '40deg' }], alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 4 }}>
        <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.base, color: '#FFFFFF', letterSpacing: 0.5 }}>{t('photoCardPave.new')}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 44 }}>
        <Text style={{ fontSize: 28 }}>📸</Text>
        <Text style={{ flex: 1, fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#7C3AED' }}>{t('photoCardPave.title')}</Text>
      </View>
      <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 20 }}>
        {t('photoCardPave.sub')}
      </Text>

      {/* Avant / après : photo réelle → carte transformée par l'IA */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%' }}>
        <View style={{ alignItems: 'center', gap: 4, flexShrink: 1, minWidth: 0 }}>
          <Image source={require('../../../assets/photo-card/avant.jpg')} style={{ width: PAIR_W * 0.22, aspectRatio: 308 / 391, borderRadius: 12 }} resizeMode="cover" />
          <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurfaceVariant }}>{t('photoCardPave.before')}</Text>
        </View>
        <Text style={{ fontSize: 26, color: '#7C3AED' }}>➜</Text>
        <View style={{ alignItems: 'center', gap: 4, flexShrink: 1, minWidth: 0 }}>
          <Image source={require('../../../assets/photo-card/apres-new.png')} style={{ width: PAIR_W * 0.45, aspectRatio: 450 / 544, borderRadius: 16 }} resizeMode="cover" />
          <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#7C3AED' }}>{t('photoCardPave.after')}</Text>
        </View>
      </View>

      {locked ? (
        <View style={{ alignSelf: 'center', backgroundColor: '#F59E0B', borderRadius: Radii.full, borderWidth: 2, borderColor: '#B45309', paddingVertical: 12, paddingHorizontal: 22, shadowColor: '#B45309', shadowOpacity: 0.4, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 5 }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#1F1147', textAlign: 'center' }}>{t('photoCardPave.premiumOnly')}</Text>
        </View>
      ) : (
        <View style={{ alignSelf: 'center', backgroundColor: '#7C3AED', borderRadius: Radii.full, paddingVertical: 10, paddingHorizontal: 18 }}>
          <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#FFFFFF' }}>{t('photoCardPave.btn')}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
