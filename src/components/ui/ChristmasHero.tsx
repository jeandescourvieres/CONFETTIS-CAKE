import React, { useEffect, useMemo, useRef, useState } from 'react';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { Audio } from 'expo-av';
import { AppState, View, Text, Animated, Easing, StyleSheet, type TextStyle, type StyleProp } from 'react-native';

// Saison de Noël : du 1er décembre au 5 janvier inclus
export function isChristmasSeason(d: Date = new Date()): boolean {
  const m = d.getMonth();
  return m === 11 || (m === 0 && d.getDate() <= 5);
}

// ── Bonnet de Noël (SVG) : corps rouge qui retombe, pompon, bord duveteux ──
function SantaHat() {
  return (
    <View style={{ width: 42, height: 32, transform: [{ rotate: '-14deg' }] }}>
      <Svg width={42} height={32} viewBox="0 0 56 42">
        <Path d="M8 28 C7 12 20 3 33 6 C42 8 48 15 50 24 C46 19 41 18 40 28 Z" fill="#DC2626" />
        <Path d="M14 26 C14 15 22 9 31 10 C24 13 20 19 20 27 Z" fill="#EF4444" />
        <Path d="M36 12 C41 14 44 18 46 22" stroke="#B91C1C" strokeWidth={1.6} fill="none" strokeLinecap="round" />
        <Rect x={2} y={26} width={42} height={12} rx={6} fill="#FFFFFF" stroke="#E5E7EB" strokeWidth={1} />
        <Circle cx={8} cy={37} r={3.5} fill="#FFFFFF" />
        <Circle cx={20} cy={38.5} r={3.5} fill="#FFFFFF" />
        <Circle cx={32} cy={38.5} r={3.5} fill="#FFFFFF" />
        <Circle cx={41} cy={36} r={3.2} fill="#FFFFFF" />
        <Circle cx={50} cy={26} r={6.5} fill="#FFFFFF" stroke="#E5E7EB" strokeWidth={1} />
        <Circle cx={48} cy={24} r={2} fill="#F3F4F6" />
      </Svg>
    </View>
  );
}

// ── Salutation avec bonnet posé sur la première lettre ────────
// Bonnet masqué (il cachait le bouton retour de l'accueil) — passer à true pour le remettre.
const SHOW_SANTA_HAT = false;

export function SantaGreeting({ text, style }: { text: string; style: StyleProp<TextStyle> }) {
  const season = isChristmasSeason();
  const fs = (StyleSheet.flatten(style)?.fontSize as number) ?? 40;
  const [x, setX] = useState<number | null>(null);
  const hatLeft = (x ?? 0) + fs * 0.34 - 18;
  const hatTop = fs * 0.2 - 26;
  if (!season || !SHOW_SANTA_HAT) return <Text style={style}>{text}</Text>;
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

// ── Jingle de Noël : à l'ouverture de l'accueil et à chaque retour dans l'appli (en saison) ──
export function useChristmasJingle() {
  useEffect(() => {
    if (!isChristmasSeason()) return;
    let sound: Audio.Sound | null = null;
    let alive = true;

    const stop = async () => {
      const s = sound; sound = null;
      try { await s?.unloadAsync(); } catch {}
    };

    const play = async () => {
      await stop();
      try {
        await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, shouldDuckAndroid: true });
        const res = await Audio.Sound.createAsync(
          require('../../../assets/sounds/jingle-bells.wav'),
          { shouldPlay: true, volume: 0.6 },
        );
        if (!alive) { await res.sound.unloadAsync(); return; }
        sound = res.sound;
        res.sound.setOnPlaybackStatusUpdate((st) => { if (st.isLoaded && st.didJustFinish) stop(); });
      } catch (e) { console.warn('[jingle]', e); }
    };

    play();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') play(); else stop();
    });
    return () => { alive = false; sub.remove(); stop(); };
  }, []);
}
