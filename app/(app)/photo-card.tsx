import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, FlatList, Modal,
  ActivityIndicator, TextInput, Share, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../src/services/supabase';
import { useColors } from '../../src/hooks/useColors';
import { useContacts } from '../../src/hooks/useContacts';
import { extractFirstName } from '../../src/utils/nameHelpers';
import { saveMessage, updateMessagePhoto, markMessageSent } from '../../src/services/messages.service';
import { Colors, Typography, Spacing, Radii } from '../../src/constants/theme';
import { MODE_IMAGES } from '../../src/constants/modeImages';
import type { Contact } from '../../src/types/models';

// Mêmes occasions que « Écris avec un modèle » (libellés : create.occasions.*)
const PHOTO_OCCASIONS: readonly (readonly [string, string])[] = [
  ['birthday', '🎂'], ['nameday', '🌸'], ['wedding', '💍'], ['engagement', '💎'], ['birth', '👶'],
  ['baptism', '🕊️'], ['communion', '✝️'], ['graduation', '🎓'], ['promotion', '📈'], ['thanks', '🙏'],
  ['newyear', '🎆'], ['christmas', '🎄'], ['easter', '🐣'], ['valentines', '💝'], ['mothersday', '👩'],
  ['fathersday', '👨'], ['halloween', '🎃'], ['retirement', '🌴'], ['support', '🤍'], ['greetings', '👋'],
];

// ── Catalogue fixe (12 thèmes) — les scènes détaillées sont côté serveur ──
type Gender = 'male' | 'female' | null;
const CATALOG: { key: string; emoji: string; fr: { m: string; f: string } }[] = [
  { key: 'star',      emoji: '🌟', fr: { m: 'la star', f: 'la star' } },
  { key: 'pirate',    emoji: '🏴‍☠️', fr: { m: 'le capitaine', f: 'la capitaine' } },
  { key: 'champion',  emoji: '🏆', fr: { m: 'le champion', f: 'la championne' } },
  { key: 'chef',      emoji: '👨‍🍳', fr: { m: 'le chef pâtissier', f: 'la cheffe pâtissière' } },
  { key: 'explorer',  emoji: '🧭', fr: { m: "l'aventurier", f: "l'aventurière" } },
  { key: 'rocker',    emoji: '🎸', fr: { m: 'le rockeur', f: 'la rockeuse' } },
  { key: 'royal',     emoji: '👑', fr: { m: 'le roi', f: 'la reine' } },
  { key: 'astronaut', emoji: '🚀', fr: { m: "l'astronaute", f: "l'astronaute" } },
  { key: 'hero',      emoji: '🦸', fr: { m: 'le super-héros', f: 'la super-héroïne' } },
  { key: 'vacation',  emoji: '🌴', fr: { m: '', f: '' } },
  { key: 'wizard',    emoji: '🧙', fr: { m: 'le magicien', f: 'la magicienne' } },
  { key: 'cinema',    emoji: '🎬', fr: { m: 'la star', f: 'la star' } },
];

// Mots-clés (sans accents) → thèmes du catalogue
const KEYWORDS: [string, string[]][] = [
  ['champion', ['sport', 'foot', 'tennis', 'course', 'velo', 'running', 'natation', 'rugby', 'basket', 'judo', 'ski']],
  ['chef', ['gourmand', 'cuisine', 'patisserie', 'gateau', 'cuisiner', 'bouffe', 'chocolat']],
  ['explorer', ['voyage', 'randonnee', 'montagne', 'aventure', 'nature', 'camping']],
  ['rocker', ['musique', 'guitare', 'chant', 'concert', 'rock', 'batterie', 'piano']],
  ['astronaut', ['geek', 'jeux', 'espace', 'science', 'etoile', 'informatique']],
  ['hero', ['drole', 'courag', 'heros', 'comic', 'marvel']],
  ['vacation', ['calme', 'detente', 'plage', 'vacances', 'soleil', 'mer']],
  ['wizard', ['creatif', 'magie', 'harry', 'dessin', 'peinture']],
  ['cinema', ['passionne', 'cinema', 'film', 'serie']],
];

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function ageOf(c: Contact): number | null {
  if (!c.birthday) return null;
  const d = new Date(c.birthday);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) a--;
  return a >= 0 && a < 120 ? a : null;
}

function genderOf(c: Contact): Gender {
  if (c.child_gender === 'male' || c.child_gender === 'female') return c.child_gender;
  if (c.civilite === 'M.') return 'male';
  if (c.civilite === 'Mme') return 'female';
  return null;
}

// Liste fixe de repli : 4 thèmes choisis d'après la fiche (la star toujours présente)
function pickFallback(c: Contact): string[] {
  const out: string[] = ['star'];
  const age = ageOf(c);
  const hay = norm(`${(c.personality_tags ?? []).join(' ')} ${(c.notes ?? '').replace(/^Lien\s*:.*$/m, '')}`);
  const add = (k: string) => { if (!out.includes(k)) out.push(k); };
  if (age !== null && age < 13) ['wizard', 'hero', 'astronaut', 'pirate'].forEach(add);
  KEYWORDS.forEach(([key, words]) => { if (words.some((w) => hay.includes(w))) add(key); });
  ['pirate', 'royal', 'vacation', 'cinema'].forEach(add);
  return out.slice(0, 4);
}

type Sel =
  | { kind: 'catalog'; key: string }
  | { kind: 'scene'; emoji: string; label: string; scene: string; suffix: string }
  | { kind: 'custom' };
type Idea = { emoji: string; label: string; scene: string; suffix: string };

const MAX_VERSIONS = 3;

// Écran déjà monté dans la navigation par onglets : on le reconstruit à neuf à chaque sortie,
// pour ne jamais retrouver les saisies d'un contact précédent.
export default function PhotoCardScreen() {
  const [session, setSession] = useState(0);
  useFocusEffect(useCallback(() => () => setSession((n) => n + 1), []));
  return <PhotoCardScreenContent key={session} />;
}

function PhotoCardScreenContent() {
  const C = useColors();
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const lang = (i18n.language ?? 'fr').slice(0, 2);
  const { data: contacts = [] } = useContacts();
  const { contactId: contactIdParam } = useLocalSearchParams<{ contactId?: string }>();

  const [contact, setContact] = useState<Contact | null>(null);
  // Contact déjà choisi avant d'arriver ici : on le présélectionne (inutile de le redemander)
  useEffect(() => {
    if (contactIdParam && !contact) {
      const found = contacts.find((c) => c.id === contactIdParam);
      if (found) setContact(found);
    }
  }, [contactIdParam, contacts]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [occasion, setOccasion] = useState<string>('birthday');
  const [consent, setConsent] = useState(false);
  const [subject, setSubject] = useState<'person' | 'animal'>('person');
  const consentOk = subject === 'animal' || consent; // pas de consentement pour un animal
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoB64, setPhotoB64] = useState<string | null>(null);
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [ideasLoading, setIdeasLoading] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [customIdea, setCustomIdea] = useState('');
  const [sel, setSel] = useState<Sel>({ kind: 'catalog', key: 'star' });
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [versionsLeft, setVersionsLeft] = useState(MAX_VERSIONS);

  const s = makeStyles(C);
  const firstName = contact ? extractFirstName(contact.name) : '';
  const gender = contact ? genderOf(contact) : null;

  const listedContacts = useMemo(() => {
    const q = norm(search.trim());
    return contacts
      .filter((c) => c.relation !== 'pet')
      .filter((c) => !q || norm(c.name).includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [contacts, search]);

  // Tuiles proposées : idées de l'IA, sinon liste fixe de repli (+ la star classique)
  const tiles: Sel[] = useMemo(() => {
    if (!contact) return [];
    if (ideas && ideas.length >= 2) {
      const list: Sel[] = ideas.map((i) => ({ kind: 'scene', ...i }) as Sel);
      list.push({ kind: 'catalog', key: 'star' });
      return list;
    }
    return pickFallback(contact).map((key) => ({ kind: 'catalog', key }) as Sel);
  }, [contact, ideas]);

  // Idées IA à chaque changement de destinataire
  useEffect(() => {
    if (!contact) { setIdeas(null); return; }
    let cancelled = false;
    setIdeas(null);
    setIdeasLoading(true);
    setSel({ kind: 'catalog', key: 'star' });
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke('suggest-photo-themes', {
          body: {
            lang,
            contact: {
              first_name: extractFirstName(contact.name),
              age: ageOf(contact),
              gender: genderOf(contact),
              relation: contact.relation,
              personality_tags: contact.personality_tags ?? [],
              notes: contact.notes ?? '',
              favourite_color: contact.favourite_color ?? '',
            },
          },
        });
        if (cancelled) return;
        if (error || !data?.themes?.length) throw new Error('no ideas');
        const list = data.themes as Idea[];
        setIdeas(list);
        setSel({ kind: 'scene', ...list[0] });
      } catch {
        if (!cancelled) setIdeas(null);
      } finally {
        if (!cancelled) setIdeasLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [contact, lang]);

  // Légende préremplie (modifiable) : occasion + prénom + surnom du thème
  useEffect(() => {
    if (!firstName) { setCaption(''); return; }
    let suffix = '';
    if (sel.kind === 'scene') suffix = sel.suffix;
    else if (sel.kind === 'catalog' && lang === 'fr' && gender) {
      const item = CATALOG.find((c) => c.key === sel.key);
      suffix = item ? (gender === 'male' ? item.fr.m : item.fr.f) : '';
    }
    if (occasion === 'support' || subject === 'animal') suffix = ''; // pas de surnom rigolo sur un message de soutien
    const key = occasion === 'birthday' ? 'photoCard.captionBirthday'
      : occasion === 'nameday' ? 'photoCard.captionNameday'
      : `photoCard.cap_${occasion}`;
    setCaption(t(key, { name: firstName, suffix: suffix ? ` ${suffix}` : '' }));
  }, [firstName, occasion, subject, sel, gender, lang, t]);

  useEffect(() => {
    if (!loading) { setElapsed(0); return; }
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [loading]);

  const handlePicked = (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled || !result.assets?.[0]?.base64) return;
    setPhotoUri(result.assets[0].uri);
    setPhotoB64(result.assets[0].base64);
    setResultUrl(null);
  };

  const pickPhoto = async (source: 'camera' | 'gallery') => {
    if (!consentOk) {
      Alert.alert('…', t('photoCard.consentFirst'));
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { allowsEditing: false, quality: 0.4, base64: true };
    if (source === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('photoCard.permCameraTitle'), t('photoCard.permCameraMsg'));
        return;
      }
      handlePicked(await ImagePicker.launchCameraAsync(options));
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('photoCard.permCameraTitle'), t('photoCard.permGalleryMsg'));
        return;
      }
      handlePicked(await ImagePicker.launchImageLibraryAsync({ ...options, mediaTypes: ImagePicker.MediaTypeOptions.Images }));
    }
  };

  const useCustom = customIdea.trim().length > 0;

  const generate = async (isRegen: boolean) => {
    if (!photoB64) return;
    if (!contact) { Alert.alert('…', t('photoCard.needContact')); return; }
    if (!caption.trim()) { Alert.alert('…', t('photoCard.captionRequired')); return; }
    if (isRegen && versionsLeft <= 0) return;
    setLoading(true);
    try {
      const themeBody: Record<string, string> = {};
      if (useCustom) themeBody.scene = customIdea.trim();
      else if (sel.kind === 'scene') themeBody.scene = sel.scene;
      else if (sel.kind === 'catalog') themeBody.theme = sel.key;
      else themeBody.theme = 'star';
      const { data, error } = await supabase.functions.invoke('generate-photo-card', {
        body: {
          image_base64: photoB64,
          occasion,
          subject,
          color: contact.favourite_color ?? '',
          ...themeBody,
        },
      });
      if (error) {
        let detail = (error as Error).message ?? t('photoCard.errUnknown');
        try {
          const ctx = (error as unknown as { context?: unknown }).context;
          if (ctx && typeof (ctx as Response).json === 'function') {
            const b = await (ctx as Response).json();
            if (b?.error) detail = b.error;
          }
        } catch { /* ignore */ }
        throw new Error(detail);
      }
      if (data?.error) throw new Error(data.error);
      setResultUrl(data.url as string);
      setVersionsLeft(isRegen ? versionsLeft - 1 : MAX_VERSIONS);
    } catch (e) {
      Alert.alert(t('photoCard.errTitle'), e instanceof Error ? e.message : t('photoCard.errUnknown'));
    } finally {
      setLoading(false);
    }
  };

  // Dernière carte déjà enregistrée dans l'historique (évite les doublons si on partage plusieurs fois)
  const savedUrlRef = useRef<string | null>(null);

  const share = async () => {
    if (!resultUrl) return;
    const res = await Share.share({ message: `${caption}
${resultUrl}` });
    if (res.action === Share.dismissedAction || savedUrlRef.current === resultUrl) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !contact) return;
      const msg = await saveMessage(user.id, {
        contact_id: contact.id,
        contact_name: contact.name,
        format: 'message',
        tone: 'playful',
        content: caption,
        relation: contact.relation,
      });
      await updateMessagePhoto(msg.id, resultUrl);
      await markMessageSent(msg.id, 'copy');
      savedUrlRef.current = resultUrl;
    } catch { /* non bloquant : le partage a déjà eu lieu */ }
  };

  const tileLabel = (x: Sel): { emoji: string; label: string } => {
    if (x.kind === 'scene') return { emoji: x.emoji, label: x.label };
    if (x.kind === 'catalog') {
      const item = CATALOG.find((c) => c.key === x.key);
      return { emoji: item?.emoji ?? '🎉', label: t(`photoCard.t_${x.key}`) };
    }
    return { emoji: '💡', label: t('photoCard.customLabel') };
  };
  const isSelected = (x: Sel) =>
    !useCustom && (
      (x.kind === 'catalog' && sel.kind === 'catalog' && x.key === sel.key) ||
      (x.kind === 'scene' && sel.kind === 'scene' && x.scene === sel.scene)
    );

  const renderTile = (x: Sel, k: string) => {
    const { emoji, label } = tileLabel(x);
    const on = isSelected(x);
    return (
      <TouchableOpacity
        key={k}
        style={[s.themeTile, on && s.themeTileOn]}
        onPress={() => { setSel(x); setCustomIdea(''); }}
        activeOpacity={0.85}
      >
        <Text style={{ fontSize: 24 }}>{emoji}</Text>
        <Text style={[s.themeTileText, on && { color: '#fff' }]} numberOfLines={2}>{label}</Text>
      </TouchableOpacity>
    );
  };

  if (loading) {
    const msg = elapsed < 10 ? t('photoCard.wait1') : elapsed < 25 ? t('photoCard.wait2') : elapsed < 45 ? t('photoCard.wait3') : t('photoCard.wait4');
    return (
      <SafeAreaView style={s.container} edges={['top']}>
        <View style={s.loadingBox}>
          <Text style={s.title}>{t('photoCard.loadingTitle')}</Text>
          {photoUri && <Image source={{ uri: photoUri }} style={s.loadingPhoto} blurRadius={18} />}
          <ActivityIndicator size="large" color="#7C3AED" style={{ marginTop: 16 }} />
          <Text style={[s.hint, { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base }]}>{msg}</Text>
          <Text style={s.hint}>{t('photoCard.elapsed', { s: elapsed })}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn} activeOpacity={0.8}>
          <Text style={s.back}>‹ {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={s.topTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t('photoCard.topTitle')}</Text>
        <View style={{ width: 70 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 80, gap: 14 }}>
        {resultUrl ? (
          <>
            <Text style={s.title}>{t('photoCard.readyTitle')}</Text>
            <View style={s.cardWrap}>
              <Image source={{ uri: resultUrl }} style={s.cardImage} resizeMode="cover" />
              <LinearGradient colors={['transparent', 'rgba(20,8,50,0.75)']} style={s.cardScrim} pointerEvents="none" />
              <Text style={s.cardCaption}>{caption}</Text>
            </View>
            <TouchableOpacity style={[s.bigBtn, { backgroundColor: '#16A34A' }]} onPress={share} activeOpacity={0.85}>
              <Text style={s.bigBtnText}>{t('photoCard.share')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.bigBtn, { backgroundColor: '#7C3AED' }, versionsLeft <= 0 && { opacity: 0.4 }]}
              onPress={() => generate(true)}
              disabled={versionsLeft <= 0}
              activeOpacity={0.85}
            >
              <Text style={s.bigBtnText}>{t('photoCard.another')}</Text>
            </TouchableOpacity>
            <Text style={s.hint}>
              {versionsLeft > 0 ? t('photoCard.versionsLeft', { n: versionsLeft }) : t('photoCard.noMoreVersions')}
            </Text>
            <TouchableOpacity style={[s.bigBtn, { backgroundColor: '#0891B2' }]} onPress={() => { setResultUrl(null); setVersionsLeft(MAX_VERSIONS); }} activeOpacity={0.85}>
              <Text style={s.bigBtnText}>{t('photoCard.restart')}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Image source={MODE_IMAGES.tilePhoto} style={{ width: '100%', height: 150, borderRadius: 18 }} resizeMode="cover" />
            <View style={{ backgroundColor: '#BE185D', borderRadius: 18, borderWidth: 3, borderColor: '#F9A8D4', paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14, shadowColor: '#BE185D', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}>
              <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 34 }}>📸</Text>
              </View>
              <Text style={{ flex: 1, fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#FFFFFF', lineHeight: 26 }}>
                {t('photoCard.heroTitle')}
              </Text>
            </View>
            <Text style={[s.hint, { fontStyle: 'italic' }]}>{t('photoCard.intro')}</Text>

            {/* 1. Destinataire */}
            <Text style={s.step}>{t('photoCard.step1')}</Text>
            <TouchableOpacity style={[s.bigBtn, { backgroundColor: '#7C3AED' }]} onPress={() => setPickerOpen(true)} activeOpacity={0.85}>
              <Text style={s.bigBtnText}>{contact ? `👤 ${contact.name} — ${t('photoCard.changeContact')}` : t('photoCard.pickContact')}</Text>
            </TouchableOpacity>

            {/* 2. Occasion */}
            <Text style={s.step}>{contact ? t('photoCard.step2Named', { name: extractFirstName(contact.name) }) : t('photoCard.step2')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {PHOTO_OCCASIONS.filter(([v]) => !((v === 'mothersday' && contact?.civilite === 'M.') || (v === 'fathersday' && contact?.civilite === 'Mme'))).map(([v, e]) => (
                <TouchableOpacity
                  key={v}
                  style={[s.chip, { width: '48%', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6 }, occasion === v && s.chipActive]}
                  onPress={() => setOccasion(v)}
                  activeOpacity={0.85}
                >
                  <Text style={[s.chipText, { fontSize: Typography.sm }, occasion === v && { color: '#fff' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{e} {t(`create.occasions.${v}`)}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* 3. Photo */}
            <Text style={s.step}>{t('photoCard.step3')}</Text>
            <Text style={s.hint}>{t('photoCard.photoHint')}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {([['person', '👤', 'subjectPerson'], ['animal', '🐾', 'subjectAnimal']] as const).map(([v, e, k]) => (
                <TouchableOpacity
                  key={v}
                  style={[s.chip, { flex: 1, alignItems: 'center', paddingVertical: 12 }, subject === v && s.chipActive]}
                  onPress={() => setSubject(v)}
                  activeOpacity={0.85}
                >
                  <Text style={[s.chipText, { fontSize: Typography.sm }, subject === v && { color: '#fff' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{e} {t(`photoCard.${k}`)}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {subject === 'animal' && <Text style={s.hint}>{t('photoCard.photoHintAnimal')}</Text>}
            {subject === 'person' && (
              <TouchableOpacity
                style={[s.consentRow, consent && s.consentRowOn]}
                onPress={() => setConsent((v) => !v)}
                activeOpacity={0.85}
              >
                <View style={[s.checkbox, consent && s.checkboxOn]}>
                  {consent && <Text style={s.checkMark}>✓</Text>}
                </View>
                <Text style={s.consentText}>{t('photoCard.consent')}</Text>
              </TouchableOpacity>
            )}
            <View style={{ gap: 10 }}>
              <TouchableOpacity style={[s.bigBtn, { backgroundColor: '#7C3AED' }, !consentOk && { opacity: 0.55 }]} onPress={() => pickPhoto('camera')} activeOpacity={0.85}>
                <Text style={s.bigBtnText}>{t('photoCard.btnCamera')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.bigBtn, { backgroundColor: '#0891B2' }, !consentOk && { opacity: 0.55 }]} onPress={() => pickPhoto('gallery')} activeOpacity={0.85}>
                <Text style={s.bigBtnText}>{t('photoCard.btnGallery')}</Text>
              </TouchableOpacity>
            </View>
            {photoUri && (
              <View style={{ alignItems: 'center', gap: 6 }}>
                <Image source={{ uri: photoUri }} style={s.pickedPhoto} resizeMode="cover" />
                <Text style={[s.hint, { fontFamily: 'BeVietnamPro_700Bold', color: '#16A34A' }]}>{t('photoCard.photoReady')}</Text>
              </View>
            )}

            {/* 4. Thème */}
            <Text style={s.step}>{t('photoCard.step4')}</Text>
            {!contact ? (
              <Text style={s.hint}>{t('photoCard.needContact')}</Text>
            ) : (
              <>
                <Text style={[s.hint, { fontFamily: 'BeVietnamPro_700Bold', textAlign: 'left' }]}>
                  {t('photoCard.ideasFor', { name: firstName })}
                </Text>
                {ideasLoading ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <ActivityIndicator color="#7C3AED" />
                    <Text style={s.hint}>{t('photoCard.loadingIdeas')}</Text>
                  </View>
                ) : (
                  <View style={s.tileGrid}>{tiles.map((x, i) => renderTile(x, `t${i}`))}</View>
                )}

                <TouchableOpacity onPress={() => setShowAll((v) => !v)} activeOpacity={0.85} style={[s.showAllBtn, showAll && s.showAllBtnOpen]}>
                  <Text style={[s.showAllBtnText, showAll && { color: '#7C3AED' }]}>
                    {showAll ? '▲ ' : '🎨 '}{showAll ? t('photoCard.hideAll') : `${t('photoCard.showAll')} (${CATALOG.length}) ▼`}
                  </Text>
                </TouchableOpacity>
                {showAll && (
                  <View style={s.tileGrid}>
                    {CATALOG.map((c) => renderTile({ kind: 'catalog', key: c.key }, `all-${c.key}`))}
                  </View>
                )}

                <Text style={[s.hint, { fontFamily: 'BeVietnamPro_700Bold', textAlign: 'left' }]}>💡 {t('photoCard.customLabel')}</Text>
                <TextInput
                  value={customIdea}
                  onChangeText={setCustomIdea}
                  maxLength={100}
                  placeholder={t('photoCard.customPlaceholder')}
                  placeholderTextColor="#9CA3AF"
                  style={s.input}
                />
                {useCustom && <Text style={[s.hint, { color: '#7C3AED' }]}>{t('photoCard.customUsed')}</Text>}
              </>
            )}

            {/* 5. Légende */}
            <Text style={s.step}>{t('photoCard.step5')}</Text>
            <TextInput
              value={caption}
              onChangeText={setCaption}
              maxLength={80}
              style={s.input}
              placeholderTextColor="#9CA3AF"
            />

            <TouchableOpacity
              style={[s.bigBtn, { backgroundColor: '#16A34A' }, (!photoB64 || !consentOk || !contact) && { opacity: 0.4 }]}
              onPress={() => generate(false)}
              disabled={!photoB64 || !consentOk || !contact}
              activeOpacity={0.85}
            >
              <Text style={s.bigBtnText}>{t('photoCard.create')}</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {/* Sélecteur de contact */}
      <Modal visible={pickerOpen} animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <SafeAreaView style={s.container} edges={['top']}>
          <View style={s.topbar}>
            <TouchableOpacity onPress={() => setPickerOpen(false)} style={s.backBtn} activeOpacity={0.8}>
              <Text style={s.back}>‹ {t('common.back')}</Text>
            </TouchableOpacity>
            <Text style={s.topTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t('photoCard.step1').replace(/^1\.\s*/, '')}</Text>
            <View style={{ width: 70 }} />
          </View>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('photoCard.contactSearch')}
            placeholderTextColor="#9CA3AF"
            style={[s.input, { margin: Spacing[4] }]}
          />
          <FlatList
            data={listedContacts}
            keyExtractor={(c) => c.id}
            ListEmptyComponent={<Text style={[s.hint, { marginTop: 24 }]}>{t('photoCard.noContact')}</Text>}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={s.contactRow}
                onPress={() => { setContact(item); setPickerOpen(false); setSearch(''); }}
                activeOpacity={0.8}
              >
                <Text style={s.contactRowText}>{item.name}</Text>
              </TouchableOpacity>
            )}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    topbar: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: Spacing[4], paddingVertical: 12,
      borderBottomWidth: 0.5, borderBottomColor: '#DDD6FE',
    },
    backBtn: { backgroundColor: '#7C3AED', borderRadius: 999, paddingVertical: 10, paddingHorizontal: 16 },
    back: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#fff' },
    topTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography['2xl'], color: C.onSurface },
    title: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: C.onSurface, textAlign: 'center' },
    hint: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: C.onSurfaceVariant, lineHeight: 20, textAlign: 'center' },
    step: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#7C3AED' },
    consentRow: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#FEF3C7', borderRadius: Radii.lg, padding: 16, borderWidth: 3, borderColor: '#F59E0B' },
    consentRowOn: { backgroundColor: '#DCFCE7', borderColor: '#16A34A' },
    checkbox: { width: 36, height: 36, borderRadius: 8, borderWidth: 3, borderColor: '#B45309', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
    checkboxOn: { backgroundColor: '#16A34A', borderColor: '#16A34A' },
    checkMark: { color: '#fff', fontSize: 24, fontWeight: '800' },
    consentText: { flex: 1, fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: C.onSurface, lineHeight: 19 },
    pickedPhoto: { width: 150, height: 200, borderRadius: Radii.lg },
    chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: Radii.full, borderWidth: 2, borderColor: '#7C3AED' },
    chipActive: { backgroundColor: '#7C3AED' },
    chipText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#7C3AED' },
    tileGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
    themeTile: { width: '48%', minHeight: 78, borderRadius: Radii.lg, borderWidth: 2, borderColor: '#7C3AED', backgroundColor: '#EDE9FE', padding: 8, alignItems: 'center', justifyContent: 'center', gap: 4 },
    themeTileOn: { backgroundColor: '#7C3AED' },
    themeTileText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#1F1147', textAlign: 'center' },
    linkBtn: { alignSelf: 'flex-start', paddingVertical: 6 },
    showAllBtn: { alignSelf: 'stretch', alignItems: 'center', backgroundColor: '#7C3AED', borderRadius: 999, paddingVertical: 13, paddingHorizontal: 16, marginVertical: 6 },
    showAllBtnOpen: { backgroundColor: '#F5F3FF', borderWidth: 1.5, borderColor: '#7C3AED' },
    showAllBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#fff' },
    linkBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#7C3AED' },
    input: { borderWidth: 2, borderColor: '#C4B5FD', backgroundColor: '#fff', borderRadius: Radii.lg, paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: '#1F1147' },
    bigBtn: { borderRadius: Radii.xl, paddingVertical: 20, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FDE047', minHeight: 66 },
    bigBtnText: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: '#FFFFFF', textAlign: 'center' },
    contactRow: { paddingVertical: 16, paddingHorizontal: Spacing[4], borderBottomWidth: 0.5, borderBottomColor: '#E5E7EB' },
    contactRowText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.base, color: C.onSurface },
    cardWrap: { borderRadius: Radii.xl, overflow: 'hidden', aspectRatio: 2 / 3, backgroundColor: '#000' },
    cardImage: { width: '100%', height: '100%' },
    cardScrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '32%' },
    cardCaption: {
      position: 'absolute', left: 14, right: 14, bottom: 18, textAlign: 'center',
      fontFamily: 'Pacifico_400Regular', fontSize: 31, lineHeight: 44, color: '#FFE27A',
      textShadowColor: 'rgba(60,20,0,0.9)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8,
    },
    loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing[4], gap: 12 },
    loadingPhoto: { width: 200, height: 260, borderRadius: Radii.xl, marginTop: 8 },
  });
}
