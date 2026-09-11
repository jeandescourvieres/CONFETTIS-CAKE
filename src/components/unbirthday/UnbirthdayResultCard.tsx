import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Colors, Typography, Spacing, Radii } from '../../constants/theme';

interface UnbirthdayResultCardProps {
  title: string;
  text: string;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onAnother: () => void;
  onSaveEdit: (newText: string) => void;
  onCopy: () => void;
  onShare: () => void;
}

export function UnbirthdayResultCard({
  title,
  text,
  isFavorite,
  onToggleFavorite,
  onAnother,
  onSaveEdit,
  onCopy,
  onShare,
}: UnbirthdayResultCardProps) {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(text);

  useEffect(() => {
    if (!isEditing) setDraft(text);
  }, [text, isEditing]);

  const handleSave = () => {
    onSaveEdit(draft.trim().length > 0 ? draft : text);
    setIsEditing(false);
  };

  return (
    <View>
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>

        {isEditing ? (
          <TextInput
            style={styles.input}
            multiline
            value={draft}
            onChangeText={setDraft}
            autoFocus
          />
        ) : (
          <Text style={styles.body}>{text}</Text>
        )}

        {isEditing && (
          <View style={styles.editRow}>
            <TouchableOpacity style={styles.editBtnSecondary} onPress={() => { setDraft(text); setIsEditing(false); }}>
              <Text style={styles.editBtnSecondaryText}>{t('unbirthday.edit.cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.editBtnPrimary} onPress={handleSave}>
              <Text style={styles.editBtnPrimaryText}>{t('unbirthday.edit.save')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {!isEditing && (
        <View style={styles.actionsBlock}>
          <View style={styles.nextStepBanner}>
            <Text style={styles.nextStepBannerText}>
              {t('unbirthday.action.hint', '👉 Ce message te plaît ? Envoie-le directement avec 📤 Partager, ou clique sur 🖼️ Personnaliser juste en dessous pour ajouter une photo, une version vocale ou un fond festif avant de l\'envoyer.')}
            </Text>
          </View>
          <TouchableOpacity style={styles.anotherBtn} onPress={onAnother} activeOpacity={0.85}>
            <Text style={styles.anotherBtnEmoji}>🔄</Text>
            <Text style={styles.anotherBtnText}>{t('unbirthday.action.another')}</Text>
          </TouchableOpacity>
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.actionBtn} onPress={onToggleFavorite} activeOpacity={0.8}>
              <Text style={styles.actionEmoji}>{isFavorite ? '❤️' : '🤍'}</Text>
              <Text style={styles.actionLabel}>{t('unbirthday.action.favorite')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={() => setIsEditing(true)} activeOpacity={0.8}>
              <Text style={styles.actionEmoji}>✏️</Text>
              <Text style={styles.actionLabel}>{t('unbirthday.action.edit')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={onCopy} activeOpacity={0.8}>
              <Text style={styles.actionEmoji}>📋</Text>
              <Text style={styles.actionLabel}>{t('unbirthday.action.copy')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={onShare} activeOpacity={0.8}>
              <Text style={styles.actionEmoji}>📤</Text>
              <Text style={styles.actionLabel}>{t('unbirthday.action.share')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    padding: Spacing[4],
    gap: Spacing[3],
  },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.lg,
    color: Colors.onSurface,
    textAlign: 'center',
  },
  body: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
    lineHeight: 24,
    color: Colors.onSurface,
  },
  input: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
    lineHeight: 24,
    color: Colors.onSurface,
    minHeight: 120,
    textAlignVertical: 'top',
    backgroundColor: Colors.surfaceContainerHighest,
    borderRadius: Radii.md,
    padding: Spacing[3],
  },
  actionsBlock: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    padding: Spacing[4],
    marginTop: Spacing[3],
    gap: Spacing[3],
  },
  nextStepBanner: {
    backgroundColor: '#FCE7F3',
    borderWidth: 1.5,
    borderColor: '#DB2777',
    borderRadius: Radii.lg,
    padding: Spacing[3],
  },
  nextStepBannerText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    lineHeight: 19,
    color: '#831843',
    textAlign: 'center',
  },
  anotherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FCE7F3',
    borderWidth: 1.5,
    borderColor: '#DB2777',
    borderRadius: Radii.full,
    paddingVertical: 12,
  },
  anotherBtnEmoji: { fontSize: 18 },
  anotherBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: '#831843',
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
  },
  actionBtn: {
    alignItems: 'center',
    gap: 3,
    flexGrow: 1,
    paddingVertical: 6,
  },
  actionEmoji: { fontSize: 22 },
  actionLabel: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: 10,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },
  editRow: {
    flexDirection: 'row',
    gap: Spacing[2],
  },
  editBtnSecondary: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceContainerHighest,
    alignItems: 'center',
  },
  editBtnSecondaryText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
  },
  editBtnPrimary: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radii.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  editBtnPrimaryText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onPrimary,
  },
});
