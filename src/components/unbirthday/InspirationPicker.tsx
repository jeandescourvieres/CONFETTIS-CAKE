import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, Typography, Radii } from '../../constants/theme';
import { UNBIRTHDAY_INSPIRATIONS } from '../../constants/unbirthdayMessages';
import type { UnbirthdayInspiration } from '../../types/unbirthday';

interface InspirationPickerProps {
  value: UnbirthdayInspiration | null;
  onChange: (value: UnbirthdayInspiration) => void;
}

export function InspirationPicker({ value, onChange }: InspirationPickerProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.grid}>
      {UNBIRTHDAY_INSPIRATIONS.map((item) => {
        const selected = value === item.id;
        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.chip, selected && styles.chipSelected]}
            onPress={() => onChange(item.id)}
            activeOpacity={0.8}
          >
            <Text style={styles.emoji}>{item.emoji}</Text>
            <Text style={[styles.label, selected && styles.labelSelected]}>{t(item.labelKey)}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceContainerHighest,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  chipSelected: {
    backgroundColor: '#F3EFFF',
    borderColor: Colors.primary,
  },
  emoji: { fontSize: 15 },
  label: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
  },
  labelSelected: {
    color: Colors.primary,
  },
});
