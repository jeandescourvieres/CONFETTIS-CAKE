import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Animated, Easing, StyleSheet, type TextStyle, type StyleProp } from 'react-native';

// Saison de Noël : du 1er décembre au 5 janvier inclus
export function isChristmasSeason(d: Date = new Date()): boolean {
  const m = d.getMonth();
  return m === 11 || (m === 0 && d.getDate() <= 5);
}

// ── Bonnet de Noël dessiné en Views ───────────────────────────
function SantaHat() {
  return (
    <View style={{ width: 40, height: 34, transform: [{ rotate: '-16deg' }] }}>
      <View style={{ position: 'absolute', left: 3, top: 6, width: 0, height: 0, borderLeftWidth: 17, borderRightWidth: 17, borderBottomWidth: 24, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#DC2626' }} />
      <View style={{ position: 'absolute', left: 0, top: 26, width: 40, height: 9, borderRadius: 5, backgroundColor: '#FFFFFF' }} />
      <View style={{ position: 'absolute', left: 17, top: 0, width: 11, height: 11, borderRadius: 6, backgroundColor: '#FFFFFF' }} />
    </View>
  );
}

// ── Salutation avec bonnet posé sur la première lettre ────────
export function SantaGreeting({ text, style }: { text: string; style: StyleProp<TextStyle> }) {
  const season = isChristmasSeason();
  const fs = (StyleSheet.flatten(style)?.fontSize as number) ?? 40;
  const [x, setX] = useState<number | null>(null);
  const hatLeft = (x ?? 0) + fs * 0.36 - 20;
  const hatTop = fs * 0.2 - 30;
  if (!season) return <Text style={style}>{text}</Text>;
  return (
    <View style={{ alignSelf: 'center', alignItems: 'center' }}>
      <Text
        style={style}
        onTextLayout={(e) => { const l = e.nativeEvent.lines?.[0]; if (l && l.x !== x) setX(l.x); }}
      >
        {text}
      </Text>
      {x !== null && (
        <View pointerEvents="none" style={{ position: 'absolute', left: hatLeft, top: hatTop }}>
          <SantaHat />
        </View>
      )}
    </View>
  );
}

// ── Flocons et étoiles qui tombent (restent dans le pavé) ─────
const GLYPHS = ['❄', '✨', '❅', '⭐', '❄', '❆'];
const COUNT = 14;

function SnowInner() {
  const [h, setH] = useState(0);
  const flakes = useMemo(
    () => Array.from({ length: COUNT }, (_, i) => ({
      glyph: GLYPHS[i % GLYPHS.length],
      left: ((i * 37 + 11) % 94) + 2,
      size: 11 + ((i * 5) % 9),
      delay: (i * 530) % 4200,
      duration: 4200 + ((i * 710) % 3200),
      sway: 8 + ((i * 3) % 10),
      fall: new Animated.Value(0),
      swayV: new Animated.Value(0),
    })),
    [],
  );
  const started = useRef(false);

  useEffect(() => {
    if (!h || started.current) return;
    started.current = true;
    flakes.forEach((f) => {
      Animated.loop(Animated.sequence([
        Animated.delay(f.delay),
        Animated.timing(f.fall, { toValue: 1, duration: f.duration, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(f.fall, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])).start();
      Animated.loop(Animated.sequence([
        Animated.timing(f.swayV, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(f.swayV, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])).start();
    });
  }, [h, flakes]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
      {h > 0 && flakes.map((f, i) => (
        <Animated.Text
          key={i}
          style={{
            position: 'absolute', top: -24, left: `${f.left}%`, fontSize: f.size, color: '#FFFFFF', opacity: 0.9,
            transform: [
              { translateY: f.fall.interpolate({ inputRange: [0, 1], outputRange: [0, h + 30] }) },
              { translateX: f.swayV.interpolate({ inputRange: [0, 1], outputRange: [-f.sway, f.sway] }) },
            ],
          }}
        >
          {f.glyph}
        </Animated.Text>
      ))}
    </View>
  );
}

export function SnowOverlay() {
  return isChristmasSeason() ? <SnowInner /> : null;
}
