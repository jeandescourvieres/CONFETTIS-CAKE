// ═════════════════════════════════════════════════
//  Confettis & Cake — Attente amusante (génération d'image par l'IA)
//  Voile plein écran posé PAR-DESSUS l'écran courant (pas une <Modal>, pour pouvoir
//  être utilisé à l'intérieur d'une Modal sans conflit sur iOS).
//  Un emoji s'anime, des phrases drôles défilent, un compteur de secondes tourne.
// ═════════════════════════════════════════════════

import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, Typography, Spacing, Radii } from '../../constants/theme';

const EMOJIS = ['🖌️', '🪄', '🎨', '✨'];
const PHRASE_COUNT = 8;
const PHRASE_EVERY_S = 4;

export function FunLoadingOverlay({ visible }: { visible: boolean }) {
  const { t } = useTranslation();
  const [elapsed, setElapsed] = useState(0);
  const bounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) { setElapsed(0); return; }
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, bounce]);

  if (!visible) return null;

  const phraseIndex = Math.floor(elapsed / PHRASE_EVERY_S) % PHRASE_COUNT;
  const emoji = EMOJIS[Math.floor(elapsed / PHRASE_EVERY_S) % EMOJIS.length];
  const translateY = bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -14] });
  const rotate = bounce.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '8deg'] });

  return (
    <View style={styles.overlay} pointerEvents="auto">
      <View style={styles.card}>
        <Animated.Text style={[styles.emoji, { transform: [{ translateY }, { rotate }] }]}>{emoji}</Animated.Text>
        <Text style={styles.phrase}>{t(`funLoading.phrase${phraseIndex + 1}`)}</Text>
        <Text style={styles.hint}>{t('funLoading.patience')}</Text>
        <Text style={styles.timer}>{t('funLoading.elapsed', { s: elapsed })}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(31,17,71,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing[6],
    zIndex: 50,
    elevation: 50,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    paddingVertical: Spacing[6],
    paddingHorizontal: Spacing[5],
    alignItems: 'center',
    gap: 10,
  },
  emoji: { fontSize: 64, marginBottom: 4 },
  phrase: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#4C1D95', textAlign: 'center', lineHeight: 26 },
  hint: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, textAlign: 'center' },
  timer: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: '#7C3AED' },
});
