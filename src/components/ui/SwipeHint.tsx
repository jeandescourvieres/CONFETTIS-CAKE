// ═════════════════════════════════════════════════
//  Confettis & Cake — Indicateur « fais glisser » sous un carrousel horizontal
//  Une main qui va et vient entre deux flèches, pour montrer qu'on peut faire défiler.
// ═════════════════════════════════════════════════

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { Typography, Spacing, Radii } from '../../constants/theme';

export function SwipeHint({ label, color = '#7C3AED' }: { label: string; color?: string }) {
  const x = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(x, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(x, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [x]);

  const translateX = x.interpolate({ inputRange: [0, 1], outputRange: [-14, 14] });

  return (
    <View style={[styles.pill, { borderColor: color, backgroundColor: color + '14' }]}>
      <Text style={[styles.arrow, { color }]}>◀</Text>
      <Animated.Text style={[styles.hand, { transform: [{ translateX }] }]}>👆</Animated.Text>
      <Text style={[styles.arrow, { color }]}>▶</Text>
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: Spacing[3],
    borderRadius: Radii.full,
    borderWidth: 1.5,
  },
  arrow: { fontSize: 14 },
  hand: { fontSize: 24 },
  label: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm },
});
