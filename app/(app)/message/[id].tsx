import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Share,
  Linking,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { Audio } from 'expo-av';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useMessage } from '../../../src/hooks/useAIGenerate';
import { useGroupMessage, formatSigners, groupShareUrl } from '../../../src/hooks/useGroupMessages';
import { deleteMessage, markMessageSent } from '../../../src/services/messages.service';
import { useAuthStore } from '../../../src/stores/authStore';
import { useCreateStore } from '../../../src/stores/createStore';
import { buildSignatureText, getSignatureLabels } from '../../../src/utils/signature';
import { Colors, Typography, Spacing, Radii, Shadows } from '../../../src/constants/theme';
import { useColors } from '../../../src/hooks/useColors';
import { BackHeader } from '../../../src/components/ui/BackHeader';
import type { MusicStatus } from '../../../src/types/models';

const FORMAT_EMOJI: Record<string, string> = { song: '🎵', poem: '✍️', message: '💬', joke: '✨' };

// ── Mini lecteur audio ────────────────────────────────────────────────────────
function MiniAudioPlayer({ audioUrl, musicStatus }: { audioUrl: string | null; musicStatus: MusicStatus }) {
  const { t } = useTranslation();
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const soundRef = useRef<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);

  useEffect(() => {
    Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true, staysActiveInBackground: false });
    return () => { soundRef.current?.unloadAsync(); };
  }, []);

  if (musicStatus === 'generating' || musicStatus === 'queued') {
    return (
      <View style={styles.audioBar}>
        <ActivityIndicator size="small" color={Colors.white} />
        <Text style={styles.audioBarText}>
          {musicStatus === 'queued' ? t('message.audioQueued') : t('message.audioGenerating')}
        </Text>
      </View>
    );
  }
  if (musicStatus === 'failed') {
    return (
      <View style={[styles.audioBar, { backgroundColor: 'rgba(0,0,0,0.25)' }]}>
        <Text style={styles.audioBarText}>{t('message.audioFailed')}</Text>
      </View>
    );
  }
  if (!audioUrl || musicStatus !== 'ready') return null;

  const togglePlay = async () => {
    if (!soundRef.current) {
      const { sound } = await Audio.Sound.createAsync(
        { uri: audioUrl },
        { shouldPlay: true },
        (status) => {
          if (!status.isLoaded) return;
          setPositionMs(status.positionMillis ?? 0);
          setDurationMs(status.durationMillis ?? 0);
          if (status.didJustFinish) { setIsPlaying(false); setPositionMs(0); }
        },
      );
      soundRef.current = sound;
      setIsPlaying(true);
    } else {
      if (isPlaying) { await soundRef.current.pauseAsync(); setIsPlaying(false); }
      else { await soundRef.current.playAsync(); setIsPlaying(true); }
    }
  };

  const progress = durationMs > 0 ? positionMs / durationMs : 0;
  const fmt = (ms: number) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  return (
    <View style={styles.audioBar}>
      <TouchableOpacity style={styles.miniPlayBtn} onPress={togglePlay}>
        <Text style={{ fontSize: 16 }}>{isPlaying ? '⏸' : '▶'}</Text>
      </TouchableOpacity>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.miniProgress}>
          <View style={[styles.miniProgressFill, { flex: progress || 0.001 }]} />
          <View style={[styles.miniProgressBg, { flex: Math.max(1 - progress, 0.001) }]} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={styles.miniTimeText}>{fmt(positionMs)}</Text>
          <Text style={styles.miniTimeText}>{fmt(durationMs)}</Text>
        </View>
      </View>
    </View>
  );
}

function getShareChannels(t: TFunction) {
  return [
    { id: 'whatsapp', label: 'WhatsApp', emoji: '💬', color: '#25D366' },
    { id: 'sms', label: 'SMS', emoji: '📱', color: Colors.primary },
    { id: 'email', label: 'Email', emoji: '📧', color: '#EA4335' },
    { id: 'qr', label: 'QR Code', emoji: '⬛', color: Colors.onSurface },
    { id: 'copy', label: t('message.copy'), emoji: '📋', color: Colors.onSurfaceVariant },
  ];
}

export default function MessageDetailScreen() {
  const C = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation();
  const SHARE_CHANNELS = useMemo(() => getShareChannels(t), [t]);
  const profile = useAuthStore((s) => s.profile);
  const [sending, setSending] = useState(false);
  const [photoShape, setPhotoShape] = useState<'square' | 'round'>('square');

  const { data: message, isLoading } = useMessage(id ?? null);
  const { data: groupData } = useGroupMessage(id ?? null);
  const groupSignatures = groupData?.signatures ?? [];

  const showSig = profile?.show_signature !== false;
  const sigLabels = showSig ? getSignatureLabels(i18n.language) : null;

  const deleteMutation = useMutation({
    mutationFn: () => deleteMessage(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      router.back();
    },
  });

  const handleDelete = () => {
    Alert.alert(
      t('message.deleteTitle'),
      t('message.deleteDesc'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('creations.deleteTitle'), style: 'destructive', onPress: () => deleteMutation.mutate() },
      ],
    );
  };

  const handleShare = async (channelId: string) => {
    if (!message) return;

    if (channelId === 'qr') {
      const store = useCreateStore.getState();
      store.setGeneratedContent(message.content);
      store.setSavedMessageId(message.id);
      router.push(`/(app)/qr/${message.id}` as never);
      return;
    }

    const emoji = FORMAT_EMOJI[message.format] ?? '💬';
    const baseText = `${emoji} ${t('message.forContact', { name: message.contact_name })}\n\n${message.content}`;
    const text = showSig ? baseText + buildSignatureText(i18n.language) : baseText;

    try {
      setSending(true);
      if (channelId === 'whatsapp') {
        const url = `whatsapp://send?text=${encodeURIComponent(text)}`;
        const ok = await Linking.canOpenURL(url);
        if (ok) await Linking.openURL(url);
        else await Share.share({ message: text });
      } else if (channelId === 'sms') {
        await Linking.openURL(`sms:?body=${encodeURIComponent(text)}`);
      } else if (channelId === 'email') {
        const subject = encodeURIComponent(t('message.emailSubject', { name: message.contact_name }));
        await Linking.openURL(`mailto:?subject=${subject}&body=${encodeURIComponent(text)}`);
      } else if (channelId === 'copy') {
        await Share.share({ message: text });
      }
      await markMessageSent(message.id, channelId);
      queryClient.invalidateQueries({ queryKey: ['messages', message.id] });
      queryClient.invalidateQueries({ queryKey: ['messages'] });
    } catch {
      // user cancelled
    } finally {
      setSending(false);
    }
  };

  const handleEdit = () => {
    if (!message) return;
    const store = useCreateStore.getState();
    store.setContact(message.contact_id, message.contact_name, message.relation);
    store.setFormat(message.format);
    store.setTone(message.tone);
    store.setGeneratedContent(message.content);
    store.setSavedMessageId(message.id);
    store.bumpSessionKey();
    router.push({ pathname: '/(app)/create/preview', params: { fromTemplate: '1' } } as never);
  };

  const styles = useMemo(() => makeStyles(C), [C]);

  if (isLoading || !message) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <BackHeader title="Message" />
        <View style={styles.loadingCenter}>
          <Text style={styles.loadingText}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isSong = message.format === 'song';
  const isPoem = message.format === 'poem';
  const contentParts = (isSong || isPoem)
    ? message.content.split(/\n{2,}/)
    : [message.content];

  const date = new Date(message.created_at);
  const dateLabel = date.toLocaleDateString(i18n.language, {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Topbar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
          <Text style={[styles.backLinkText, { color: Colors.onSurface }]}>‹ {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.topbarTitle} numberOfLines={1}>
          {t('message.forContact', { name: message.contact_name })}
        </Text>
        <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
          <Text style={styles.deleteBtnText}>🗑</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* ── Hero ───────────────────────────────────── */}
        <LinearGradient
          colors={message.status === 'sent'
            ? ['#9b6bb5', '#5e2d80']
            : ['#b0abb3', '#79757c']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <Text style={styles.heroEmoji}>{FORMAT_EMOJI[message.format] ?? '💬'}</Text>
          <Text style={styles.heroName}>{t('message.forContact', { name: message.contact_name })}</Text>
          <View style={styles.heroBadgeRow}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>{t(`create.formats.${message.format}`)}</Text>
            </View>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>{t(`creations.tones.${message.tone}`)}</Text>
            </View>
            <View style={[styles.heroBadge, message.status === 'sent' && styles.heroBadgeSent]}>
              <Text style={styles.heroBadgeText}>
                {message.status === 'sent' ? t('message.sentBadge') : t('creations.status.draft')}
              </Text>
            </View>
          </View>
          <Text style={styles.heroDate}>{dateLabel}</Text>
        </LinearGradient>

        {/* ── Reprendre la main pour retravailler le message ── */}
        <TouchableOpacity style={[styles.editBtn, { backgroundColor: C.primary }]} onPress={handleEdit} activeOpacity={0.85}>
          <Text style={styles.editBtnText}>{t('message.editBtn')}</Text>
        </TouchableOpacity>

        {/* ── Lecteur audio (chansons + messages avec musique) ── */}
        {(isSong || message.audio_url) && (
          <MiniAudioPlayer audioUrl={message.audio_url} musicStatus={message.music_status} />
        )}

        {/* ── Photo attachée ───────────────────────────── */}
        {message.photo_url && (
          <View style={styles.photoSection}>
            <View style={styles.photoShapeToggle}>
              <TouchableOpacity
                style={[styles.shapeBtn, photoShape === 'square' && styles.shapeBtnActive]}
                onPress={() => setPhotoShape('square')}
              >
                <Text style={[styles.shapeBtnText, photoShape === 'square' && styles.shapeBtnTextActive]}>{t('message.photoSquare')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.shapeBtn, photoShape === 'round' && styles.shapeBtnActive]}
                onPress={() => setPhotoShape('round')}
              >
                <Text style={[styles.shapeBtnText, photoShape === 'round' && styles.shapeBtnTextActive]}>{t('message.photoRound')}</Text>
              </TouchableOpacity>
            </View>
            {photoShape === 'square' ? (
              <View style={styles.photoCard}>
                <Image source={{ uri: message.photo_url }} style={styles.photoImg} resizeMode="cover" />
              </View>
            ) : (
              <View style={styles.photoRoundWrapper}>
                <Image source={{ uri: message.photo_url }} style={styles.photoRound} resizeMode="cover" />
              </View>
            )}
          </View>
        )}

        {/* ── Contenu ─────────────────────────────────── */}
        <View style={styles.contentCard}>
          {contentParts.map((part, i) => (
            <View key={i}>
              <Text style={styles.contentText}>{part.trim()}</Text>
              {i < contentParts.length - 1 && <View style={styles.divider} />}
            </View>
          ))}
        </View>

        {/* ── Signature bannière ───────────────────────── */}
        {showSig && sigLabels && (
          <View style={styles.signatureBanner}>
            <Text style={styles.sigMain}>{sigLabels.main}</Text>
            <Text style={styles.sigCta}>
              {sigLabels.cta}{' '}
              <Text style={styles.sigUrl}>{sigLabels.url}</Text>
            </Text>
          </View>
        )}

        {/* ── Co-signataires ───────────────────────────── */}
        {groupSignatures.length > 0 && (
          <View style={styles.groupBlock}>
            <Text style={styles.groupBlockTitle}>{t('message.coSigners')}</Text>
            <Text style={styles.groupBlockNames}>{formatSigners(groupSignatures, 5)}</Text>
            {groupSignatures.some((s) => s.signer_note) && (
              <View style={styles.notesBlock}>
                {groupSignatures.filter((s) => s.signer_note).map((s, i) => (
                  <Text key={i} style={styles.noteItem}>
                    <Text style={styles.noteSigner}>{s.signer_name} :</Text> {s.signer_note}
                  </Text>
                ))}
              </View>
            )}
            <TouchableOpacity
              style={styles.copySignersBtn}
              onPress={() => {
                const names = groupSignatures.map((s) => s.signer_name).join(', ');
                Share.share({ message: t('message.fromAll', { names }) });
              }}
            >
              <Text style={styles.copySignersBtnText}>{t('message.copySignersList')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Partage ──────────────────────────────────── */}
        <Text style={styles.sectionLabel}>{t('message.sendVia')}</Text>
        <View style={styles.shareGrid}>
          {SHARE_CHANNELS.map((ch) => (
            <TouchableOpacity
              key={ch.id}
              style={[styles.shareBtn, sending && { opacity: 0.5 }]}
              onPress={() => handleShare(ch.id)}
              disabled={sending}
              activeOpacity={0.8}
            >
              <View style={[styles.shareIcon, { backgroundColor: ch.color + '18' }]}>
                <Text style={styles.shareEmoji}>{ch.emoji}</Text>
              </View>
              <Text style={styles.shareLabel}>{ch.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  loadingCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurfaceVariant,
  },

  photoSection: {
    marginHorizontal: Spacing[4],
    marginBottom: Spacing[3],
    alignItems: 'center',
    gap: 12,
  },
  photoShapeToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainer,
    borderRadius: Radii.full,
    padding: 3,
    gap: 2,
  },
  shapeBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: Radii.full,
  },
  shapeBtnActive: {
    backgroundColor: Colors.white,
    ...Shadows.sm,
  },
  shapeBtnText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
  },
  shapeBtnTextActive: {
    color: Colors.onSurface,
  },
  photoCard: {
    width: '100%',
    borderRadius: Radii.xl,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: Colors.outlineVariant,
  },
  photoImg: {
    width: '100%',
    height: 280,
  },
  photoRoundWrapper: {
    width: 240,
    height: 240,
    borderRadius: 120,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: Colors.outlineVariant,
    ...Shadows.md,
  },
  photoRound: {
    width: 240,
    height: 240,
  },

  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[4],
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: C.primaryContainer,
    backgroundColor: Colors.surfaceContainerLow,
  },
  backLink: { justifyContent: 'center', minWidth: 70 },
  backLinkText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },
  topbarTitle: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['2xl'],
    color: Colors.onSurface,
    textAlign: 'center',
  },
  deleteBtn: { minWidth: 70, height: 32, alignItems: 'flex-end', justifyContent: 'center' },
  deleteBtnText: { fontSize: 20 },

  content: { paddingBottom: 80 },

  hero: {
    margin: Spacing[4],
    borderRadius: Radii['2xl'],
    padding: Spacing[6],
    alignItems: 'center',
    gap: 10,
    ...Shadows.lg,
  },
  heroEmoji: { fontSize: 52 },
  heroName: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['3xl'],
    color: Colors.white,
    textAlign: 'center',
  },
  heroBadgeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  heroBadge: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  heroBadgeSent: { backgroundColor: 'rgba(255,255,255,0.35)' },
  heroBadgeText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.xs,
    color: Colors.white,
  },
  heroDate: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'capitalize',
  },

  editBtn: {
    marginHorizontal: Spacing[4],
    marginBottom: Spacing[4],
    borderRadius: Radii.full,
    paddingVertical: 14,
    alignItems: 'center',
    ...Shadows.sm,
  },
  editBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.md,
    color: Colors.white,
  },

  contentCard: {
    marginHorizontal: Spacing[4],
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    padding: Spacing[5],
    gap: 0,
    ...Shadows.sm,
  },
  contentText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurface,
    lineHeight: 26,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.surfaceContainer,
    marginVertical: 14,
  },

  // Audio player
  audioBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: Spacing[4],
    marginBottom: Spacing[3],
    backgroundColor: C.primary,
    borderRadius: Radii.xl,
    padding: Spacing[4],
  },
  audioBarText: {
    flex: 1,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.white,
  },
  miniPlayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniProgress: { flexDirection: 'row', height: 4, borderRadius: 2, overflow: 'hidden' },
  miniProgressFill: { backgroundColor: Colors.white },
  miniProgressBg: { backgroundColor: 'rgba(255,255,255,0.3)' },
  miniTimeText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: 10,
    color: 'rgba(255,255,255,0.8)',
  },

  signatureBanner: {
    marginHorizontal: Spacing[4],
    marginTop: Spacing[3],
    backgroundColor: '#9b6bb5',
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

  groupBlock: {
    backgroundColor: Colors.surfaceContainer,
    borderRadius: Radii.lg,
    padding: Spacing[3],
    marginTop: Spacing[4],
    gap: 6,
  },
  groupBlockTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.sm,
    color: Colors.onSurface,
  },
  groupBlockNames: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
  },
  notesBlock: { gap: 4, marginTop: 4 },
  noteItem: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
    lineHeight: 18,
  },
  noteSigner: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    color: Colors.onSurface,
  },
  copySignersBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  copySignersBtnText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
  },

  sectionLabel: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: Colors.onSurfaceVariant,
    marginTop: Spacing[6],
    marginBottom: Spacing[3],
    paddingHorizontal: Spacing[4],
  },

  shareGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: Spacing[4],
  },
  shareBtn: { alignItems: 'center', gap: 8 },
  shareIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareEmoji: { fontSize: 26 },
  shareLabel: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
  },
  });
}
