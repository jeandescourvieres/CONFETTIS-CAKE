import React, { useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, PanResponder, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing, Radii, Shadows } from '../../constants/theme';
import { useColors } from '../../hooks/useColors';
import { useThemeStore } from '../../stores/themeStore';
import { APP_THEMES, DEFAULT_THEME_ID, getThemeById, hexToHsv, hsvToHex } from '../../constants/appThemes';

const THUMB_WIDTH = 5;
const THUMB_HEIGHT = 34;
const ROW_HEIGHT = THUMB_HEIGHT + 8;

function ColorSliderRow({
  label,
  value,
  maximumValue,
  trackColors,
  onValueChange,
  onSlidingComplete,
}: {
  label: string;
  value: number;
  maximumValue: number;
  trackColors: string[];
  onValueChange: (v: number) => void;
  onSlidingComplete: (v: number) => void;
}) {
  const [trackWidth, setTrackWidth] = useState(1);

  const valueFromLocationX = (locationX: number) => {
    const pct = Math.max(0, Math.min(1, locationX / trackWidth));
    return pct * maximumValue;
  };

  // Recréé à chaque rendu (volontairement, pas de useRef) pour éviter de figer
  // trackWidth / onValueChange dans une fermeture obsolète du premier rendu
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: (evt) => onValueChange(valueFromLocationX(evt.nativeEvent.locationX)),
    onPanResponderMove: (evt) => onValueChange(valueFromLocationX(evt.nativeEvent.locationX)),
    onPanResponderRelease: (evt) => onSlidingComplete(valueFromLocationX(evt.nativeEvent.locationX)),
    onPanResponderTerminate: (evt) => onSlidingComplete(valueFromLocationX(evt.nativeEvent.locationX)),
  });

  const pct = maximumValue > 0 ? Math.max(0, Math.min(1, value / maximumValue)) : 0;

  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.onSurface }}>{label}</Text>
      <View
        style={{ height: ROW_HEIGHT, justifyContent: 'center' }}
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        <LinearGradient
          colors={trackColors as [string, string, ...string[]]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={{ height: 8, borderRadius: 4 }}
        />
        <View
          style={{
            position: 'absolute',
            left: pct * trackWidth - THUMB_WIDTH / 2,
            top: (ROW_HEIGHT - THUMB_HEIGHT) / 2,
            width: THUMB_WIDTH,
            height: THUMB_HEIGHT,
            borderRadius: THUMB_WIDTH / 2,
            backgroundColor: '#fff',
            borderWidth: 1,
            borderColor: 'rgba(0,0,0,0.2)',
            ...Shadows.sm,
          }}
        />
      </View>
    </View>
  );
}

const RAINBOW = ['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000'];

/** Sélecteur de couleur de l'appli — 9 thèmes prédéfinis + couleur personnalisée (HSV). */
export function AppThemePicker({ style }: { style?: StyleProp<ViewStyle> } = {}) {
  const C = useColors();
  const { theme: appTheme, setTheme, customHSV, previewCustomColor, setCustomColor } = useThemeStore();
  const [customPickerOpen, setCustomPickerOpen] = useState(false);
  const defaultHsv = useMemo(() => hexToHsv(getThemeById(DEFAULT_THEME_ID).primary), []);
  const [hue, setHue] = useState(customHSV?.[0] ?? defaultHsv[0]);
  const [sat, setSat] = useState(customHSV?.[1] ?? defaultHsv[1]);
  const [bright, setBright] = useState(customHSV?.[2] ?? defaultHsv[2]);

  return (
    <View style={[{ gap: 8 }, style]}>
      <View style={styles.card}>
        <View style={styles.grid}>
          {APP_THEMES.map((t) => {
            const active = appTheme.id === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                style={styles.swatch}
                onPress={() => setTheme(t.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.circle, { backgroundColor: t.primary }]}>
                  {active && <Text style={styles.check}>✓</Text>}
                </View>
                <Text style={[styles.label, active && { color: t.primary }]}>{t.emoji} {t.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.card, { overflow: 'hidden', padding: 0 }]}>
        <TouchableOpacity
          style={{ flexDirection: 'row', alignItems: 'center', padding: Spacing[4], gap: 12 }}
          onPress={() => setCustomPickerOpen((v) => !v)}
          activeOpacity={0.8}
        >
          <View style={[styles.circle, { width: 34, height: 34, borderWidth: appTheme.id === 'custom' ? 3 : 1.5, borderColor: appTheme.id === 'custom' ? C.primary : Colors.outlineVariant, overflow: 'hidden' }]}>
            {appTheme.id === 'custom' ? (
              <View style={{ flex: 1, width: '100%', backgroundColor: appTheme.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={styles.check}>✓</Text>
              </View>
            ) : (
              <LinearGradient colors={RAINBOW as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, width: '100%' }} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { textAlign: 'left' }]}>🎨 Personnalisé{appTheme.id === 'custom' ? ' (actif)' : ''}</Text>
          </View>
          <Text style={{ color: Colors.onSurfaceVariant, fontSize: 16 }}>{customPickerOpen ? '▲' : '▼'}</Text>
        </TouchableOpacity>

        {customPickerOpen && (
          <View style={{ paddingHorizontal: Spacing[4], paddingBottom: Spacing[4], gap: 16 }}>
            <View style={{ borderRadius: Radii.lg, padding: 18, alignItems: 'center', backgroundColor: hsvToHex(hue, sat, bright) }}>
              <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#fff' }}>Aperçu</Text>
            </View>
            <ColorSliderRow
              label="Teinte"
              value={hue}
              maximumValue={360}
              trackColors={RAINBOW}
              onValueChange={(v) => { setHue(v); previewCustomColor(v, sat, bright); }}
              onSlidingComplete={(v) => setCustomColor(v, sat, bright)}
            />
            <ColorSliderRow
              label="Saturation"
              value={sat}
              maximumValue={1}
              trackColors={[hsvToHex(hue, 0, bright), hsvToHex(hue, 1, bright)]}
              onValueChange={(v) => { setSat(v); previewCustomColor(hue, v, bright); }}
              onSlidingComplete={(v) => setCustomColor(hue, v, bright)}
            />
            <ColorSliderRow
              label="Luminosité"
              value={bright}
              maximumValue={1}
              trackColors={['#000000', hsvToHex(hue, sat, 1)]}
              onValueChange={(v) => { setBright(v); previewCustomColor(hue, sat, v); }}
              onSlidingComplete={(v) => setCustomColor(hue, sat, v)}
            />
            <TouchableOpacity
              onPress={() => {
                setHue(defaultHsv[0]); setSat(defaultHsv[1]); setBright(defaultHsv[2]);
                setCustomPickerOpen(false);
                setTheme(DEFAULT_THEME_ID);
              }}
              activeOpacity={0.7}
            >
              <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: C.primary }}>Réinitialiser</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    padding: Spacing[4],
    ...Shadows.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  swatch: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 5,
    width: 88,
    minHeight: 58,
  },
  circle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    color: Colors.white,
    fontSize: 16,
    fontFamily: 'BeVietnamPro_700Bold',
  },
  label: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 16,
  },
});
