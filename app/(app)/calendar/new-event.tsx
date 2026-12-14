import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ScrollView, StyleSheet, Alert, Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useCreateCustomEvent, useUpdateCustomEvent } from '../../../src/hooks/useCustomEvents';
import { useAuthStore } from '../../../src/stores/authStore';
import { scheduleCustomEventReminders } from '../../../src/services/notifications.service';
import Constants from 'expo-constants';
import { Colors, Typography, Spacing, Radii, TAB_BAR_CONTENT_HEIGHT } from '../../../src/constants/theme';
import { useColors } from '../../../src/hooks/useColors';
import { useTranslation } from 'react-i18next';
import { Button3D } from '../../../src/components/ui/Button3D';
import { alertMissing } from '../../../src/utils/alertMissing';

const REMIND_VALUES = [0, 1, 3, 7] as const;

export default function NewEventScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const C = useColors();
  const insets = useSafeAreaInsets();
  const { editId, editTitle, editDate, editDescription, editRemind } =
    useLocalSearchParams<{
      editId?: string;
      editTitle?: string;
      editDate?: string;
      editDescription?: string;
      editRemind?: string;
    }>();

  const isEditing = !!editId;

  const { mutateAsync: createEvent, isPending: isCreating } = useCreateCustomEvent();
  const { mutateAsync: updateEvent, isPending: isUpdating } = useUpdateCustomEvent();
  const isPending = isCreating || isUpdating;

  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [remindBefore, setRemindBefore] = useState(1);

  // Pré-remplir si mode édition
  useEffect(() => {
    if (!isEditing) return;
    if (editTitle) setTitle(editTitle);
    if (editDescription) setDescription(editDescription);
    if (editRemind !== undefined) setRemindBefore(parseInt(editRemind, 10));
    if (editDate) {
      const [y, mo, d] = editDate.split('-').map(Number);
      setDate(new Date(y, mo - 1, d));
    }
  }, [isEditing, editTitle, editDate, editDescription, editRemind]);

  const handleSave = async () => {
    if (alertMissing(!title.trim() ? [t('validation.eventTitle')] : [])) return;

    const eventDateISO = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

    try {
      if (isEditing && editId) {
        await updateEvent({
          id: editId,
          updates: {
            title: title.trim(),
            description: description.trim() || null,
            event_date: eventDateISO,
            remind_before: remindBefore,
          },
        });
      } else {
        await createEvent({
          title: title.trim(),
          description: description.trim() || null,
          event_date: eventDateISO,
          remind_before: remindBefore,
        });

        if (Constants.appOwnership !== 'expo') {
          scheduleCustomEventReminders(title.trim(), eventDateISO, remindBefore).catch(() => {});
        }
      }

      await queryClient.refetchQueries({ queryKey: ['custom_events', userId] });
      router.back();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null
          ? JSON.stringify(err)
          : String(err);
      Alert.alert(t('newEvent.errSave'), msg);
    }
  };

  const styles = useMemo(() => makeStyles(C), [C]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
          <Text style={[styles.backLinkText, { color: C.primary }]}>‹ {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {isEditing ? t('newEvent.titleEdit') : t('newEvent.titleCreate')}
        </Text>
        <TouchableOpacity
          onPress={handleSave}
          disabled={isPending}
          style={[styles.saveBtn, isPending && { opacity: 0.4 }]}
        >
          <Text style={styles.saveBtnText}>{t('newEvent.save')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        {/* Intro -- création uniquement */}
        {!isEditing && (
          <View style={styles.introCard}>
            <Text style={styles.introTitle}>{t('newEvent.introTitle')}</Text>
            <Text style={styles.introText}>{t('newEvent.introText')}</Text>
          </View>
        )}

        {/* Titre */}
        <Text style={styles.label}>{t('newEvent.labelTitle')}</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder={t('newEvent.placeholderTitle')}
          placeholderTextColor={Colors.outlineVariant}
          autoCapitalize="sentences"
          autoFocus={!isEditing}
        />

        {/* Date */}
        <Text style={styles.label}>{t('newEvent.labelDate')}</Text>
        <TouchableOpacity style={styles.input} onPress={() => setShowPicker(true)}>
          <Text style={styles.inputText}>
            {date.toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
        </TouchableOpacity>

        {showPicker && (
          <View style={styles.pickerWrap}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>{t('newEvent.pickerTitle')}</Text>
              <TouchableOpacity onPress={() => setShowPicker(false)}>
                <Text style={styles.pickerOk}>{t('common.ok')}</Text>
              </TouchableOpacity>
            </View>
            <DateTimePicker
              value={date}
              mode="date"
              display="spinner"
              minimumDate={new Date()}
              textColor={Colors.primary}
              accentColor={Colors.primary}
              style={{ width: '100%' }}
              onChange={(_event: unknown, d?: Date) => {
                if (Platform.OS === 'android') setShowPicker(false);
                if (d) setDate(d);
              }}
            />
          </View>
        )}

        {/* Description */}
        <Text style={styles.label}>{t('newEvent.labelDesc')}</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder={t('newEvent.placeholderDesc')}
          placeholderTextColor={Colors.outlineVariant}
          multiline
          numberOfLines={3}
        />

        {/* Rappel */}
        <Text style={styles.label}>{t('newEvent.labelRemind')}</Text>
        <View style={styles.remindGrid}>
          {REMIND_VALUES.map((v) => (
            <TouchableOpacity
              key={v}
              style={[styles.remindBtn, remindBefore === v && styles.remindBtnActive]}
              onPress={() => setRemindBefore(v)}
            >
              <Text style={[styles.remindLabel, remindBefore === v && styles.remindLabelActive]}>
                {t(`newEvent.remindOptions.${v}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Bouton */}
        <View style={{ marginTop: Spacing[6] }} />
        <Button3D
          label={isPending ? t('newEvent.saving') : isEditing ? t('newEvent.saveEdit') : t('newEvent.addEvent')}
          onPress={handleSave}
          fullWidth
          size="lg"
          disabled={isPending}
        />
        <View style={{ height: TAB_BAR_CONTENT_HEIGHT + insets.bottom }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  topbar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing[4], paddingVertical: 12,
    borderBottomWidth: 0.5, borderBottomColor: C.primaryContainer,
    backgroundColor: Colors.surfaceContainerLow,
  },
  backLink: { justifyContent: 'center', minWidth: 70 },
  backLinkText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },
  topbarTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography['2xl'], color: Colors.onSurface },
  saveBtn: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: Radii.full, backgroundColor: C.primary },
  saveBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: Colors.white },

  content: { padding: Spacing[5], paddingBottom: 80 },

  introCard: {
    backgroundColor: C.primaryContainer,
    borderRadius: Radii.xl,
    padding: Spacing[4],
    marginBottom: Spacing[4],
    gap: 8,
    borderLeftWidth: 4,
    borderLeftColor: C.primary,
  },
  introTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.xl,
    color: C.primary,
  },
  introText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurface,
    lineHeight: 22,
  },
  label: {
    borderLeftWidth: 3,
    borderLeftColor: C.primary,
    paddingLeft: 8,
    paddingVertical: 4,    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: C.primary,
    marginTop: Spacing[4],
    marginBottom: Spacing[2],
  },
  input: {
    backgroundColor: Colors.white, borderWidth: 0.5, borderColor: C.primaryContainer,
    borderRadius: Radii.md, paddingVertical: 12, paddingHorizontal: Spacing[3],
    fontSize: Typography.md, fontFamily: 'BeVietnamPro_400Regular', color: Colors.onSurface,
    justifyContent: 'center',
  },
  inputText: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md, color: Colors.onSurface },
  textArea: { height: 88, textAlignVertical: 'top', paddingTop: 10 },

  pickerWrap: {
    backgroundColor: Colors.surfaceContainerLow, borderRadius: Radii.lg,
    borderWidth: 1, borderColor: C.primaryContainer, overflow: 'hidden', marginTop: 8,
  },
  pickerHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.primaryContainer,
  },
  pickerTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: C.primary },
  pickerOk: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: C.primary },

  remindGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  remindBtn: {
    paddingVertical: 8, paddingHorizontal: 14, borderRadius: Radii.full,
    borderWidth: 1, borderColor: C.primaryContainer, backgroundColor: Colors.white,
  },
  remindBtnActive: { backgroundColor: C.primary, borderColor: C.primary },
  remindLabel: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.onSurfaceVariant },
  remindLabelActive: { color: Colors.white },

  submitBtn: {
    marginTop: Spacing[6], paddingVertical: 15, borderRadius: Radii.full,
    backgroundColor: C.primary, alignItems: 'center',
  },
  submitBtnText: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: Colors.white },
  });
}
