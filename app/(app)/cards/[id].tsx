import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Dimensions, ActivityIndicator, Share, Alert, Image,
} from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../../src/services/supabase';
import { Config } from '../../../src/constants/config';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useCardTemplate } from '../../../src/hooks/useCards';
import { useAuthStore } from '../../../src/stores/authStore';
import { useContact } from '../../../src/hooks/useContacts';
import { CardComposer } from '../../../src/components/cards/CardComposer';
import { Colors, Typography, Spacing, Radii, Shadows } from '../../../src/constants/theme';
import { useCreateStore } from '../../../src/stores/createStore';
import { useColors } from '../../../src/hooks/useColors';
import { CardBackgroundPicker } from '../../../src/components/cards/CardBackgroundPicker';
import { BackHeader } from '../../../src/components/ui/BackHeader';
import { SwipeHint } from '../../../src/components/ui/SwipeHint';
import { cardBackgroundUrl } from '../../../src/constants/cardBackgrounds';
import { extractFirstName } from '../../../src/utils/nameHelpers';

const { width: W } = Dimensions.get('window');

// Hauteur de la carte : format portrait 9/16, ajustée à la largeur disponible
const CARD_W = W;
const CARD_H = CARD_W * (16 / 9);

// Tailles de photo — mêmes valeurs que docs/card.html (sizePx)
const PHOTO_SIZE_PX: Record<'sm' | 'md' | 'lg', number> = { sm: 66, md: 90, lg: 140 };

// Écran déjà monté dans la navigation par onglets : on le reconstruit à neuf à chaque sortie,
// pour ne jamais retrouver les saisies (message, photo, musique…) d'un contact précédent.
// Réglage simple de la taille d'un texte : petit / normal / grand
function SizeRow({ value, onChange }: { value: 's' | 'm' | 'l'; onChange: (v: 's' | 'm' | 'l') => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
      {([['s', 13], ['m', 17], ['l', 22]] as const).map(([k, fs]) => (
        <TouchableOpacity
          key={k}
          onPress={() => onChange(k)}
          activeOpacity={0.8}
          style={{ width: 44, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: value === k ? '#7C3AED' : Colors.outlineVariant, backgroundColor: value === k ? '#EDE9FE' : Colors.white }}
        >
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: fs, color: value === k ? '#7C3AED' : Colors.onSurfaceVariant }}>A</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function CardPreviewScreen() {
  const [session, setSession] = useState(0);
  useFocusEffect(useCallback(() => {
    return () => {
      setSession((n) => n + 1);
      useCreateStore.getState().setGeneratedContent('');
    };
  }, []));
  return <CardEditor key={session} />;
}

function CardEditor() {
  const { t } = useTranslation();
  const C = useColors();
  const router = useRouter();
  const { id, contactName: paramName, contactId, senderName: paramSender, morse: paramMorse, noName: paramNoName, bgImg: paramBgImg, bgPhoto: paramBgPhoto } = useLocalSearchParams<{
    id: string;
    contactName?: string;
    contactId?: string;
    senderName?: string;
    morse?: string;
    noName?: string;
    bgImg?: string;
    bgPhoto?: string;
  }>();
  const noName = paramNoName === '1'; // carte sans prénom ni âge
  const [senderName, setSenderName] = useState(paramSender ?? '');
  // Tailles des textes : s / m / l
  type TxtSize = 's' | 'm' | 'l';
  const [nameSize, setNameSize] = useState<TxtSize>('m');
  const [titleSize, setTitleSize] = useState<TxtSize>('m');
  const [msgSize, setMsgSize] = useState<TxtSize>('m');
  const [fromSize, setFromSize] = useState<TxtSize>('m');
  const SZ_MULT: Record<TxtSize, number> = { s: 0.8, m: 1, l: 1.3 };
  const [cardMusic, setCardMusic] = useState<string>('aucune');
  const [cardAnim, setCardAnim]   = useState<string>('confetti');
  const [morseMode,    setMorseMode]    = useState<boolean>(paramMorse === '1');
  const [cardMsgBg,    setCardMsgBg]    = useState<string>('');
  const [cardTitle,    setCardTitle]    = useState<string>('');
  const [cardBg,       setCardBg]       = useState<string>('');
  const [cardBgImg,    setCardBgImg]    = useState<string>(paramBgImg ?? ''); // fond paysage / thème, ou 'photo'
  const [cardBgPhoto,  setCardBgPhoto]  = useState<string>(paramBgPhoto ?? ''); // URL de « ma photo » en fond
  const bgImageUri = cardBgImg === 'photo' ? cardBgPhoto : (cardBgImg ? cardBackgroundUrl(cardBgImg) : '');

  const CARD_ANIMS = [
    { key: 'confetti',  emoji: '🎊', label: t('festif.anims.confetti')  },
    { key: 'hearts',    emoji: '❤️', label: t('festif.anims.hearts')    },
    { key: 'stars',     emoji: '⭐', label: t('festif.anims.stars')     },
    { key: 'snow',      emoji: '❄️', label: t('festif.anims.snow')      },
    { key: 'balloons',  emoji: '🎈', label: t('festif.anims.balloons')  },
    { key: 'flowers',   emoji: '🌸', label: t('festif.anims.flowers')   },
    { key: 'fireworks', emoji: '🎆', label: t('festif.anims.fireworks') },
    { key: 'none',      emoji: '🚫', label: t('festif.anims.none')      },
  ];
  const profile = useAuthStore((s) => s.profile);
  const [cardPhotoUri,   setCardPhotoUri]   = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [cardPhotoSize,  setCardPhotoSize]  = useState<'sm'|'md'|'lg'>('md');
  const [cardPhotoShape, setCardPhotoShape] = useState<'round'|'square'>('round');

  const CARD_MUSIC = [
    { key: 'aucune',     emoji: '🔇', label: t('festif.music.aucune')     },
    { key: 'festif',     emoji: '🎉', label: t('festif.music.festif')     },
    { key: 'piano',      emoji: '🎹', label: t('festif.music.piano')      },
    { key: 'guitare',    emoji: '🎸', label: t('festif.music.guitare')    },
    { key: 'romantique', emoji: '💕', label: t('festif.music.romantique') },
    { key: 'tendre',     emoji: '💛', label: t('festif.music.tendre')     },
    { key: 'jazz',       emoji: '🎷', label: t('festif.music.jazz')       },
    { key: 'classique',  emoji: '🎻', label: t('festif.music.classique')  },
  ];

  const PERSONAL_MSG_MAX = 220; // ≈ 5 lignes sur la carte
  const { data: template, isLoading, isError } = useCardTemplate(id);
  // Titre : pré-rempli avec l'en-tête par défaut du modèle (modifiable)
  const titleInitDone = useRef(false);
  useEffect(() => {
    const prefix = template?.text_style?.config?.prefix;
    if (!titleInitDone.current && prefix) {
      titleInitDone.current = true;
      setCardTitle(String(prefix).slice(0, 30));
    }
  }, [template]);
  const { data: contactData } = useContact(contactId ?? '');
  const [recipientName, setRecipientName] = useState(() => (noName ? '' : extractFirstName(paramName ?? '')));
  const [nameEditing, setNameEditing] = useState(false);
  const [recipientAge, setRecipientAge] = useState<number | undefined>(() => {
    if (!contactId) return undefined;
    return undefined;
  });
  const generatedMessage = useCreateStore((s) => s.generatedContent);
  const [personalMessage, setPersonalMessage] = useState(() => generatedMessage?.trim() ?? '');

  // Resynchronise destinataire/expéditeur si on revient sur cet écran (même template) pour un autre contact
  React.useEffect(() => {
    setRecipientName(noName ? '' : extractFirstName(paramName ?? ''));
    setSenderName(paramSender ?? '');
  }, [contactId, paramName, paramSender, noName]);

  // Pré-remplit le prénom depuis le contact si le param URL était vide
  React.useEffect(() => {
    if (!noName && !recipientName && contactData?.name) {
      setRecipientName(extractFirstName(contactData.name));
    }
  }, [contactData]);

  // Calcule l'âge depuis la date de naissance du contact
  React.useEffect(() => {
    if (noName || !contactData?.birthday) return;
    const birth = new Date(contactData.birthday);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age--;
    setRecipientAge(age);
  }, [contactData?.birthday]);

  const uploadCardPhoto = async (localUri: string): Promise<string> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error(t('festif.notAuthenticated'));
    const ext = localUri.toLowerCase().includes('.png') ? 'png' : 'jpg';
    const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
    const path = `${session.user.id}/card-${Date.now()}.${ext}`;
    const formData = new FormData();
    formData.append('file', { uri: localUri, type: contentType, name: `photo.${ext}` } as any);
    const response = await fetch(
      `${Config.supabaseUrl}/storage/v1/object/contact-avatars/${path}`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'apikey': Config.supabaseAnonKey,
          'x-upsert': 'true',
        },
        body: formData,
      }
    );
    if (!response.ok) throw new Error(t('festif.uploadFailed', { status: response.status }));
    const { data: { publicUrl } } = supabase.storage.from('contact-avatars').getPublicUrl(path);
    return publicUrl;
  };

  const handlePickCardPhoto = useCallback(() => {
    Alert.alert(t('festif.photoAlertTitle'), t('festif.photoAlertMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('festif.photoTakeSelfie'),
        onPress: async () => {
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status !== 'granted') return;
          const result = await ImagePicker.launchCameraAsync({ cameraType: ImagePicker.CameraType.front, allowsEditing: false, quality: 0.8 });
          if (!result.canceled && result.assets[0]) {
            setIsUploadingPhoto(true);
            try { const url = await uploadCardPhoto(result.assets[0].uri); setCardPhotoUri(url); }
            catch (e) { Alert.alert(t('festif.uploadErrorTitle'), e instanceof Error ? e.message : String(e)); }
            finally { setIsUploadingPhoto(false); }
          }
        },
      },
      {
        text: t('festif.photoChooseGallery'),
        onPress: async () => {
          const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== 'granted') return;
          const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: false, quality: 0.8 });
          if (!result.canceled && result.assets[0]) {
            setIsUploadingPhoto(true);
            try { const url = await uploadCardPhoto(result.assets[0].uri); setCardPhotoUri(url); }
            catch (e) { Alert.alert(t('festif.uploadErrorTitle'), e instanceof Error ? e.message : String(e)); }
            finally { setIsUploadingPhoto(false); }
          }
        },
      },
      {
        text: t('festif.photoProfilePhoto'),
        onPress: () => { if (profile?.avatar_url) setCardPhotoUri(profile.avatar_url); },
      },
      {
        text: t('festif.photoContactPhoto'),
        onPress: () => { if (contactData?.avatar_url) setCardPhotoUri(contactData.avatar_url); },
      },
      cardPhotoUri ? { text: t('festif.photoDelete'), style: 'destructive' as const, onPress: () => setCardPhotoUri(null) } : null,
    ].filter(Boolean) as any);
  }, [profile, contactData, cardPhotoUri, t]);

  const buildShareText = useCallback(() => {
    const params = new URLSearchParams({ id });
    if (recipientName) params.set('name', recipientName);
    if (recipientAge)  params.set('age', String(recipientAge));
    if (personalMessage.trim()) params.set('msg', personalMessage.trim());
    if (senderName.trim()) params.set('from', senderName.trim());
    if (cardMusic && cardMusic !== 'aucune') params.set('bg', cardMusic);
    if (cardPhotoUri) {
      params.set('photo', cardPhotoUri);
      params.set('photo_size', cardPhotoSize);
      params.set('photo_shape', cardPhotoShape);
    }
    if (cardAnim) params.set('anim', cardAnim);
    if (morseMode) params.set('morse', '1');
    if (cardMsgBg) params.set('msg_bg', cardMsgBg);
    if (cardBg) params.set('card_bg', cardBg);
    if (cardBgImg === 'photo' && cardBgPhoto) params.set('bg_photo', cardBgPhoto);
    else if (cardBgImg && cardBgImg !== 'photo') params.set('bg_img', cardBgImg);
    if (cardTitle.trim()) params.set('title', cardTitle.trim());
    if (nameSize !== 'm') params.set('ns', nameSize);
    if (titleSize !== 'm') params.set('ts', titleSize);
    if (msgSize !== 'm') params.set('ms', msgSize);
    if (fromSize !== 'm') params.set('fs', fromSize);
    const cardLink = `https://cartes.confetticake.fr/card.html?${params.toString()}`;
    if (morseMode) {
      return recipientName
        ? t('festif.shareMorseWithName', { name: recipientName, link: cardLink })
        : t('festif.shareMorseNoName', { link: cardLink });
    }
    return recipientName
      ? t('festif.shareCardWithName', { name: recipientName, link: cardLink })
      : t('festif.shareCardNoName', { link: cardLink });
  }, [nameSize, titleSize, msgSize, fromSize, recipientName, recipientAge, id, generatedMessage, senderName, cardPhotoUri, cardPhotoSize, cardPhotoShape, cardMusic, cardAnim, morseMode, personalMessage, cardMsgBg, cardTitle, cardBg, cardBgImg, cardBgPhoto, t]);

  const handleShare = useCallback(async () => {
    try {
      await Share.share({ message: buildShareText() });
    } catch { /* annulé */ }
  }, [buildShareText]);

  const handleWhatsApp = useCallback(async () => {
    const text = encodeURIComponent(buildShareText());
    const url = `whatsapp://send?text=${text}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    } else {
      await Share.share({ message: buildShareText() });
    }
  }, [buildShareText]);

  const styles = useMemo(() => makeStyles(C), [C]);

  // ── Loading / Error states ────────────────────────────────────────────────
  if (isLoading) {
    return (
      <SafeAreaView style={styles.centered}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
          <BackHeader title="Carte animée" onBack={() => router.back()} />
        </View>
        <ActivityIndicator color={C.primary} size="large" />
        <Text style={styles.loadingText}>{t('festif.loading')}</Text>
      </SafeAreaView>
    );
  }

  if (isError || !template) {
    return (
      <SafeAreaView style={styles.centered}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
          <BackHeader title="Carte animée" onBack={() => router.back()} />
        </View>
        <Text style={styles.errorEmoji}>😕</Text>
        <Text style={styles.errorTitle}>{t('festif.notFound')}</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>{t('festif.back')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: Colors.surfaceContainerLow }}>
        <BackHeader title="Carte animée" onBack={() => router.back()} />
      </SafeAreaView>
      {/* ── Aperçu thématique ─────────────────────────────────────────────── */}
      <SafeAreaView style={styles.cardContainer} edges={[]}>
        <LinearGradient
          colors={(() => {
            if (cardBg === 'violet')    return ['#4A148C','#7B1FA2'];
            if (cardBg === 'bleu')      return ['#0D47A1','#1976D2'];
            if (cardBg === 'rose')      return ['#880E4F','#E91E63'];
            if (cardBg === 'rouge')     return ['#B71C1C','#E53935'];
            if (cardBg === 'vert')      return ['#1B5E20','#388E3C'];
            if (cardBg === 'or')        return ['#E65100','#F9A825'];
            if (cardBg === 'turquoise') return ['#00695C','#00897B'];
            if (cardBg === 'jaune')     return ['#FBC02D','#FFEE58'];
            if (cardBg === 'ardoise')   return ['#37474F','#546E7A'];
            if (cardBg === 'noir')      return ['#1A1A1A','#2D2D2D'];
            const occ = template.occasion;
            if (occ === 'christmas')  return ['#1B5E20','#388E3C'];
            if (occ === 'valentines' || occ === 'wedding' || occ === 'mothersday') return ['#880E4F','#E91E63'];
            if (occ === 'newyear')    return ['#1A237E','#3949AB'];
            if (occ === 'birth')      return ['#0D47A1','#1976D2'];
            if (occ === 'graduation') return ['#E65100','#FF9800'];
            return ['#6A1B9A','#9C27B0'];
          })()}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.cardPreview}
        >
          {!!bgImageUri && (
            <>
              <Image source={{ uri: bgImageUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.28)' }]} />
            </>
          )}
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8 }}>
            {/* Photo ou emoji */}
            {cardPhotoUri ? (
              <Image
                source={{ uri: cardPhotoUri }}
                style={{
                  width: PHOTO_SIZE_PX[cardPhotoSize],
                  height: PHOTO_SIZE_PX[cardPhotoSize],
                  borderRadius: cardPhotoShape === 'square' ? 14 : PHOTO_SIZE_PX[cardPhotoSize] / 2,
                  borderWidth: 3,
                  borderColor: 'rgba(255,255,255,0.8)',
                }}
              />
            ) : (
              <Text style={{ fontSize: 48 }}>
                {({ birthday:'🎂', nameday:'🌸', valentines:'💕', wedding:'💍', engagement:'💎', birth:'👶', baptism:'🕊️', communion:'🙏', graduation:'🎓', promotion:'📈', retirement:'🌴', mothersday:'💐', fathersday:'👔', christmas:'🎄', newyear:'🎆', easter:'🐣', halloween:'🎃', support:'🤗', thanks:'🙏', birthday_late:'⏰', courage:'🍀', weekend:'😎', greetings:'👋' } as Record<string,string>)[template.occasion] ?? '🌟'}
              </Text>
            )}
            {/* Titre perso, sinon prefix du template */}
            {!!(cardTitle.trim() || template.text_style?.config?.prefix) && (
              <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Math.round(16 * SZ_MULT[titleSize]), color: 'rgba(255,255,255,0.95)', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6 }}>
                {cardTitle.trim() || template.text_style?.config?.prefix}
              </Text>
            )}
            {/* Prénom en grand */}
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Math.round((recipientName ? 34 : 18) * SZ_MULT[nameSize]), color: '#fff', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 8 }}>
              {recipientName || t('festif.previewNamePlaceholder')}
            </Text>
            {/* Message personnel en direct */}
            {!!personalMessage.trim() && (
              <View style={{ backgroundColor: ({ violet:'rgba(74,20,140,0.78)', bleu:'rgba(13,71,161,0.78)', rose:'rgba(136,14,79,0.78)', rouge:'rgba(183,28,28,0.78)', vert:'rgba(27,94,32,0.78)', or:'rgba(230,81,0,0.78)', turquoise:'rgba(0,105,92,0.78)', jaune:'rgba(251,192,45,0.78)', ardoise:'rgba(55,71,79,0.78)', noir:'rgba(26,26,26,0.82)' } as Record<string,string>)[cardMsgBg] ?? 'rgba(0,0,0,0.3)', borderRadius: 12, padding: 12, marginTop: 6, maxWidth: '100%' }}>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Math.round(13 * SZ_MULT[msgSize]), color: '#fff', textAlign: 'center', lineHeight: Math.round(19 * SZ_MULT[msgSize]) }} numberOfLines={7}>
                  {personalMessage.trim()}
                </Text>
                {!!senderName.trim() && (
                  <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Math.round(10 * SZ_MULT[fromSize]), color: 'rgba(255,255,255,0.6)', textAlign: 'right', marginTop: 4 }}>
                    — {senderName.trim()}
                  </Text>
                )}
              </View>
            )}
            {!personalMessage.trim() && (
              <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 14, color: 'rgba(255,255,255,0.95)', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 }}>
                {t('festif.previewLiveHint')}
              </Text>
            )}
          </View>
        </LinearGradient>
      </SafeAreaView>

      {/* ── Panneau bas ──────────────────────────────────────────────────────── */}
      <ScrollView style={[styles.panel, { flex: 1 }]} contentContainerStyle={{ gap: Spacing[6], paddingBottom: 200 }} showsVerticalScrollIndicator keyboardShouldPersistTaps="handled">

        {/* Explication hero */}
        <LinearGradient
          colors={['#7C3AED', '#9b6bb5', '#c084fc']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.infoCard}
        >
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: '#fff', marginBottom: 4 }}>
            {t('festif.heroTitle')}
          </Text>
          <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.9)', lineHeight: 20, marginBottom: 10 }}>
            {t('festif.heroDesc')}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            {[
              { e: '🎊', l: t('festif.featAnimation') },
              { e: '✍️', l: t('festif.featTitle') },
              { e: '💬', l: t('festif.featMessage') },
            ].map((f) => (
              <View key={f.l} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: Radii.lg, padding: 8, alignItems: 'center', gap: 3 }}>
                <Text style={{ fontSize: 18 }}>{f.e}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 9, color: '#fff', textAlign: 'center' }}>{f.l}</Text>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[
              { e: '📸', l: t('festif.featPhoto') },
              { e: '🎨', l: t('festif.featBackground') },
              { e: '🎵', l: t('festif.featMusic') },
            ].map((f) => (
              <View key={f.l} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: Radii.lg, padding: 8, alignItems: 'center', gap: 3 }}>
                <Text style={{ fontSize: 18 }}>{f.e}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 9, color: '#fff', textAlign: 'center' }}>{f.l}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        {/* Mini intro : présente les options de la carte */}
        <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 14, color: Colors.onSurfaceVariant, lineHeight: 22, fontStyle: 'italic', textAlign: 'center', paddingHorizontal: Spacing[4] }}>
          {t('festif.optionsIntro')}
        </Text>

        {/* Champ prénom */}
        <View style={styles.nameRow}>
          <Text style={styles.nameLabel}>{t('festif.recipientLabel')}</Text>
          <Text style={styles.nameSub}>{t('festif.recipientSub')}</Text>
          <TextInput
            style={[styles.nameInput, nameEditing && styles.nameInputFocused]}
            value={recipientName}
            onChangeText={setRecipientName}
            placeholder={t('festif.recipientPlaceholder')}
            placeholderTextColor={Colors.onSurfaceVariant}
            onFocus={() => setNameEditing(true)}
            onBlur={() => setNameEditing(false)}
            maxLength={40}
            returnKeyType="done"
            autoCorrect={false}
          />
          <SizeRow value={nameSize} onChange={setNameSize} />
        </View>

        {/* Titre personnalisé */}
        <View style={styles.nameRow}>
          <Text style={styles.nameLabel}>{t('festif.titleLabel')}</Text>
          <Text style={styles.nameSub}>{t('festif.titleSub')}</Text>
          <TextInput
            style={styles.nameInput}
            value={cardTitle}
            onChangeText={(v) => setCardTitle(v.slice(0, 30))}
            placeholder={t('festif.titlePlaceholder')}
            placeholderTextColor={Colors.onSurfaceVariant}
            maxLength={30}
            returnKeyType="done"
            autoCorrect={false}
          />
          {cardTitle.length >= 30 && (
            <Text style={styles.titleWarning}>{t('festif.titleWarning')}</Text>
          )}
          <SizeRow value={titleSize} onChange={setTitleSize} />
        </View>

        {/* Champ âge */}
        {(template.mode === 'age' || template.mode === 'age_name') && (
          <View style={styles.nameRow}>
            <Text style={styles.nameLabel}>{t('festif.ageLabel')}</Text>
            <TextInput
              style={styles.nameInput}
              value={recipientAge !== undefined ? String(recipientAge) : ''}
              onChangeText={(v) => { const n = parseInt(v, 10); setRecipientAge(isNaN(n) ? undefined : n); }}
              placeholder={t('festif.agePlaceholder')}
              placeholderTextColor={Colors.onSurfaceVariant}
              keyboardType="number-pad"
              maxLength={3}
              returnKeyType="done"
            />
          </View>
        )}

        {/* Message personnel */}
        <View style={styles.nameRow}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text style={styles.nameLabel}>{t('festif.messageLabel')}</Text>
            <Text style={{ fontFamily: personalMessage.length > PERSONAL_MSG_MAX ? 'BeVietnamPro_700Bold' : 'BeVietnamPro_400Regular', fontSize: personalMessage.length > PERSONAL_MSG_MAX ? 12 : 10, color: personalMessage.length > PERSONAL_MSG_MAX ? '#DC2626' : Colors.onSurfaceVariant }}>
              {personalMessage.length}/{PERSONAL_MSG_MAX}
            </Text>
          </View>
          <Text style={styles.nameSub} numberOfLines={0}>{t('festif.messageSub')}</Text>
          {personalMessage.length > PERSONAL_MSG_MAX && (
            <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 12, color: '#DC2626', marginBottom: 6, lineHeight: 17 }}>
              {t('festif.messageTooLong', { count: personalMessage.length, max: PERSONAL_MSG_MAX })}
            </Text>
          )}
          <TextInput
            style={[styles.nameInput, { height: 100, textAlignVertical: 'top', paddingTop: 10, paddingBottom: 10 }]}
            value={personalMessage}
            onChangeText={(v) => {
              // Blocage au-delà de ~5 lignes (on autorise toujours d'effacer)
              const ok = v.length <= PERSONAL_MSG_MAX && v.split('\n').length <= 5;
              if (ok || v.length < personalMessage.length) setPersonalMessage(v);
            }}
            placeholder={t('festif.messagePlaceholder')}
            placeholderTextColor={Colors.onSurfaceVariant}
            maxLength={PERSONAL_MSG_MAX}
            multiline
          />
          <SizeRow value={msgSize} onChange={setMsgSize} />
          {/* « De la part de » : suite naturelle du message personnel */}
          <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.outlineVariant }}>
              <Text style={styles.nameLabel}>{t('festif.senderLabel')}</Text>
              <Text style={styles.nameSub}>{t('festif.senderSub')}</Text>
              <TextInput
                style={styles.nameInput}
                value={senderName}
                onChangeText={setSenderName}
                placeholder={t('festif.senderPlaceholder')}
                placeholderTextColor={Colors.onSurfaceVariant}
                maxLength={40}
                returnKeyType="done"
                autoCorrect={false}
              />
            <SizeRow value={fromSize} onChange={setFromSize} />
          </View>
        </View>

        {/* Fond paysage / thème (image) */}
        <View style={[styles.nameRow, { gap: 8 }]}>
          <Text style={styles.nameLabel}>{t('festif.cardBgImageLabel')}</Text>
          <Text style={styles.nameSub}>{t('festif.cardBgImageSub')}</Text>
          <CardBackgroundPicker occasion={template.occasion} value={cardBgImg} onChange={setCardBgImg} photoUrl={cardBgPhoto} onPhotoChange={setCardBgPhoto} horizontal />
          <SwipeHint label={t('festif.swipeHint')} />
          <Text style={styles.nameSub}>{t('festif.cardBgImageNone')}</Text>
        </View>

        {/* Couleur du fond de la carte */}
        <View style={[styles.nameRow, { gap: 8 }]}>
          <Text style={styles.nameLabel}>{t('festif.cardBgLabel')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {[
              { key: '',          label: t('festif.colors.defaut'),    color: '#9b59ff' },
              { key: 'violet',    label: t('festif.colors.violet'),    color: '#9b59ff' },
              { key: 'bleu',      label: t('festif.colors.bleu'),      color: '#1976d2' },
              { key: 'rose',      label: t('festif.colors.rose'),      color: '#e91e8c' },
              { key: 'rouge',     label: t('festif.colors.rouge'),     color: '#e53935' },
              { key: 'vert',      label: t('festif.colors.vert'),      color: '#388e3c' },
              { key: 'or',        label: t('festif.colors.or'),        color: '#f9a825' },
              { key: 'turquoise', label: t('festif.colors.turquoise'), color: '#00897b' },
              { key: 'jaune',     label: t('festif.colors.jaune'),     color: '#FFEE58' },
              { key: 'ardoise',   label: t('festif.colors.ardoise'),   color: '#546e7a' },
              { key: 'noir',      label: t('festif.colors.noir'),      color: '#2d2d2d' },
            ].map((c) => (
              <TouchableOpacity
                key={c.key}
                onPress={() => setCardBg(c.key)}
                style={{ alignItems: 'center', gap: 3 }}
                activeOpacity={0.8}
              >
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.color, borderWidth: cardBg === c.key ? 3 : 1.5, borderColor: cardBg === c.key ? C.primary : 'rgba(0,0,0,0.15)', ...Shadows.sm }} />
                <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 9, color: cardBg === c.key ? C.primary : Colors.onSurface }}>{c.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Couleur du fond du message */}
        {!!personalMessage.trim() && (
          <View style={[styles.nameRow, { gap: 8 }]}>
            <Text style={styles.nameLabel}>{t('festif.msgBgLabel')}</Text>
            <Text style={styles.nameSub}>{t('festif.msgBgSub')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {([
                { key: '',          color: '#9b59ff', label: t('festif.colors.auto')      },
                { key: 'violet',    color: '#9b59ff', label: t('festif.colors.violet')    },
                { key: 'bleu',      color: '#1976d2', label: t('festif.colors.bleu')      },
                { key: 'rose',      color: '#e91e8c', label: t('festif.colors.rose')      },
                { key: 'rouge',     color: '#e53935', label: t('festif.colors.rouge')     },
                { key: 'vert',      color: '#388e3c', label: t('festif.colors.vert')      },
                { key: 'or',        color: '#f9a825', label: t('festif.colors.or')        },
                { key: 'turquoise', color: '#00897b', label: t('festif.colors.turquoise') },
                { key: 'jaune',     color: '#FFEE58', label: t('festif.colors.jaune')     },
                { key: 'ardoise',   color: '#546e7a', label: t('festif.colors.ardoise')   },
                { key: 'noir',      color: '#2d2d2d', label: t('festif.colors.noir')      },
              ]).map((c) => (
                <TouchableOpacity
                  key={c.key}
                  style={[
                    { alignItems: 'center', gap: 4, paddingVertical: 7, paddingHorizontal: 10, borderRadius: Radii.lg, borderWidth: 2 },
                    cardMsgBg === c.key
                      ? { borderColor: C.primary, backgroundColor: Colors.primaryContainer }
                      : { borderColor: Colors.outlineVariant, backgroundColor: Colors.surfaceContainerLow },
                  ]}
                  onPress={() => setCardMsgBg(c.key)}
                  activeOpacity={0.8}
                >
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.color, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' }} />
                  <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 10, color: cardMsgBg === c.key ? C.primary : Colors.onSurface }}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Photo */}
        <View style={styles.nameRow}>
          <Text style={styles.nameLabel}>{t('festif.photoLabel')}</Text>
          <Text style={styles.nameSub}>{t('festif.photoSub')}</Text>
          <TouchableOpacity
            style={[styles.nameInput, { height: 50, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 10 }]}
            onPress={handlePickCardPhoto}
            activeOpacity={0.8}
            disabled={isUploadingPhoto}
          >
            {isUploadingPhoto ? (
              <ActivityIndicator size="small" color={C.primary} />
            ) : cardPhotoUri ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 }}>
                <Image source={{ uri: cardPhotoUri }} style={{ width: 34, height: 34, borderRadius: 17 }} />
                <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: C.primary, flex: 1 }}>{t('festif.photoSelected')}</Text>
                <TouchableOpacity
                  onPress={() => setCardPhotoUri(null)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={{ fontSize: 18, color: Colors.onSurfaceVariant }}>✕</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant }}>{t('festif.photoPlaceholder')}</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Taille + forme de la photo */}
        {!!cardPhotoUri && (
          <View style={[styles.nameRow, { gap: 10 }]}>
            <Text style={styles.nameLabel}>{t('festif.photoSizeLabel')}</Text>
            <Text style={styles.nameSub}>{t('festif.photoSizeSub')}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {([
                { key: 'sm', emoji: '🔹', label: t('festif.sizes.sm') },
                { key: 'md', emoji: '🔷', label: t('festif.sizes.md') },
                { key: 'lg', emoji: '🔶', label: t('festif.sizes.lg') },
              ] as const).map((s) => (
                <TouchableOpacity
                  key={s.key}
                  style={[
                    { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: Radii.lg, borderWidth: 1.5 },
                    cardPhotoSize === s.key
                      ? { backgroundColor: C.primary, borderColor: C.primary }
                      : { backgroundColor: Colors.surfaceContainerLow, borderColor: Colors.outlineVariant },
                  ]}
                  onPress={() => setCardPhotoSize(s.key)}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: 14 }}>{s.emoji}</Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 11, color: cardPhotoSize === s.key ? '#fff' : Colors.onSurface }}>{s.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[styles.nameLabel, { marginTop: 4 }]}>{t('festif.photoShapeLabel')}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {([
                { key: 'round', emoji: '⭕', label: t('festif.shapes.round') },
                { key: 'square', emoji: '⬜', label: t('festif.shapes.square') },
              ] as const).map((sh) => (
                <TouchableOpacity
                  key={sh.key}
                  style={[
                    { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: Radii.lg, borderWidth: 1.5 },
                    cardPhotoShape === sh.key
                      ? { backgroundColor: C.primary, borderColor: C.primary }
                      : { backgroundColor: Colors.surfaceContainerLow, borderColor: Colors.outlineVariant },
                  ]}
                  onPress={() => setCardPhotoShape(sh.key)}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: 14 }}>{sh.emoji}</Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 11, color: cardPhotoShape === sh.key ? '#fff' : Colors.onSurface }}>{sh.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Sélecteur musique */}
        <View style={styles.nameRow}>
          <Text style={styles.nameLabel}>{t('festif.musicLabel')}</Text>
          <Text style={styles.nameSub}>{t('festif.musicSub')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
            {CARD_MUSIC.map((m) => (
              <TouchableOpacity
                key={m.key}
                style={[
                  { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radii.full, borderWidth: 1.5 },
                  cardMusic === m.key
                    ? { backgroundColor: C.primary, borderColor: C.primary }
                    : { backgroundColor: Colors.surfaceContainerLow, borderColor: Colors.outlineVariant },
                ]}
                onPress={() => setCardMusic(m.key)}
                activeOpacity={0.8}
              >
                <Text style={{ fontSize: 13 }}>{m.emoji}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 11, color: cardMusic === m.key ? '#fff' : Colors.onSurface }}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Sélecteur animation */}
        <View style={styles.nameRow}>
          <Text style={styles.nameLabel}>{t('festif.animLabel')}</Text>
          <Text style={styles.nameSub}>{t('festif.animSub')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
            {CARD_ANIMS.map((a) => (
              <TouchableOpacity
                key={a.key}
                style={[
                  { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radii.full, borderWidth: 1.5 },
                  cardAnim === a.key
                    ? { backgroundColor: C.primary, borderColor: C.primary }
                    : { backgroundColor: Colors.surfaceContainerLow, borderColor: Colors.outlineVariant },
                ]}
                onPress={() => setCardAnim(a.key)}
                activeOpacity={0.8}
              >
                <Text style={{ fontSize: 13 }}>{a.emoji}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 11, color: cardAnim === a.key ? '#fff' : Colors.onSurface }}>
                  {a.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Mode Morse */}
        <TouchableOpacity
          onPress={() => setMorseMode(!morseMode)}
          activeOpacity={0.88}
          style={styles.morseBannerTouchable}
        >
          <LinearGradient
            colors={morseMode ? ['#001a0f', '#00592e', '#00ff88'] : ['#0d0d1a', '#3b1d5e', '#6D28D9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.morseBannerGradient}
          >
            <View style={styles.morseBannerIconWrap}>
              <Text style={styles.morseBannerIconBig}>📡</Text>
            </View>
            <View style={styles.morseBannerTextBlock}>
              <Text style={styles.morseBannerTitle}>
                {t('festif.morseTitle')} {morseMode ? t('festif.morseActiveSuffix') : ''}
              </Text>
              <Text style={styles.morseBannerSub}>
                {morseMode
                  ? (personalMessage.trim()
                      ? t('festif.morseSubActive')
                      : t('festif.morseSubNoMsg'))
                  : t('festif.morseSubInactive')}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <View style={styles.morseBannerPill}>
                  <Text style={styles.morseBannerPillText}>
                    {morseMode ? t('festif.morsePillActive') : t('festif.morsePillInactive')}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    const demoMsg = personalMessage.trim() || t('festif.morseDemoMsg');
                    const params = new URLSearchParams({ morse: '1', msg: demoMsg, anim: cardAnim && cardAnim !== 'auto' ? cardAnim : 'stars' });
                    if (recipientName.trim()) params.set('name', recipientName.trim());
                    WebBrowser.openBrowserAsync(`https://cartes.confetticake.fr/card.html?${params.toString()}`);
                  }}
                  activeOpacity={0.8}
                  style={styles.morseBannerPill}
                >
                  <Text style={styles.morseBannerPillText}>{t('festif.morseListenExample')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Boutons d'action */}
        <View style={styles.actions}>
          {/* Aperçu — visible seulement si prénom renseigné */}
          {!!recipientName.trim() && (
            <TouchableOpacity
              style={[styles.whatsappBtn, { backgroundColor: '#F5F3FF', borderWidth: 1.5, borderColor: C.primary }]}
              onPress={() => {
                const urlParams = new URLSearchParams({ id });
                if (recipientName) urlParams.set('name', recipientName);
                if (recipientAge) urlParams.set('age', String(recipientAge));
                if (personalMessage.trim()) urlParams.set('msg', personalMessage.trim());
                if (senderName.trim()) urlParams.set('from', senderName.trim());
                if (cardMusic && cardMusic !== 'aucune') urlParams.set('bg', cardMusic);
                if (cardAnim && cardAnim !== 'auto') urlParams.set('anim', cardAnim);
                if (cardPhotoUri) {
                  urlParams.set('photo', cardPhotoUri);
                  urlParams.set('photo_size', cardPhotoSize);
                  urlParams.set('photo_shape', cardPhotoShape);
                }
                if (cardMsgBg) urlParams.set('msg_bg', cardMsgBg);
                if (cardTitle.trim()) urlParams.set('title', cardTitle.trim());
                if (nameSize !== 'm') urlParams.set('ns', nameSize);
                if (titleSize !== 'm') urlParams.set('ts', titleSize);
                if (msgSize !== 'm') urlParams.set('ms', msgSize);
                if (fromSize !== 'm') urlParams.set('fs', fromSize);
                if (morseMode) urlParams.set('morse', '1');
                if (cardBg) urlParams.set('card_bg', cardBg);
                if (cardBgImg === 'photo' && cardBgPhoto) urlParams.set('bg_photo', cardBgPhoto);
                else if (cardBgImg && cardBgImg !== 'photo') urlParams.set('bg_img', cardBgImg);
                WebBrowser.openBrowserAsync(`https://cartes.confetticake.fr/card.html?${urlParams.toString()}`);
              }}
              activeOpacity={0.85}
            >
              <Text style={[styles.whatsappBtnText, { color: C.primary }]}>{t('festif.previewBtn')}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.whatsappBtn} onPress={handleWhatsApp} activeOpacity={0.85}>
            <Text style={styles.whatsappBtnText}>{t('festif.whatsappBtn')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareBtn} onPress={handleShare} activeOpacity={0.85}>
            <Text style={styles.shareBtnText}>{t('festif.shareBtn')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  // ── Aperçu ──
  cardContainer: {
    height: Math.round(Dimensions.get('window').height * 0.44),
  },
  cardPreview: {
    flex: 1,
    paddingHorizontal: Spacing[4],
    paddingBottom: Spacing[3],
    // Coins arrondis : la carte est détachée des bords de l'écran
    borderRadius: 24,
    overflow: 'hidden',
    marginHorizontal: Spacing[3],
    marginBottom: Spacing[2],
  },
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
    // Simulé par backgroundColor semi-transparent
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  topControls: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    paddingBottom: 12,
  },
  backLink: { justifyContent: 'center', minWidth: 70 },
  backLinkText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
  },
  titleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  titleText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.lg,
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },

  // ── Panneau bas ──
  panel: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radii['2xl'],
    borderTopRightRadius: Radii['2xl'],
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[5],
    ...Shadows.lg,
  },
  infoCard: {
    borderRadius: Radii.xl,
    padding: Spacing[4],
    gap: Spacing[3],
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 8,
    borderWidth: 0,
    borderColor: C.primary + '30',
  },
  infoText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: C.onSurfaceVariant,
    lineHeight: 19,
  },
  previewBtn: {
    alignSelf: 'flex-start',
    backgroundColor: C.primary,
    borderRadius: Radii.full,
    paddingVertical: 8,
    paddingHorizontal: Spacing[4],
  },
  previewBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: '#fff',
  },
  nameRow: {
    gap: 6,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: Radii.xl,
    padding: Spacing[4],
    borderWidth: 1.5,
    borderColor: Colors.outlineVariant,
  },
  morseBannerTouchable: {
    borderRadius: Radii.xl,
    overflow: 'hidden',
    ...Shadows.md,
  },
  morseBannerGradient: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: Radii.xl,
  },
  morseBannerIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  morseBannerIconBig: { fontSize: 22 },
  morseBannerTextBlock: { flex: 1, gap: 4 },
  morseBannerTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
    color: '#fff',
  },
  morseBannerSub: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    lineHeight: 17,
  },
  morseBannerPill: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  morseBannerPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    color: '#fff',
  },
  nameLabel: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.base,
    color: Colors.onSurface,
  },
  nameSub: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
    color: Colors.onSurfaceVariant,
    lineHeight: 18,
    marginTop: -2,
  },
  nameInput: {
    height: 48,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radii.lg,
    paddingHorizontal: Spacing[4],
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurface,
    borderWidth: 1.5,
    borderColor: Colors.outlineVariant,
  },
  titleWarning: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.xs,
    color: Colors.error,
    marginTop: -2,
  },
  nameInputFocused: {
    borderColor: C.primary,
    backgroundColor: Colors.white,
  },

  messageBox: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radii.lg,
    padding: Spacing[3],
    gap: 4,
  },
  messageBoxLabel: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  messageBoxText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurface,
    lineHeight: 20,
  },

  actions: {
    gap: 10,
  },
  whatsappBtn: {
    height: 52,
    backgroundColor: '#25D366',
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.md,
  },
  whatsappBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
    color: Colors.white,
  },
  shareBtn: {
    height: 48,
    backgroundColor: C.primary,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
    color: Colors.white,
  },

  // ── Loading / Error ──
  centered: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurfaceVariant,
  },
  errorEmoji: { fontSize: 48 },
  errorTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.xl,
    color: Colors.onSurface,
  },
  backButton: {
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 28,
  },
  backButtonText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
    color: C.primary,
  },
  });
}
