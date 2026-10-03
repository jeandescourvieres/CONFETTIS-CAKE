import React, { useState, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, Share, Clipboard,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  useMyCouple,
  useCreateCoupleInvite,
  useAcceptCoupleInvite,
  useEndCouple,
  usePartnerContacts,
} from '../../../src/hooks/useCouple';
import { useAuthStore } from '../../../src/stores/authStore';
import { useTranslation } from 'react-i18next';
import { BackHeader } from '../../../src/components/ui/BackHeader';
import { Colors, Typography, Spacing, Radii, TAB_BAR_CONTENT_HEIGHT } from '../../../src/constants/theme';
import { useColors } from '../../../src/hooks/useColors';

export default function CoupleModeScreen() {
  const C       = useColors();
  const insets  = useSafeAreaInsets();
  const styles  = useMemo(() => makeStyles(C), [C]);
  const { t }   = useTranslation();
  const user    = useAuthStore((s) => s.user);

  const { data: couple, isLoading } = useMyCouple();
  const { mutateAsync: createInvite, isPending: isCreating } = useCreateCoupleInvite();
  const { mutateAsync: acceptInvite, isPending: isAccepting } = useAcceptCoupleInvite();
  const { mutateAsync: endCouple,   isPending: isEnding   } = useEndCouple();
  const { data: partnerContacts = [] } = usePartnerContacts();

  const [joinCode, setJoinCode] = useState('');

  const isUserA  = couple?.user_a === user?.id;
  const isPending = couple?.status === 'pending';
  const isActive  = couple?.status === 'active';

  const partnerName = couple?.partner_profile?.full_name?.split(' ')[0]
    ?? (isActive ? t('couple.fallbackPartnerName') : null);

  // ── Actions ───────────────────────────────────────────────────────────────

  const handleCreate = async () => {
    await createInvite();
  };

  const handleShare = async () => {
    if (!couple?.invite_code) return;
    await Share.share({
      message: t('couple.shareMsg', { code: couple.invite_code }),
    });
  };

  const handleCopy = () => {
    if (!couple?.invite_code) return;
    Clipboard.setString(couple.invite_code);
    Alert.alert(t('couple.copiedTitle'), t('couple.copiedMsg', { code: couple.invite_code }));
  };

  const handleAccept = async () => {
    if (!joinCode.trim()) return;
    try {
      await acceptInvite(joinCode);
    } catch (e: unknown) {
      Alert.alert(t('couple.errorTitle'), e instanceof Error ? e.message : t('couple.errorInvalidCode'));
    }
  };

  const handleEnd = () => {
    Alert.alert(
      t('couple.disconnectTitle'),
      t('couple.disconnectMsg', { name: partnerName ?? t('couple.fallbackPartnerName') }),
      [
        { text: t('couple.disconnectCancel'), style: 'cancel' },
        {
          text: t('couple.disconnectConfirm'), style: 'destructive',
          onPress: () => couple && endCouple(couple.id),
        },
      ],
    );
  };

  // ── Render ────────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <BackHeader title="" />
        <View style={styles.center}><ActivityIndicator color={C.primary} /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BackHeader title="" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 100 + TAB_BAR_CONTENT_HEIGHT + insets.bottom }]} showsVerticalScrollIndicator={false}>

        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.heroEmoji}>💑</Text>
          <Text style={styles.heroTitle}>{t('couple.heroTitle')}</Text>
          <Text style={styles.heroSub}>
            {isActive
              ? t('couple.heroSubActive', { name: partnerName })
              : isPending && isUserA
              ? t('couple.heroSubPending')
              : t('couple.heroSubDefault')}
          </Text>
        </View>

        {/* ── Introduction (si pas encore en couple) ────────────────────── */}
        {!isActive && (
          <View style={styles.introCard}>
            <Text style={styles.introDesc}>{t('couple.introDesc')}</Text>

            <Text style={styles.introSectionTitle}>{t('couple.introHowTitle')}</Text>
            {(t('couple.introSteps', { returnObjects: true }) as string[]).map((step, i) => (
              <View key={i} style={styles.introStep}>
                <View style={[styles.introStepNum, { backgroundColor: C.primary }]}>
                  <Text style={styles.introStepNumText}>{i + 1}</Text>
                </View>
                <Text style={styles.introStepText}>{step}</Text>
              </View>
            ))}

            <Text style={styles.introSectionTitle}>{t('couple.introOnceTitle')}</Text>
            {(t('couple.introBullets', { returnObjects: true }) as string[]).map((point, i) => (
              <View key={i} style={styles.introBullet}>
                <Text style={[styles.introBulletDot, { color: C.primary }]}>•</Text>
                <Text style={styles.introBulletText}>{point}</Text>
              </View>
            ))}

            <View style={[styles.introFooter, { borderLeftColor: C.primary }]}>
              <Text style={styles.introFooterText}>{t('couple.introFooter')}</Text>
            </View>
          </View>
        )}

        {/* ── État actif ─────────────────────────────────────────────────── */}
        {isActive && (
          <>
            <View style={[styles.activeCard, { borderColor: C.primary }]}>
              <Text style={styles.activeEmoji}>💞</Text>
              <View style={styles.activeInfo}>
                <Text style={styles.activeTitle}>{t('couple.activeTitle', { name: partnerName })}</Text>
                <Text style={styles.activeSub}>
                  {t('couple.sharedContacts', { count: partnerContacts.length })}
                </Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={[styles.statBox, { backgroundColor: C.primaryContainer }]}>
                <Text style={[styles.statNum, { color: C.primary }]}>{partnerContacts.filter(c => c.birthday).length}</Text>
                <Text style={styles.statLabel}>{t('couple.statBirthdays')}</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: C.primaryContainer }]}>
                <Text style={[styles.statNum, { color: C.primary }]}>{partnerContacts.filter(c => c.name_day).length}</Text>
                <Text style={styles.statLabel}>{t('couple.statNamedays')}</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: C.primaryContainer }]}>
                <Text style={[styles.statNum, { color: C.primary }]}>{partnerContacts.length}</Text>
                <Text style={styles.statLabel}>{t('couple.statContacts')}</Text>
              </View>
            </View>

            <Text style={styles.sectionLabel}>{t('couple.partnerContactsLabel', { name: partnerName })}</Text>
            {partnerContacts.slice(0, 5).map((c) => (
              <View key={c.id} style={styles.contactRow}>
                <Text style={styles.contactEmoji}>👤</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.contactName}>{c.name}</Text>
                  {c.birthday && (
                    <Text style={styles.contactSub}>🎂 {c.birthday.slice(5).replace('-', '/')}</Text>
                  )}
                </View>
                <Text style={styles.partnerBadge}>💑</Text>
              </View>
            ))}
            {partnerContacts.length > 5 && (
              <Text style={styles.moreContacts}>
                {t('couple.moreContacts', { count: partnerContacts.length - 5 })}
              </Text>
            )}

            <TouchableOpacity
              style={styles.endBtn}
              onPress={handleEnd}
              disabled={isEnding}
              activeOpacity={0.8}
            >
              <Text style={styles.endBtnText}>
                {isEnding ? t('couple.endBtnLoading') : t('couple.endBtn')}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── Invitation en attente (user_a) ─────────────────────────────── */}
        {isPending && isUserA && (
          <>
            <View style={[styles.codeCard, { borderColor: C.primaryContainer }]}>
              <Text style={styles.codeLabel}>{t('couple.codeLabel')}</Text>
              <Text style={[styles.codeValue, { color: C.primary }]}>{couple.invite_code}</Text>
              <Text style={styles.codeSub}>{t('couple.codeSub')}</Text>
              <View style={styles.codeActions}>
                <TouchableOpacity
                  style={[styles.codeBtn, { backgroundColor: C.primary }]}
                  onPress={handleShare}
                >
                  <Text style={styles.codeBtnText}>{t('couple.shareBtn')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.codeBtn, { backgroundColor: Colors.surfaceContainer }]}
                  onPress={handleCopy}
                >
                  <Text style={[styles.codeBtnText, { color: Colors.onSurface }]}>{t('couple.copyBtn')}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={styles.endBtn}
              onPress={() => couple && endCouple(couple.id)}
              activeOpacity={0.8}
            >
              <Text style={styles.endBtnText}>{t('couple.cancelInvite')}</Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── Pas de couple — Créer ou rejoindre ────────────────────────── */}
        {!couple && (
          <>
            <Text style={styles.sectionLabel}>{t('couple.joinSectionLabel')}</Text>
            <View style={styles.joinRow}>
              <TextInput
                style={[styles.joinInput, { flex: 1 }]}
                placeholder="XXXXXX"
                placeholderTextColor={Colors.onSurfaceVariant}
                value={joinCode}
                onChangeText={(v) => setJoinCode(v.toUpperCase())}
                maxLength={6}
                autoCapitalize="characters"
                autoCorrect={false}
              />
              <TouchableOpacity
                style={[styles.joinBtn, { backgroundColor: joinCode.length === 6 ? C.primary : Colors.outlineVariant }]}
                onPress={handleAccept}
                disabled={joinCode.length !== 6 || isAccepting}
              >
                {isAccepting
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={styles.joinBtnText}>{t('couple.joinBtn')}</Text>
                }
              </TouchableOpacity>
            </View>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>{t('couple.orDivider')}</Text>
              <View style={styles.dividerLine} />
            </View>

            <Text style={styles.sectionLabel}>{t('couple.inviteSectionLabel')}</Text>
            <Text style={styles.inviteDesc}>{t('couple.inviteDesc')}</Text>
            <TouchableOpacity
              style={[styles.createBtn, { backgroundColor: C.primary }]}
              onPress={handleCreate}
              disabled={isCreating}
              activeOpacity={0.85}
            >
              {isCreating
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.createBtnText}>{t('couple.createBtn')}</Text>
              }
            </TouchableOpacity>
          </>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.background },
    content:   { paddingHorizontal: Spacing[4], paddingBottom: 100 },
    center:    { flex: 1, alignItems: 'center', justifyContent: 'center' },

    hero: { alignItems: 'center', paddingVertical: 20, gap: 6 },
    heroEmoji: { fontSize: 40 },
    heroTitle: {
      fontFamily: 'PlusJakartaSans_800ExtraBold',
      fontSize: Typography['2xl'],
      color: Colors.onSurface,
      textAlign: 'center',
    },
    heroSub: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.sm,
      color: Colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 20,
    },

    // Introduction
    introCard: {
      backgroundColor: Colors.white,
      borderRadius: Radii.xl,
      padding: Spacing[5],
      marginBottom: Spacing[5],
      gap: 10,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    introDesc: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.md,
      color: Colors.onSurface,
      lineHeight: 22,
      marginBottom: 4,
    },
    introSectionTitle: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.md,
      color: Colors.onSurface,
      marginTop: 8,
      marginBottom: 2,
    },
    introStep: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    introStepNum: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      marginTop: 1,
    },
    introStepNumText: {
      fontFamily: 'PlusJakartaSans_800ExtraBold',
      fontSize: Typography.xs,
      color: Colors.white,
    },
    introStepText: {
      flex: 1,
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.md,
      color: Colors.onSurface,
      lineHeight: 21,
    },
    introBullet: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
    },
    introBulletDot: {
      fontSize: 16,
      lineHeight: 22,
      flexShrink: 0,
    },
    introBulletText: {
      flex: 1,
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.md,
      color: Colors.onSurface,
      lineHeight: 21,
    },
    introFooter: {
      borderLeftWidth: 3,
      paddingLeft: 12,
      marginTop: 4,
    },
    introFooterText: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.sm,
      color: Colors.onSurfaceVariant,
      lineHeight: 20,
    },

    // Actif
    activeCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      borderRadius: Radii.lg,
      borderWidth: 2,
      padding: Spacing[3],
      marginBottom: 16,
    },
    activeEmoji: { fontSize: 28 },
    activeInfo:  { flex: 1 },
    activeTitle: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.md,
      color: Colors.onSurface,
    },
    activeSub: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.sm,
      color: Colors.onSurfaceVariant,
      marginTop: 2,
    },

    statsRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
    statBox: {
      flex: 1,
      borderRadius: Radii.md,
      padding: 12,
      alignItems: 'center',
      gap: 2,
    },
    statNum: {
      fontFamily: 'PlusJakartaSans_800ExtraBold',
      fontSize: Typography.xl,
    },
    statLabel: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.xs,
      color: Colors.onSurfaceVariant,
    },

    sectionLabel: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.md,
      color: Colors.onSurface,
      marginBottom: 10,
      marginTop: 4,
    },

    contactRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 10,
      paddingHorizontal: 12,
      backgroundColor: Colors.surfaceContainer,
      borderRadius: Radii.md,
      marginBottom: 6,
    },
    contactEmoji: { fontSize: 20 },
    contactName: {
      fontFamily: 'BeVietnamPro_600SemiBold',
      fontSize: Typography.sm,
      color: Colors.onSurface,
    },
    contactSub: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.xs,
      color: Colors.onSurfaceVariant,
    },
    partnerBadge: { fontSize: 14 },
    moreContacts: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.sm,
      color: Colors.onSurfaceVariant,
      textAlign: 'center',
      marginTop: 4,
      marginBottom: 16,
    },

    // Code d'invitation
    codeCard: {
      borderRadius: Radii.xl,
      borderWidth: 2,
      padding: 24,
      alignItems: 'center',
      gap: 8,
      marginBottom: 16,
    },
    codeLabel: {
      fontFamily: 'BeVietnamPro_600SemiBold',
      fontSize: Typography.sm,
      color: Colors.onSurfaceVariant,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    codeValue: {
      fontFamily: 'PlusJakartaSans_800ExtraBold',
      fontSize: 42,
      letterSpacing: 8,
    },
    codeSub: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.sm,
      color: Colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 20,
      marginTop: 4,
    },
    codeActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
    codeBtn: {
      borderRadius: Radii.full,
      paddingVertical: 10,
      paddingHorizontal: 20,
    },
    codeBtnText: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.sm,
      color: '#fff',
    },

    // Rejoindre
    joinRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
    joinInput: {
      backgroundColor: Colors.surfaceContainer,
      borderRadius: Radii.md,
      padding: Spacing[3],
      fontFamily: 'PlusJakartaSans_800ExtraBold',
      fontSize: Typography.xl,
      color: Colors.onSurface,
      letterSpacing: 6,
      textAlign: 'center',
    },
    joinBtn: {
      borderRadius: Radii.md,
      paddingHorizontal: 20,
      justifyContent: 'center',
      alignItems: 'center',
      minWidth: 90,
    },
    joinBtnText: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.sm,
      color: '#fff',
    },

    divider: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginVertical: 20,
    },
    dividerLine: { flex: 1, height: 1, backgroundColor: Colors.outlineVariant },
    dividerText: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.sm,
      color: Colors.onSurfaceVariant,
    },

    inviteDesc: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.sm,
      color: Colors.onSurfaceVariant,
      lineHeight: 20,
      marginBottom: 16,
    },
    createBtn: {
      borderRadius: Radii.full,
      paddingVertical: 14,
      alignItems: 'center',
    },
    createBtnText: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.md,
      color: '#fff',
    },

    // Dissocier
    endBtn: {
      marginTop: 20,
      borderRadius: Radii.full,
      borderWidth: 1,
      borderColor: Colors.error,
      paddingVertical: 12,
      alignItems: 'center',
    },
    endBtnText: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.sm,
      color: Colors.error,
    },
  });
}
