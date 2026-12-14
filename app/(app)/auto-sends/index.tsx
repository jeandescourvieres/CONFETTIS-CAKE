import React, { useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Switch, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Colors, Typography, Spacing, Radii, Shadows } from '../../../src/constants/theme';
import { useColors } from '../../../src/hooks/useColors';
import { useScheduledSends, useToggleScheduledSend, useDeleteScheduledSend } from '../../../src/hooks/useAutoSends';
import { renderTemplate } from '../../../src/services/autoSends.service';
import { FeatureIntroCard } from '../../../src/components/ui/FeatureIntroCard';

function getTriggerLabel(t: TFunction): Record<string, string> {
  return {
    birthday: t('autoSends.trigger.birthday'),
    nameday: t('autoSends.trigger.nameday'),
  };
}
function getChannelLabel(t: TFunction): Record<string, string> {
  return {
    sms: t('autoSends.channelLabel.sms'),
    email: t('autoSends.channelLabel.email'),
  };
}

export default function AutoSendsScreen() {
  const { t } = useTranslation();
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const router = useRouter();
  const { data: sends = [], isLoading } = useScheduledSends();
  const { mutate: toggle } = useToggleScheduledSend();
  const { mutate: remove } = useDeleteScheduledSend();

  const TRIGGER_LABEL = useMemo(() => getTriggerLabel(t), [t]);
  const CHANNEL_LABEL = useMemo(() => getChannelLabel(t), [t]);
  const MODE_EMPLOI_LINES = useMemo(
    () => Array.from({ length: 9 }, (_, i) => t(`autoSends.modeEmploi.${i}`)),
    [t],
  );

  const handleDelete = (id: string, contactName: string) => {
    Alert.alert(
      t('autoSends.deleteConfirmTitle'),
      t('autoSends.deleteConfirmMsg', { name: contactName }),
      [
        { text: t('autoSends.cancel'), style: 'cancel' },
        { text: t('autoSends.delete'), style: 'destructive', onPress: () => remove(id) },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t('autoSends.headerTitle')}</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/(app)/auto-sends/new' as never)}
          activeOpacity={0.8}
        >
          <Text style={styles.addBtnText}>＋</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={C.primary} size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* Explication */}
          <FeatureIntroCard
            introText={t('autoSends.introText')}
            modeEmploiLines={MODE_EMPLOI_LINES}
            containerStyle={{ marginBottom: Spacing[4] }}
          />

          {sends.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyEmoji}>📭</Text>
              <Text style={styles.emptyTitle}>{t('autoSends.emptyTitle')}</Text>
              <Text style={styles.emptySub}>
                {t('autoSends.emptySub')}
              </Text>
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => router.push('/(app)/auto-sends/new' as never)}
                activeOpacity={0.85}
              >
                <Text style={styles.emptyBtnText}>{t('autoSends.scheduleBtn')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Text style={styles.sectionTitle}>{t('autoSends.countSends', { count: sends.length })}</Text>
              <View style={styles.list}>
                {sends.map((send) => {
                  const preview = send.template
                    ? renderTemplate(send.template.content, send.contact?.name ?? t('autoSends.defaultFirstNamePlaceholder'))
                    : '';
                  return (
                    <View key={send.id} style={[styles.card, !send.is_active && styles.cardInactive]}>
                      {/* En-tête contact */}
                      <View style={styles.cardHeader}>
                        <View style={[styles.avatar, { backgroundColor: send.is_active ? C.primary : Colors.outlineVariant }]}>
                          <Text style={styles.avatarText}>
                            {(send.contact?.name ?? '?')[0].toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.cardInfo}>
                          <Text style={styles.cardName}>{send.contact?.name ?? '—'}</Text>
                          <View style={styles.cardMeta}>
                            <Text style={styles.cardMetaText}>{TRIGGER_LABEL[send.trigger_event]}</Text>
                            <Text style={styles.cardMetaDot}>·</Text>
                            <Text style={styles.cardMetaText}>{CHANNEL_LABEL[send.channel]}</Text>
                          </View>
                        </View>
                        <Switch
                          value={send.is_active}
                          onValueChange={(v) => toggle({ id: send.id, is_active: v })}
                          trackColor={{ false: Colors.surfaceContainerHighest, true: C.primaryContainer }}
                          thumbColor={send.is_active ? C.primary : Colors.outlineVariant}
                        />
                      </View>

                      {/* Aperçu message */}
                      <View style={styles.previewBox}>
                        <Text style={styles.previewLabel}>{send.template?.title ?? t('autoSends.defaultTemplateLabel')}</Text>
                        <Text style={styles.previewText} numberOfLines={2}>{preview}</Text>
                      </View>

                      {/* Actions */}
                      <View style={styles.cardActions}>
                        {send.last_sent_at && (
                          <Text style={styles.lastSent}>
                            {t('autoSends.lastSent', { date: new Date(send.last_sent_at).toLocaleDateString() })}
                          </Text>
                        )}
                        <TouchableOpacity
                          onPress={() => handleDelete(send.id, send.contact?.name ?? '')}
                          style={styles.deleteBtn}
                        >
                          <Text style={styles.deleteBtnText}>{t('autoSends.deleteBtnLabel')}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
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
    backBtn: { justifyContent: 'center', minWidth: 70 },
    backBtnText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: C.primary },
    topbarTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography['2xl'], color: Colors.onSurface },
    addBtn: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center',
    },
    addBtnText: { fontSize: 22, color: Colors.white, lineHeight: 28 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    content: { padding: Spacing[4], paddingBottom: 80 },

    sectionTitle: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.xl,
      color: Colors.onSurface,
      marginBottom: Spacing[3],
      borderLeftWidth: 3,
      borderLeftColor: C.primary,
      paddingLeft: Spacing[3],
    },
    list: { gap: Spacing[3] },

    card: {
      backgroundColor: Colors.white,
      borderRadius: Radii.xl,
      overflow: 'hidden',
      ...Shadows.sm,
    },
    cardInactive: { opacity: 0.55 },
    cardHeader: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      padding: Spacing[4],
      borderBottomWidth: 0.5, borderBottomColor: Colors.surfaceContainerHighest,
    },
    avatar: {
      width: 44, height: 44, borderRadius: 22,
      alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    },
    avatarText: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.md, color: Colors.white },
    cardInfo: { flex: 1 },
    cardName: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: Colors.onSurface },
    cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
    cardMetaText: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant },
    cardMetaDot: { fontSize: Typography.xs, color: Colors.outlineVariant },

    previewBox: {
      paddingHorizontal: Spacing[4],
      paddingVertical: Spacing[3],
      backgroundColor: Colors.surfaceContainerLow,
    },
    previewLabel: {
      fontFamily: 'BeVietnamPro_700Bold',
      fontSize: Typography.xs,
      color: C.primary,
      marginBottom: 4,
    },
    previewText: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.sm,
      color: Colors.onSurfaceVariant,
      lineHeight: 18,
      fontStyle: 'italic',
    },

    cardActions: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: Spacing[4], paddingVertical: 10,
    },
    lastSent: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.xs,
      color: Colors.onSurfaceVariant,
    },
    deleteBtn: { paddingVertical: 4, paddingHorizontal: 8 },
    deleteBtnText: {
      fontFamily: 'BeVietnamPro_600SemiBold',
      fontSize: Typography.xs,
      color: Colors.error,
    },

    emptyWrap: { alignItems: 'center', paddingTop: 60, gap: 12 },
    emptyEmoji: { fontSize: 56 },
    emptyTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.xl, color: Colors.onSurface },
    emptySub: {
      fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md,
      color: Colors.onSurfaceVariant, textAlign: 'center', lineHeight: 22,
      paddingHorizontal: Spacing[6],
    },
    emptyBtn: {
      marginTop: Spacing[2], backgroundColor: C.primary,
      borderRadius: Radii.full, paddingVertical: 13, paddingHorizontal: 28,
    },
    emptyBtnText: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.md, color: Colors.white },
  });
}
