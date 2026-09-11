import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, Typography, Radii } from '../../constants/theme';
import { UNBIRTHDAY_LENGTHS } from '../../constants/unbirthdayMessages';
import type { UnbirthdayLength } from '../../types/unbirthday';

interface LengthSelectorProps {
  value: UnbirthdayLength;
  onChange: (value: UnbirthdayLength) => void;
  /** Longueurs pour lesquelles du contenu existe réellement (les autres sont désactivées). */
  availableLengths: UnbirthdayLength[];
}

export function LengthSelector({ value, onChange, availableLengths }: LengthSelectorProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      {UNBIRTHDAY_LENGTHS.map((item) => {
        const disabled = !availableLengths.includes(item.id);
        const selected = value === item.id;
        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.segment, selected && styles.segmentSelected, disabled && styles.segmentDisabled]}
            onPress={() => !disabled && onChange(item.id)}
            disabled={disabled}
            activeOpacity={0.8}
          >
            <Text style={[styles.label, selected && styles.labelSelected, disabled && styles.labelDisabled]}>
              {t(item.labelKey)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainerHighest,
    borderRadius: Radii.full,
    padding: 3,
    gap: 3,
  },
  segment: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.full,
    alignItems: 'center',
  },
  segmentSelected: {
    backgroundColor: Colors.white,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentDisabled: {
    opacity: 0.4,
  },
  label: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
  },
  labelSelected: {
    color: Colors.primary,
  },
  labelDisabled: {
    color: Colors.outlineVariant,
  },
});
