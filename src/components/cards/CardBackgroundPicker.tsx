import React from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, Typography, Radii } from '../../constants/theme';
import { CARD_BACKGROUNDS, cardBackgroundUrl } from '../../constants/cardBackgrounds';

interface Props {
  value: string;                       // slug du fond choisi, '' = aucun
  onChange: (slug: string) => void;
  horizontal?: boolean;                // true : bandeau défilant ; false : grille de 3 colonnes
}

const SELECTED = '#7C3AED';

export function CardBackgroundPicker({ value, onChange, horizontal = false }: Props) {
  const { t } = useTranslation();

  const items = [{ slug: '', emoji: '🚫' }, ...CARD_BACKGROUNDS];

  const renderItem = (it: { slug: string; emoji: string }) => {
    const active = value === it.slug;
    return (
      <TouchableOpacity
        key={it.slug || 'none'}
        onPress={() => onChange(it.slug)}
        activeOpacity={0.85}
        style={[horizontal ? styles.itemH : styles.itemGrid, active && styles.itemActive]}
      >
        {it.slug ? (
          <Image source={{ uri: cardBackgroundUrl(it.slug) }} style={styles.thumb} resizeMode="cover" />
        ) : (
          <View style={[styles.thumb, styles.noneThumb]}>
            <Text style={{ fontSize: 28 }}>{it.emoji}</Text>
          </View>
        )}
        <View style={styles.labelWrap}>
          <Text style={styles.label} numberOfLines={2}>
            {it.slug ? `${it.emoji} ${t(`cardBackgrounds.${it.slug}`)}` : t('cardBackgrounds.none')}
          </Text>
        </View>
        {active && (
          <View style={styles.check}><Text style={styles.checkText}>✓</Text></View>
        )}
      </TouchableOpacity>
    );
  };

  if (horizontal) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
        {items.map(renderItem)}
      </ScrollView>
    );
  }
  return <View style={styles.grid}>{items.map(renderItem)}</View>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  itemGrid: { width: '31.5%', borderRadius: Radii.lg, borderWidth: 3, borderColor: 'transparent', overflow: 'hidden', backgroundColor: '#fff' },
  itemH: { width: 104, borderRadius: Radii.lg, borderWidth: 3, borderColor: 'transparent', overflow: 'hidden', backgroundColor: '#fff' },
  itemActive: { borderColor: SELECTED },
  thumb: { width: '100%', aspectRatio: 2 / 3, backgroundColor: Colors.surfaceContainerHighest },
  noneThumb: { alignItems: 'center', justifyContent: 'center' },
  labelWrap: { paddingVertical: 6, paddingHorizontal: 4, minHeight: 38, justifyContent: 'center' },
  label: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 11, color: Colors.onSurface, textAlign: 'center', lineHeight: 14 },
  check: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: SELECTED, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
