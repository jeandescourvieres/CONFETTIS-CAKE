import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, ActivityIndicator, Modal, Alert, Image } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import i18n from '../../../src/i18n';
import { Colors, Typography, Spacing, Radii, TAB_BAR_CONTENT_HEIGHT } from '../../../src/constants/theme';
import { BackHeader } from '../../../src/components/ui/BackHeader';
import { Button3D } from '../../../src/components/ui/Button3D';
import { FeatureIntroCard } from '../../../src/components/ui/FeatureIntroCard';
import { ContactRow } from '../../../src/components/ContactRow';
import { InspirationPicker } from '../../../src/components/unbirthday/InspirationPicker';
import { UnbirthdayResultCard } from '../../../src/components/unbirthday/UnbirthdayResultCard';
import { useContacts } from '../../../src/hooks/useContacts';
import { useUnbirthdayMessages } from '../../../src/hooks/useUnbirthdayMessages';
import { useUnbirthdayFavorites, useAddUnbirthdayFavorite, useRemoveUnbirthdayFavorite } from '../../../src/hooks/useUnbirthdayFavorites';
import { useRecordUnbirthdaySend } from '../../../src/hooks/useUnbirthdayHistory';
import { pickRandomMessage } from '../../../src/utils/pickRandomMessage';
import { renderMessage } from '../../../src/utils/renderMessage';
import { extractFirstName } from '../../../src/utils/nameHelpers';
import { MODE_IMAGES } from '../../../src/constants/modeImages';
import { shareViaChannel, SHARE_CHANNELS } from '../../../src/utils/shareText';
import type { UnbirthdayInspiration, UnbirthdayLanguage, UnbirthdayMessage, UnbirthdayShareChannel } from '../../../src/types/unbirthday';
import { useUIStore } from '../../../src/stores/uiStore';
import { useAuthStore } from '../../../src/stores/authStore';
import { useCreateStore } from '../../../src/stores/createStore';
import { saveMessage } from '../../../src/services/messages.service';

// Longueur fixe pour l'instant : seule "long" a du contenu. Le jour où
// court/moyen sont ajoutés, cet écran pourra exposer un choix — aucune
// autre partie de l'architecture n'a besoin de changer.
const LONGUEUR = 'long' as const;

type Step = 'contact' | 'inspiration' | 'list' | 'result';

const MODE_EMPLOI_KEYS = [0, 1, 2, 3, 4];

// Écran déjà monté dans la navigation par onglets : on le reconstruit à neuf à chaque sortie,
// pour ne jamais retrouver les saisies d'un contact précédent.
export default function UnbirthdayScreen() {
  const [session, setSession] = useState(0);
  useFocusEffect(useCallback(() => () => setSession((n) => n + 1), []));
  return <UnbirthdayScreenContent key={session} />;
}

function UnbirthdayScreenContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const showToast = useUIStore((s) => s.showToast);
  const user = useAuthStore((s) => s.user);
  const { reset: resetCreateStore, setContact, setOccasion, setGeneratedContent, setSavedMessageId } = useCreateStore();
  const { data: contacts = [] } = useContacts();
  const [isPersonalizing, setIsPersonalizing] = useState(false);

  // Contact deja choisi en amont (ex: depuis "Comment veux-tu ecrire a X ?") :
  // on saute l'etape de selection au lieu de la redemander.
  const { contactId: contactIdParam } = useLocalSearchParams<{ contactId?: string }>();
  const cameWithContact = !!contactIdParam;

  const [step, setStep] = useState<Step>(cameWithContact ? 'inspiration' : 'contact');
  const scrollRef = useRef<ScrollView>(null);
  // Repart du haut a chaque etape : sinon le scroll herite de l'etape
  // precedente (ex: liste faite defiler) laisse la nouvelle vue dans une
  // position incoherente et des boutons du bas semblent inaccessibles.
  useEffect(() => { scrollRef.current?.scrollTo({ y: 0, animated: false }); }, [step]);
  const [search, setSearch] = useState('');
  const [contactId, setContactId] = useState<string | null>(contactIdParam ?? null);
  const [inspiration, setInspiration] = useState<UnbirthdayInspiration | null>(null);
  const [currentMessage, setCurrentMessage] = useState<UnbirthdayMessage | null>(null);
  const [listPreview, setListPreview] = useState<UnbirthdayMessage | null>(null);
  const [editedText, setEditedText] = useState<string | null>(null);
  const [channelPickerVisible, setChannelPickerVisible] = useState(false);

  // Langue automatique : celle de l'appli, jamais affichée à l'utilisateur.
  const langue = ((i18n.language as UnbirthdayLanguage) || 'fr');

  const { data: pack, isLoading: packLoading } = useUnbirthdayMessages(langue);
  const { data: favorites = [] } = useUnbirthdayFavorites();
  const addFavorite = useAddUnbirthdayFavorite();
  const removeFavorite = useRemoveUnbirthdayFavorite();
  const recordSend = useRecordUnbirthdaySend();

  const contact = useMemo(() => contacts.find((c) => c.id === contactId) ?? null, [contacts, contactId]);
  const firstName = contact ? extractFirstName(contact.name) : '';

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter((c) => c.name.toLowerCase().includes(q));
  }, [contacts, search]);

  const pool = useMemo(() => {
    if (!pack || !inspiration) return [];
    return pack[inspiration]?.[LONGUEUR] ?? [];
  }, [pack, inspiration]);

  const displayedText = currentMessage
    ? (editedText ?? renderMessage(currentMessage, firstName))
    : '';

  const currentFavorite = currentMessage
    ? favorites.find((f) => f.message_id === currentMessage.id && f.contact_id === contactId)
    : undefined;

  const handlePickContact = (id: string) => {
    setContactId(id);
    setStep('inspiration');
  };

  const handleSelectMessage = (message: UnbirthdayMessage) => {
    setCurrentMessage(message);
    setEditedText(null);
    setListPreview(null);
    setStep('result');
  };

  const handleAnother = () => {
    if (!currentMessage) return;
    const message = pickRandomMessage(pool, currentMessage.id);
    if (!message) return;
    setCurrentMessage(message);
    setEditedText(null);
  };

  const handleToggleFavorite = () => {
    if (!currentMessage) return;
    if (currentFavorite) {
      removeFavorite.mutate(currentFavorite.id);
    } else {
      addFavorite.mutate({
        contact_id: contactId,
        message_id: currentMessage.id,
        inspiration: currentMessage.inspiration,
        langue: currentMessage.langue,
        longueur: currentMessage.longueur,
        texte_snapshot: displayedText,
      });
    }
  };

  const handleSaveEdit = (newText: string) => {
    setEditedText(newText);
  };

  const handleCopy = async () => {
    const ok = await shareViaChannel('copy', displayedText);
    if (ok) showToast(t('unbirthday.copy.success'), 'success');
  };

  const handlePickChannel = async (channelId: UnbirthdayShareChannel) => {
    setChannelPickerVisible(false);
    if (!currentMessage || !contact) return;
    const ok = await shareViaChannel(channelId, displayedText, {
      phone: contact.phone,
      email: contact.email,
      subject: t('unbirthday.title'),
    });
    if (ok && contactId) {
      recordSend.mutate({
        contact_id: contactId,
        message_id: currentMessage.id,
        inspiration: currentMessage.inspiration,
        langue: currentMessage.langue,
        longueur: currentMessage.longueur,
        channel: channelId,
      });
    }
  };

  const handlePersonalize = async () => {
    if (isPersonalizing) return;
    if (!user || !contact || !currentMessage) {
      Alert.alert(t('common.error'), !contact ? 'Contact introuvable (diagnostic : contact)' : !currentMessage ? 'Message introuvable (diagnostic : message)' : 'Session introuvable (diagnostic : user)');
      return;
    }
    setIsPersonalizing(true);
    try {
      const saved = await Promise.race([saveMessage(user.id, {
        contact_id: contact.id,
        contact_name: contact.name,
        format: 'message',
        tone: 'playful',
        content: displayedText,
        relation: contact.relation,
      }), new Promise<never>((_, rej) => setTimeout(() => rej(new Error('Délai dépassé lors de l\'enregistrement (diagnostic : saveMessage)')), 15000))]);
      resetCreateStore();
      setContact(contact.id, contact.name, contact.relation, contact.phone ?? null, contact.email ?? null, contact.civilite ?? null);
      setOccasion('unbirthday');
      setGeneratedContent(displayedText);
      setSavedMessageId(saved.id);
      useCreateStore.getState().bumpSessionKey(); // nouveau message : l'aperçu repart de zéro
      router.push({ pathname: '/(app)/create/preview', params: { fromTemplate: '1' } } as never);
    } catch (err) {
      Alert.alert(t('common.error'), err instanceof Error ? err.message : t('create.alertTemplateError'));
    } finally {
      setIsPersonalizing(false);
    }
  };

  const headerTitle = step === 'list'
    ? t('unbirthday.listTitle', 'Choisis ton message')
    : t('unbirthday.pageTitle');
  // Numérotation « 1) / 2) » seulement si l'utilisateur doit aussi choisir le contact
  const num = (n: number) => (cameWithContact ? '' : `${n}) `);
  const heroBlock = (
    <>
            <Image source={MODE_IMAGES.tileUnbirthday} style={{ height: 225, aspectRatio: 3 / 2, maxWidth: '100%', alignSelf: 'center', borderRadius: 18, marginBottom: Spacing[3] }} resizeMode="cover" />
            <View style={{ backgroundColor: '#BE185D', borderRadius: 18, borderWidth: 3, borderColor: '#F9A8D4', paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: Spacing[3], shadowColor: '#BE185D', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}>
              <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 34 }}>🎈</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: '#FFFFFF', lineHeight: 26 }}>{t('unbirthday.heroTitle')}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.base, color: '#FFFFFF', lineHeight: 22, marginTop: 4 }}>{t('unbirthday.heroSub')}</Text>
              </View>
            </View>
            <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18, marginBottom: 12 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                {t('unbirthday.inspirationIntro')}
              </Text>
            </View>
            {i18n.language === 'fr' ? (
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 14, color: Colors.onSurfaceVariant, lineHeight: 21, marginBottom: Spacing[3] }}>
                {t('unbirthday.inspirationHelp')}
              </Text>
            ) : null}
    </>
  );

  const handleBack = step === 'result'
    ? () => setStep('list')
    : step === 'list'
    ? () => setStep('inspiration')
    : step === 'inspiration' && !cameWithContact
    ? () => setStep('contact')
    : undefined;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BackHeader title={headerTitle} onBack={handleBack} />
      <ScrollView ref={scrollRef} contentContainerStyle={[styles.content, { paddingBottom: 80 + TAB_BAR_CONTENT_HEIGHT + insets.bottom }]}>
        {step === 'contact' && (
          <>
            {heroBlock}
            <FeatureIntroCard
              introText={t('unbirthday.introText')}
              modeEmploiLines={MODE_EMPLOI_KEYS.map((i) => t(`unbirthday.modeEmploi.${i}`))}
              accentColor="#DB2777"
              backgroundColor="#FCE7F3"
              containerStyle={{ marginBottom: Spacing[3] }}
            />
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: Colors.onSurface, marginBottom: Spacing[2] }}>
              {num(1)}{t('unbirthday.contactTitle')}
            </Text>
            <TextInput
              style={styles.search}
              placeholder={t('contacts.search')}
              placeholderTextColor={Colors.outlineVariant}
              value={search}
              onChangeText={setSearch}
            />
            <View style={styles.contactList}>
              {filteredContacts.map((c) => (
                <ContactRow key={c.id} contact={c} onPress={() => handlePickContact(c.id)} />
              ))}
            </View>
          </>
        )}

        {step === 'inspiration' && (
          <>
            {heroBlock}
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: Colors.onSurface, marginBottom: Spacing[2] }}>
              {num(2)}{t('unbirthday.inspirationTitle')}
            </Text>
            <InspirationPicker value={inspiration} onChange={setInspiration} />
            <View style={{ marginTop: Spacing[4] }}>
              <Button3D
                label={packLoading ? '…' : t('unbirthday.generate')}
                onPress={() => {
                  if (!pool.length) { showToast(t('unbirthday.empty.noMessages'), 'error'); return; }
                  setStep('list');
                }}
                disabled={!inspiration || packLoading}
                fullWidth
              />
            </View>
            {packLoading && <ActivityIndicator style={{ marginTop: Spacing[3] }} color={Colors.primary} />}
          </>
        )}

        {step === 'list' && (
          <View style={{ gap: Spacing[2] }}>
            <Text style={styles.listCount}>{t('msgLib.messagesCount', { count: pool.length })}</Text>
            {pool.map((item) => {
              const filled = renderMessage(item, firstName);
              // Le titre ("Joyeux non-anniversaire") est identique pour tous les
              // messages d'un meme ton -- on saute plutot la salutation d'ouverture
              // (1er paragraphe) pour montrer directement la partie qui les distingue.
              const paragraphs = filled.split('\n');
              const preview = paragraphs.length > 1 ? paragraphs.slice(1).join(' ') : filled;
              return (
                <View key={item.id} style={styles.msgCard}>
                  <Text style={styles.msgPreview} numberOfLines={4}>{preview}</Text>
                  <View style={styles.msgBtnRow}>
                    <TouchableOpacity onPress={() => setListPreview(item)} activeOpacity={0.75}>
                      <Text style={styles.seeMoreBtn}>{t('msgLib.viewBtn')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.useBtn} onPress={() => handleSelectMessage(item)} activeOpacity={0.85}>
                      <Text style={styles.useBtnText}>{t('msgLib.useBtn')}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {step === 'result' && currentMessage && (
          <>
            <UnbirthdayResultCard
              title={currentMessage.title}
              text={displayedText}
              isFavorite={!!currentFavorite}
              onToggleFavorite={handleToggleFavorite}
              onAnother={handleAnother}
              onSaveEdit={handleSaveEdit}
              onCopy={handleCopy}
              onShare={() => setChannelPickerVisible(true)}
            />
            {/* Zone 1 : envoyer tel quel */}
            <View style={{ backgroundColor: '#ECFDF5', borderRadius: Radii.xl, borderWidth: 3, borderColor: '#16A34A', padding: Spacing[4], gap: 10, marginTop: Spacing[3] }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#166534', textAlign: 'center' }}>{t('unbirthday.action.likeTitle')}</Text>
              <TouchableOpacity
                style={{ borderRadius: Radii.full, backgroundColor: '#16A34A', paddingVertical: 14, alignItems: 'center' }}
                onPress={() => setChannelPickerVisible(true)}
                activeOpacity={0.85}
              >
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#FFFFFF' }}>{t('unbirthday.action.sendBtn')}</Text>
              </TouchableOpacity>
            </View>

            {/* Zone 2 : personnaliser avant d'envoyer */}
            <View style={{ backgroundColor: '#F5F3FF', borderRadius: Radii.xl, borderWidth: 3, borderColor: '#7C3AED', padding: Spacing[4], gap: 10, marginTop: Spacing[3] }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#4C1D95', textAlign: 'center' }}>{t('unbirthday.action.customTitle')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, textAlign: 'center', lineHeight: 20 }}>{t('unbirthday.action.customSub')}</Text>
              <TouchableOpacity
                style={{ borderRadius: Radii.full, backgroundColor: '#7C3AED', paddingVertical: 14, alignItems: 'center', opacity: isPersonalizing ? 0.6 : 1 }}
                onPress={handlePersonalize}
                activeOpacity={0.85}
                disabled={isPersonalizing}
              >
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#FFFFFF' }}>{t('unbirthday.action.customBtn')}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>

      <Modal visible={!!listPreview} transparent animationType="slide" onRequestClose={() => setListPreview(null)}>
        <TouchableOpacity style={styles.previewModalOverlay} activeOpacity={1} onPress={() => setListPreview(null)}>
          <TouchableOpacity activeOpacity={1} style={[styles.previewModalCard, { maxHeight: '80%', paddingBottom: 24 + insets.bottom }]}>
            <Text style={styles.previewModalTitle}>{t('msgLib.modalTitle')}</Text>
            <ScrollView style={{ flexShrink: 1 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.previewModalText}>{listPreview ? renderMessage(listPreview, firstName) : ''}</Text>
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <TouchableOpacity style={styles.previewModalBtnOutline} onPress={() => setListPreview(null)}>
                <Text style={styles.previewModalBtnOutlineText}>{t('msgLib.close')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.previewModalBtnFilled}
                onPress={() => { if (listPreview) handleSelectMessage(listPreview); }}
              >
                <Text style={styles.previewModalBtnFilledText}>{t('msgLib.useBtn')}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <Modal visible={channelPickerVisible} transparent animationType="fade" onRequestClose={() => setChannelPickerVisible(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setChannelPickerVisible(false)}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('unbirthday.share.channelPicker.title')}</Text>
            {SHARE_CHANNELS.filter((c) => c.id !== 'copy').map((channel) => (
              <TouchableOpacity
                key={channel.id}
                style={styles.channelRow}
                onPress={() => handlePickChannel(channel.id)}
              >
                <Text style={styles.channelEmoji}>{channel.emoji}</Text>
                <Text style={styles.channelLabel}>{t(channel.labelKey)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing[4], paddingBottom: 80, gap: Spacing[2] },
  search: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    backgroundColor: Colors.white,
    borderRadius: Radii.lg,
    paddingHorizontal: Spacing[3],
    paddingVertical: 10,
    color: Colors.onSurface,
    marginBottom: Spacing[2],
  },
  contactList: { gap: 0 },
  listCount: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
    marginBottom: Spacing[1],
  },
  msgCard: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    padding: 14,
    gap: 8,
  },
  msgPreview: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    lineHeight: 18,
    color: Colors.onSurfaceVariant,
  },
  msgBtnRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  seeMoreBtn: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.primary },
  useBtn: { borderRadius: Radii.full, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: Colors.primary },
  useBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.white },
  previewModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  previewModalCard: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 36 },
  previewModalTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.lg, marginBottom: 12, color: Colors.onSurface },
  previewModalText: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, lineHeight: 22, color: Colors.onSurface },
  previewModalBtnOutline: { flex: 1, borderRadius: Radii.full, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: Colors.outline },
  previewModalBtnOutlineText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurface },
  previewModalBtnFilled: { flex: 1, borderRadius: Radii.full, paddingVertical: 12, alignItems: 'center', backgroundColor: Colors.primary },
  previewModalBtnFilledText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.white },
  personalizeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: Spacing[3],
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: Radii.full,
    paddingVertical: 12,
  },
  personalizeBtnEmoji: { fontSize: 18 },
  personalizeBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: Colors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: Spacing[5],
  },
  modalCard: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    padding: Spacing[4],
    gap: Spacing[1],
  },
  modalTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.lg,
    color: Colors.onSurface,
    marginBottom: Spacing[2],
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    paddingVertical: 12,
  },
  channelEmoji: { fontSize: 22 },
  channelLabel: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.base,
    color: Colors.onSurface,
  },
});
