import React, { useMemo, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Share, ScrollView,
  Modal, TextInput, KeyboardAvoidingView, Platform, Linking,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { useReferralHistory, useMyReferral, useLatestMonthlyChallenge } from '../../../src/hooks/useReferrals';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import i18n from '../../../src/i18n';
import { useAuthStore } from '../../../src/stores/authStore';
import { useUIStore } from '../../../src/stores/uiStore';
import { Colors, Typography, Spacing, Radii, Shadows, TAB_BAR_CONTENT_HEIGHT } from '../../../src/constants/theme';
import { BackHeader } from '../../../src/components/ui/BackHeader';
import { HelpModal } from '../../../src/components/ui/HelpModal';
import { useColors } from '../../../src/hooks/useColors';
import { getSignatureLabels } from '../../../src/utils/signature';

export default function ReferralScreen() {
  const C = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const profile = useAuthStore((s) => s.profile);
  const showToast = useUIStore((s) => s.showToast);
  const code = profile?.referral_code || '—';
  const credits = profile?.credits ?? 0;
  const isPremium = profile?.plan === 'premium';
  const CHALLENGE_GOAL = 5;
  const challengeWon = !!profile?.challenge_won_at;
  const firstName = profile?.full_name?.split(' ')[0] ?? '';
  const { data: referralHistory = [] } = useReferralHistory();
  const { data: myReferral } = useMyReferral();
  const { data: monthlyChallenge } = useLatestMonthlyChallenge();
  const sigLabels = getSignatureLabels(i18n.language);

  // ── État du flow d'invitation ──────────────────────────────────────────────
  const [shareStep, setShareStep] = useState<null | 'form' | 'options'>(null);
  const [challengeHelpVisible, setChallengeHelpVisible] = useState(false);
  const [rankingHelpVisible, setRankingHelpVisible] = useState(false);
  const [inviteName,  setInviteName]  = useState('');
  const [inviteEmail, setInviteEmail] = useState('');

  const buildMessage = (recipientName: string) =>
    t('profile.referral.message', { code, firstName: recipientName.trim() || 'toi' });

  const openForm = () => {
    setInviteName('');
    setInviteEmail('');
    setShareStep('form');
  };

  // ── Actions de partage ────────────────────────────────────────────────────
  const handleShareEmail = () => {
    const body    = buildMessage(inviteName);
    const subject = encodeURIComponent(t('referral.emailSubject'));
    const bEncoded = encodeURIComponent(body);
    const to = inviteEmail.trim() ? inviteEmail.trim() : '';
    Linking.openURL(`mailto:${to}?subject=${subject}&body=${bEncoded}`)
      .catch(() => showToast(t('referral.emailError'), 'error'));
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(buildMessage(inviteName));
    Linking.openURL(`https://wa.me/?text=${text}`)
      .catch(() => showToast(t('referral.whatsappError'), 'error'));
  };

  const handleShareSMS = () => {
    const body = encodeURIComponent(buildMessage(inviteName));
    // Android: sms:?body=  /  iOS: sms:&body=
    const sep = Platform.OS === 'ios' ? '&' : '?';
    Linking.openURL(`sms:${sep}body=${body}`).catch(() => {});
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(buildMessage(inviteName));
    showToast(t('referral.textCopied'), 'success');
  };

  const handleShareNative = async () => {
    try {
      await Share.share({
        message: buildMessage(inviteName),
        title: t('referral.emailSubject'),
      });
    } catch { /* silent */ }
  };

  const styles = useMemo(() => makeStyles(C), [C]);
  const scrollRef = useRef<ScrollView>(null);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BackHeader
        title={t('referral.pageTitle')}
        rightElement={
          <HelpModal
            title={t('referral.pageTitle')}
            content={t('referral.helpContent')}
          />
        }
      />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.content, { paddingBottom: 80 + TAB_BAR_CONTENT_HEIGHT + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >

        {/* ── Hero titre personnalisé ───────────────── */}
        <LinearGradient
          colors={C.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <Text style={styles.heroEmojis}>🌟 ✨ 🌟</Text>
          <Text style={styles.heroName}>{firstName || t('referral.heroYou')},</Text>
          <Text style={styles.heroQuestion}>{t('referral.heroQuestion')}</Text>
        </LinearGradient>

        {/* ── Accroche ──────────────────────────────── */}
        <View style={styles.catchCard}>
          <Text style={styles.catchText}>{t('referral.catchText')}</Text>
          <Text style={styles.catchNote}>{t('referral.catchNote')}</Text>
        </View>

        <Text style={styles.title}>{t('profile.referral.title')}</Text>

        {/* Code */}
        <View style={styles.codeCard}>
          <Text style={styles.code}>{code}</Text>
        </View>

        {/* Crédits — uniquement pour les utilisateurs free */}
        {!isPremium && (
          <View style={styles.creditsRow}>
            <Text style={styles.creditsEmoji}>💜</Text>
            <Text style={styles.creditsText}>
              {t('referral.creditsLabel')} <Text style={styles.creditsValue}>{t('referral.creditsCount', { count: credits })}</Text>
            </Text>
          </View>
        )}
        {isPremium && (
          <View style={[styles.creditsRow, styles.creditsRowPremium]}>
            <Text style={styles.creditsEmoji}>⭐</Text>
            <Text style={styles.creditsText}>{t('referral.premiumUnlimited')}</Text>
          </View>
        )}

        {/* ── Challenge prescripteurs ────────────────── */}
        {(() => {
          const progress = Math.min(referralHistory.length, CHALLENGE_GOAL);
          const pct = progress / CHALLENGE_GOAL;
          if (challengeWon) {
            return (
              <View style={styles.challengeWonCard}>
                <Text style={styles.challengeWonEmoji}>🏆</Text>
                <Text style={styles.challengeWonTitle}>{t('referral.challengeWonTitle')}</Text>
                <Text style={styles.challengeWonSub}>{t('referral.challengeWonSub')}</Text>
              </View>
            );
          }
          return (
            <View style={styles.challengeCard}>
              <View style={styles.challengeHeader}>
                <Text style={styles.challengeEmoji}>🏆</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.challengeTitle}>{t('referral.challengeTitle')}</Text>
                  <Text style={styles.challengeSub}>{t('referral.challengeSub')}</Text>
                </View>
                <TouchableOpacity onPress={() => setChallengeHelpVisible(true)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={styles.challengeInfoBtn}>ℹ️</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.challengeBarBg}>
                <View style={[styles.challengeBarFill, { width: `${Math.round(pct * 100)}%` as any }]} />
              </View>
              <Text style={styles.challengeCount}>{t('referral.challengeCount', { progress, goal: CHALLENGE_GOAL })}</Text>
            </View>
          );
        })()}

        {/* ── Classement du mois ───────────────────────── */}
        {monthlyChallenge && (monthlyChallenge.volume_winner_name || monthlyChallenge.quality_winner_name) && (
          <View style={styles.rankingCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={[styles.rankingTitle, { flex: 1 }]}>
                {t('referral.rankingTitle', { date: new Date(monthlyChallenge.period_start).toLocaleDateString(i18n.language, { month: 'long', year: 'numeric' }) })}
              </Text>
              <TouchableOpacity onPress={() => setRankingHelpVisible(true)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.challengeInfoBtn}>ℹ️</Text>
              </TouchableOpacity>
            </View>
            {monthlyChallenge.volume_winner_name && (
              <View style={styles.rankingRow}>
                <Text style={styles.rankingEmoji}>🥇</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rankingName}>{monthlyChallenge.volume_winner_name}</Text>
                  <Text style={styles.rankingDesc}>{t('referral.rankingVolumeDesc')}</Text>
                </View>
                <Text style={styles.rankingScore}>{monthlyChallenge.volume_winner_count}</Text>
              </View>
            )}
            {monthlyChallenge.quality_winner_name && (
              <View style={styles.rankingRow}>
                <Text style={styles.rankingEmoji}>💎</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rankingName}>{monthlyChallenge.quality_winner_name}</Text>
                  <Text style={styles.rankingDesc}>{t('referral.rankingQualityDesc')}</Text>
                </View>
                <Text style={styles.rankingScore}>{monthlyChallenge.quality_winner_count}</Text>
              </View>
            )}
            <Text style={styles.rankingFooter}>{t('referral.rankingFooter')}</Text>
          </View>
        )}

        {/* Qui m'a parrainé */}
        {myReferral && (
          <View style={styles.myReferralCard}>
            <Text style={styles.myReferralTitle}>{t('referral.myReferralTitle')}</Text>
            <View style={styles.myReferralRow}>
              <Text style={styles.myReferralEmoji}>👤</Text>
              <View style={styles.myReferralInfo}>
                <Text style={styles.myReferralName}>
                  {myReferral.referrer_name ?? t('referral.anonymousReferrer')}
                </Text>
                <Text style={styles.myReferralDate}>
                  {new Date(myReferral.created_at).toLocaleDateString(i18n.language, {
                    day: 'numeric', month: 'long', year: 'numeric',
                  })}
                </Text>
              </View>
              <Text style={styles.myReferralCredits}>{t('referral.creditsAwarded', { count: myReferral.credits_awarded })}</Text>
            </View>
          </View>
        )}

        {/* Historique parrainages */}
        {referralHistory.length > 0 && (
          <View style={styles.historyCard}>
            <Text style={styles.historyTitle}>{t('referral.historyTitle')}</Text>
            {referralHistory.map((r: any) => {
              const date = new Date(r.created_at);
              const label = date.toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' });
              const email = r.referred_email ?? 'Anonyme';
              const shortEmail = email.length > 22 ? email.slice(0, 20) + '…' : email;
              const isNew = (Date.now() - date.getTime()) < 7 * 24 * 60 * 60 * 1000;
              return (
                <View key={r.id} style={[styles.historyRow, isNew && styles.historyRowNew]}>
                  <Text style={styles.historyEmoji}>{isNew ? '🎉' : '✅'}</Text>
                  <View style={styles.historyInfo}>
                    <View style={styles.historyEmailRow}>
                      <Text style={styles.historyEmail}>{shortEmail}</Text>
                      {isNew && (
                        <View style={styles.newBadge}>
                          <Text style={styles.newBadgeText}>{t('referral.newBadge')}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.historyDate}>{t('referral.registeredOn', { date: label })}</Text>
                  </View>
                  <Text style={[styles.historyCredits, isNew && { color: '#4CAF50' }]}>
                    {t('referral.creditsAwarded', { count: r.credits_awarded })}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Explication */}
        <Text style={styles.howTitle}>{t('referral.howTitle')}</Text>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoEmoji}>🎁</Text>
            <Text style={styles.infoText}>{t('referral.step1')}</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoEmoji}>✅</Text>
            <Text style={styles.infoText}>{t('referral.step2')}</Text>
          </View>
          <View style={styles.infoDivider} />
          {isPremium ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoEmoji}>💜</Text>
              <Text style={styles.infoText}>{t('referral.step3Premium')}</Text>
            </View>
          ) : (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.infoEmoji}>💜</Text>
                <Text style={styles.infoText}>{t('referral.step3Free')}</Text>
              </View>
              <View style={styles.infoDivider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoEmoji}>✨</Text>
                <Text style={styles.infoText}>{t('referral.creditExplain')}</Text>
              </View>
            </>
          )}
        </View>

        {/* Bouton partager */}
        <TouchableOpacity style={styles.shareBtn} onPress={openForm} activeOpacity={0.85}>
          <Text style={styles.shareBtnText}>{t('referral.shareBtn')}</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* ── Modal d'invitation ─────────────────────────────────────────────── */}
      <Modal
        visible={shareStep !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setShareStep(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setShareStep(null)} />

          <View style={styles.modalSheet}>
            {/* ── Drag handle ── */}
            <View style={styles.sheetHandle} />

            {shareStep === 'form' ? (
              <>
                <Text style={styles.sheetTitle}>{t('referral.formTitle')}</Text>
                <Text style={styles.sheetSub}>{t('referral.formSub')}</Text>

                <Text style={styles.fieldLabel}>{t('referral.nameLabel')}</Text>
                <TextInput
                  style={[styles.input, { borderColor: C.primaryContainer }]}
                  value={inviteName}
                  onChangeText={setInviteName}
                  placeholder={t('referral.namePh')}
                  placeholderTextColor={Colors.outlineVariant}
                  autoCapitalize="words"
                  returnKeyType="next"
                />

                <Text style={styles.fieldLabel}>{t('referral.emailLabel')}</Text>
                <TextInput
                  style={[styles.input, { borderColor: C.primaryContainer }]}
                  value={inviteEmail}
                  onChangeText={setInviteEmail}
                  placeholder={t('referral.emailPh')}
                  placeholderTextColor={Colors.outlineVariant}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  returnKeyType="done"
                />

                <TouchableOpacity
                  style={[styles.nextBtn, { backgroundColor: C.primary }, !inviteName.trim() && { opacity: 0.4 }]}
                  onPress={() => setShareStep('options')}
                  disabled={!inviteName.trim()}
                  activeOpacity={0.85}
                >
                  <Text style={styles.nextBtnText}>{t('referral.nextBtn')}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.sheetTitle}>{t('referral.optionsTitle', { name: inviteName })}</Text>
                <Text style={styles.sheetSub}>{t('referral.optionsSub', { name: inviteName })}</Text>

                {/* Email */}
                <TouchableOpacity style={styles.channelBtn} onPress={handleShareEmail} activeOpacity={0.8}>
                  <View style={[styles.channelIcon, { backgroundColor: '#EA4335' }]}>
                    <Text style={styles.channelEmoji}>📧</Text>
                  </View>
                  <View style={styles.channelInfo}>
                    <Text style={styles.channelLabel}>Email</Text>
                    <Text style={styles.channelDesc}>
                      {inviteEmail.trim()
                        ? t('referral.emailSendTo', { email: inviteEmail })
                        : t('referral.emailOpen')}
                    </Text>
                  </View>
                  <Text style={styles.channelArrow}>›</Text>
                </TouchableOpacity>

                {/* WhatsApp */}
                <TouchableOpacity style={styles.channelBtn} onPress={handleShareWhatsApp} activeOpacity={0.8}>
                  <View style={[styles.channelIcon, { backgroundColor: '#25D366' }]}>
                    <Text style={styles.channelEmoji}>💬</Text>
                  </View>
                  <View style={styles.channelInfo}>
                    <Text style={styles.channelLabel}>WhatsApp</Text>
                    <Text style={styles.channelDesc}>{t('referral.whatsappDesc')}</Text>
                  </View>
                  <Text style={styles.channelArrow}>›</Text>
                </TouchableOpacity>

                {/* SMS */}
                <TouchableOpacity style={styles.channelBtn} onPress={handleShareSMS} activeOpacity={0.8}>
                  <View style={[styles.channelIcon, { backgroundColor: '#34AADC' }]}>
                    <Text style={styles.channelEmoji}>📱</Text>
                  </View>
                  <View style={styles.channelInfo}>
                    <Text style={styles.channelLabel}>SMS</Text>
                    <Text style={styles.channelDesc}>{t('referral.smsDesc')}</Text>
                  </View>
                  <Text style={styles.channelArrow}>›</Text>
                </TouchableOpacity>

                {/* Copier */}
                <TouchableOpacity style={styles.channelBtn} onPress={handleCopy} activeOpacity={0.8}>
                  <View style={[styles.channelIcon, { backgroundColor: Colors.onSurfaceVariant }]}>
                    <Text style={styles.channelEmoji}>📋</Text>
                  </View>
                  <View style={styles.channelInfo}>
                    <Text style={styles.channelLabel}>{t('referral.copyLabel')}</Text>
                    <Text style={styles.channelDesc}>{t('referral.copyDesc')}</Text>
                  </View>
                  <Text style={styles.channelArrow}>›</Text>
                </TouchableOpacity>

                {/* Autres */}
                <TouchableOpacity style={styles.channelBtn} onPress={handleShareNative} activeOpacity={0.8}>
                  <View style={[styles.channelIcon, { backgroundColor: C.primary }]}>
                    <Text style={styles.channelEmoji}>📤</Text>
                  </View>
                  <View style={styles.channelInfo}>
                    <Text style={styles.channelLabel}>{t('referral.otherApps')}</Text>
                    <Text style={styles.channelDesc}>{t('referral.otherAppsDesc')}</Text>
                  </View>
                  <Text style={styles.channelArrow}>›</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setShareStep('form')} style={styles.backLink}>
                  <Text style={[styles.backLinkText, { color: C.primary }]}>{t('referral.backEdit')}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Modale aide Challenge ──────────────────────────────────────────── */}
      <Modal
        visible={challengeHelpVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setChallengeHelpVisible(false)}
      >
        <TouchableOpacity
          style={styles.helpOverlay}
          activeOpacity={1}
          onPress={() => setChallengeHelpVisible(false)}
        >
          <TouchableOpacity activeOpacity={1} style={[styles.helpPanel, { borderTopColor: '#F59E0B' }]}>
            <Text style={styles.helpPanelTitle}>{t('referral.challengeHelpTitle')}</Text>

            <View style={styles.helpSection}>
              <Text style={styles.helpSectionTitle}>{t('referral.helpWhat')}</Text>
              <Text style={styles.helpSectionBody}>{t('referral.challengeHelp1Body')}</Text>
            </View>

            <View style={styles.helpSection}>
              <Text style={styles.helpSectionTitle}>{t('referral.helpHow')}</Text>
              <Text style={styles.helpSectionBody}>{t('referral.challengeHelp2Body')}</Text>
            </View>

            <View style={styles.helpSection}>
              <Text style={styles.helpSectionTitle}>{t('referral.helpReward')}</Text>
              <Text style={styles.helpSectionBody}>{t('referral.challengeHelp3Body')}</Text>
            </View>

            <View style={styles.helpSection}>
              <Text style={styles.helpSectionTitle}>{t('referral.challengeHelp4Title')}</Text>
              <Text style={styles.helpSectionBody}>{t('referral.challengeHelp4Body')}</Text>
            </View>

            <TouchableOpacity
              style={[styles.helpCloseBtn, { backgroundColor: '#F59E0B' }]}
              onPress={() => setChallengeHelpVisible(false)}
            >
              <Text style={styles.helpCloseBtnText}>{t('referral.helpClose')}</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ── Modal aide — Classement du mois ──────────────────────────────── */}
      <Modal
        visible={rankingHelpVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRankingHelpVisible(false)}
      >
        <TouchableOpacity
          style={styles.helpOverlay}
          activeOpacity={1}
          onPress={() => setRankingHelpVisible(false)}
        >
          <TouchableOpacity activeOpacity={1} style={[styles.helpPanel, { borderTopColor: '#9b6bb5' }]}>
            <Text style={styles.helpPanelTitle}>{t('referral.rankingHelpTitle')}</Text>

            <View style={styles.helpSection}>
              <Text style={styles.helpSectionTitle}>{t('referral.helpWhat')}</Text>
              <Text style={styles.helpSectionBody}>{t('referral.rankingHelp1Body')}</Text>
            </View>

            <View style={styles.helpSection}>
              <Text style={styles.helpSectionTitle}>{t('referral.rankingHelp2Title')}</Text>
              <Text style={styles.helpSectionBody}>{t('referral.rankingHelp2Body')}</Text>
            </View>

            <View style={styles.helpSection}>
              <Text style={styles.helpSectionTitle}>{t('referral.helpReward')}</Text>
              <Text style={styles.helpSectionBody}>{t('referral.rankingHelp3Body')}</Text>
            </View>

            <View style={styles.helpSection}>
              <Text style={styles.helpSectionTitle}>{t('referral.rankingHelp4Title')}</Text>
              <Text style={styles.helpSectionBody}>{t('referral.rankingHelp4Body')}</Text>
            </View>

            <TouchableOpacity
              style={[styles.helpCloseBtn, { backgroundColor: '#9b6bb5' }]}
              onPress={() => setRankingHelpVisible(false)}
            >
              <Text style={styles.helpCloseBtnText}>{t('referral.helpClose')}</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  content: {
    alignItems: 'center',
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[6],
    paddingBottom: 80,
    gap: 16,
  },
  heroCard: {
    width: '100%',
    borderRadius: Radii.xl,
    paddingVertical: Spacing[6],
    paddingHorizontal: Spacing[5],
    alignItems: 'center',
    gap: 6,
    ...Shadows.md,
  },
  heroEmojis: { fontSize: 18, marginBottom: 2, letterSpacing: 4 },
  heroName: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['3xl'],
    color: Colors.white,
  },
  heroQuestion: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xl,
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    lineHeight: 28,
  },
  catchCard: {
    width: '100%',
    backgroundColor: C.primaryContainer + '50',
    borderRadius: Radii.xl,
    borderLeftWidth: 4,
    borderLeftColor: C.primary,
    padding: Spacing[4],
    gap: 8,
  },
  catchText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurface,
    lineHeight: 22,
  },
  catchNote: {
    fontFamily: 'BeVietnamPro_500Medium',
    fontStyle: 'italic',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  emoji: { fontSize: 36, marginBottom: 0 },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['2xl'],
    color: Colors.onSurface,
    textAlign: 'center',
  },
  sub: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
  },
  codeCard: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[4],
    alignItems: 'center',
    gap: 4,
    borderWidth: 2,
    borderColor: C.primaryContainer,
    ...Shadows.sm,
  },
  codeLabel: {
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  code: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 24,
    color: C.primary,
    letterSpacing: 4,
  },
  creditsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.primaryContainer,
    borderRadius: Radii.full,
    paddingVertical: 10,
    paddingHorizontal: Spacing[5],
  },
  creditsEmoji: { fontSize: 18 },
  creditsText: {
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  creditsValue: {
    fontFamily: 'BeVietnamPro_700Bold',
    color: C.primary,
  },
  creditsRowPremium: {
    backgroundColor: '#fef9e7',
    borderWidth: 1,
    borderColor: '#fdd34d',
  },
  shareBtn: {
    width: '100%',
    backgroundColor: C.primary,
    borderRadius: Radii.full,
    paddingVertical: 14,
    alignItems: 'center',
    ...Shadows.md,
  },
  shareBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.xl,
    color: Colors.white,
  },
  signatureBanner: {
    width: '100%',
    backgroundColor: C.primary,
    borderRadius: Radii.xl,
    padding: Spacing[4],
    gap: 6,
    ...Shadows.sm,
  },
  sigMain: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.white,
    lineHeight: 20,
  },
  sigCta: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.white,
  },
  sigUrl: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: '#fdd34d',
  },
  myReferralCard: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    borderLeftWidth: 4,
    borderLeftColor: C.primary,
    ...Shadows.sm,
  },
  myReferralTitle: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    padding: Spacing[4],
    paddingBottom: Spacing[2],
  },
  myReferralRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: Spacing[4],
    borderTopWidth: 0.5,
    borderTopColor: Colors.surfaceContainerLow,
  },
  myReferralEmoji: { fontSize: 20 },
  myReferralInfo: { flex: 1 },
  myReferralName: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onSurface,
  },
  myReferralDate: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  myReferralCredits: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: C.primary,
  },
  historyCard: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    ...Shadows.sm,
  },
  historyTitle: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    padding: Spacing[4],
    paddingBottom: Spacing[2],
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: Spacing[4],
    borderTopWidth: 0.5,
    borderTopColor: Colors.surfaceContainerLow,
  },
  historyEmoji: { fontSize: 20 },
  historyInfo: { flex: 1 },
  historyEmail: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onSurface,
  },
  historyDate: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  historyCredits: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: C.primary,
  },
  howTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['2xl'],
    color: Colors.onSurface,
    textAlign: 'center',
    width: '100%',
  },
  infoCard: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    ...Shadows.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: Spacing[4],
  },
  infoEmoji: { fontSize: 20 },
  infoText: {
    flex: 1,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurface,
    lineHeight: 22,
  },
  infoHighlight: {
    fontFamily: 'BeVietnamPro_700Bold',
    color: C.primary,
  },
  infoDivider: {
    height: 0.5,
    backgroundColor: Colors.surfaceContainerLow,
    marginLeft: Spacing[4] + 20 + 12,
  },
  // ── Modal d'invitation ──────────────────────────────────────────────────
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalSheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: Radii['2xl'],
    borderTopRightRadius: Radii['2xl'],
    paddingHorizontal: Spacing[5],
    paddingBottom: Platform.OS === 'ios' ? 36 : Spacing[6],
    paddingTop: Spacing[3],
    gap: 0,
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: Colors.outlineVariant,
    alignSelf: 'center',
    marginBottom: Spacing[4],
  },
  sheetTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['2xl'],
    color: Colors.onSurface,
    marginBottom: 6,
  },
  sheetSub: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurfaceVariant,
    lineHeight: 22,
    marginBottom: Spacing[5],
  },
  fieldLabel: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 0.5,
    borderRadius: Radii.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: Typography.md,
    fontFamily: 'BeVietnamPro_400Regular',
    color: Colors.onSurface,
    marginBottom: Spacing[4],
  },
  nextBtn: {
    borderRadius: Radii.full,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: Spacing[2],
  },
  nextBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.lg,
    color: Colors.white,
  },
  // ── Canaux de partage ────────────────────────────────────────────────────
  channelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.surfaceContainerLow,
  },
  channelIcon: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  channelEmoji: { fontSize: 20 },
  channelInfo: { flex: 1 },
  channelLabel: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  channelDesc: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },
  channelArrow: {
    fontSize: 22,
    color: Colors.outlineVariant,
  },
  backLink: {
    alignItems: 'center',
    paddingTop: Spacing[4],
  },
  backLinkText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.base,
  },
  // ── Challenge prescripteurs ──────────────────────────────────────────────
  challengeCard: {
    width: '100%',
    backgroundColor: '#FFF9E6',
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    padding: Spacing[4],
    gap: 10,
    ...Shadows.sm,
  },
  challengeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  challengeEmoji: { fontSize: 28 },
  challengeTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.lg,
    color: '#92400E',
  },
  challengeSub: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: '#B45309',
    lineHeight: 18,
    marginTop: 2,
  },
  challengeBarBg: {
    width: '100%',
    height: 10,
    backgroundColor: '#FDE68A',
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  challengeBarFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: Radii.full,
    minWidth: 10,
  },
  challengeCount: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: '#92400E',
    textAlign: 'center',
  },
  challengeWonCard: {
    width: '100%',
    backgroundColor: '#FFFBEB',
    borderRadius: Radii.xl,
    borderWidth: 2,
    borderColor: '#F59E0B',
    paddingVertical: Spacing[5],
    paddingHorizontal: Spacing[5],
    alignItems: 'center',
    gap: 6,
    ...Shadows.md,
  },
  challengeWonEmoji: { fontSize: 40 },
  challengeWonTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['2xl'],
    color: '#92400E',
  },
  challengeWonSub: {
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.md,
    color: '#B45309',
    textAlign: 'center',
    lineHeight: 22,
  },
  challengeInfoBtn: { fontSize: 20 },
  rankingCard: {
    width: '100%',
    backgroundColor: '#F5F0FF',
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: '#9b6bb5',
    padding: Spacing[4],
    gap: 10,
    ...Shadows.sm,
  },
  rankingTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.md,
    color: '#5B3E78',
  },
  rankingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rankingEmoji: { fontSize: 24 },
  rankingName: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.base,
    color: '#5B3E78',
  },
  rankingDesc: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: '#7C5C99',
    marginTop: 1,
  },
  rankingScore: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.lg,
    color: '#9b6bb5',
  },
  rankingFooter: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: '#7C5C99',
    textAlign: 'center',
    marginTop: 2,
  },
  helpOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  helpPanel: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: Radii['2xl'],
    borderTopRightRadius: Radii['2xl'],
    borderTopWidth: 4,
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[5],
    paddingBottom: Platform.OS === 'ios' ? 36 : Spacing[6],
    gap: 12,
  },
  helpPanelTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['2xl'],
    color: Colors.onSurface,
    marginBottom: 4,
  },
  helpSection: { gap: 4 },
  helpSectionTitle: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  helpSectionBody: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurfaceVariant,
    lineHeight: 22,
  },
  helpCloseBtn: {
    borderRadius: Radii.full,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  helpCloseBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.lg,
    color: Colors.white,
  },
  // ── Badges existants ─────────────────────────────────────────────────────
  historyRowNew: {
    backgroundColor: '#f0faf0',
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
  },
  historyEmailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  newBadge: {
    backgroundColor: '#4CAF50',
    borderRadius: Radii.full,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  newBadgeText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: 10,
    color: Colors.white,
  },
  });
}
