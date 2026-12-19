import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Dimensions,
  Alert,
  Keyboard,
  ActivityIndicator,
  Modal,
  Image,
  useWindowDimensions,
} from 'react-native';
import { MODE_IMAGES } from '../../../src/constants/modeImages';
import { OCCASION_IMAGES } from '../../../src/constants/occasionImages';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { vocalIntent } from '../../../src/utils/scrollRegistry';
import { alertMissing } from '../../../src/utils/alertMissing';
import { useTranslation } from 'react-i18next';
import i18n from '../../../src/i18n';
import { useContacts, useContact, useMyPets, useUpdateContact } from '../../../src/hooks/useContacts';
import { useCreateStore } from '../../../src/stores/createStore';
import { useAIGenerate } from '../../../src/hooks/useAIGenerate';
import { saveMessage } from '../../../src/services/messages.service';
import { supabase } from '../../../src/services/supabase';
import { useAuthStore } from '../../../src/stores/authStore';
import { getAge } from '../../../src/utils/dateHelpers';
import { Colors, Typography, Spacing, Radii, Shadows } from '../../../src/constants/theme';
import { useColors } from '../../../src/hooks/useColors';
import { useTablet } from '../../../src/hooks/useTablet';
import { HelpModal } from '../../../src/components/ui/HelpModal';
import { PremiumGateModal } from '../../../src/components/ui/PremiumGateModal';
import type { Relation } from '../../../src/types/models';
import type { MessageFormat, MessageTone } from '../../../src/types/models';
import type { PersonalityTag, PetPersonalityTag, DogPersonalityTag, CatPersonalityTag, Occasion } from '../../../src/stores/createStore';
import { BIRTHDAY_GROUPS, BIRTHDAY_CATEGORY_META, type BirthdayCategory } from '../../../src/constants/birthdayMessages';
import { YOUTH_GRADUATION_LIBRARY, YOUTH_FIRSTJOB_LIBRARY } from '../../../src/constants/youthMessages';
import { extractFirstName } from '../../../src/utils/nameHelpers';
import { confirmIsParent } from '../../../src/utils/childParentConsent';
import { FROM_CHILD_BIRTHDAY, FROM_CHILD_NAMEDAY } from '../../../src/constants/fromChildMessages';
import { FROM_CHILD_OTHER_BIRTHDAY, FROM_CHILD_OTHER_NAMEDAY } from '../../../src/constants/fromChildOtherMessages';
import { FROM_CHILD_PARENTDAY_BY_AGE, FROM_CHILD_PARENTDAY } from '../../../src/constants/fromChildParentDay';
import { PARENTDAY_I18N, PARENTDAY_ROLE, PARENTDAY_FETE, type ParentDayLang } from '../../../src/constants/fromChildParentDayI18n';
import { childCanWrite, pickByAge, FROM_CHILD_BIRTHDAY_BY_AGE, FROM_CHILD_NAMEDAY_BY_AGE, FROM_CHILD_OTHER_BIRTHDAY_BY_AGE, FROM_CHILD_OTHER_NAMEDAY_BY_AGE } from '../../../src/constants/fromChildByAge';
import { useCardTemplates } from '../../../src/hooks/useCards';
import { CardThumbnail } from '../../../src/components/cards/CardThumbnail';
import { FETE_GROUPS, type FeteSubGroup } from '../../../src/constants/feteMessages';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ── Occasion definitions ──────────────────────────────────────────────────────

const OCCASIONS: { value: Occasion; label: string; emoji: string; color: string }[] = [
  { value: 'birthday',   label: 'Anniversaire',   emoji: '🎁', color: '#9b6bb5' },
  { value: 'nameday',    label: 'Bonne Fête',     emoji: '🌸', color: '#e88fa3' },
  { value: 'wedding',    label: 'Mariage',        emoji: '💍', color: '#c9a8e0' },
  { value: 'engagement', label: 'Fiançailles',    emoji: '💎', color: '#E91E63' },
  { value: 'birth',      label: 'Naissance',      emoji: '👶', color: '#fdd34d' },
  { value: 'baptism',    label: 'Baptême',        emoji: '🕊️', color: '#90CAF9' },
  { value: 'communion',  label: 'Communion',      emoji: '✝️', color: '#A5D6A7' },
  { value: 'graduation', label: 'Diplôme',        emoji: '🎓', color: '#4CAF50' },
  { value: 'promotion',  label: 'Promotion',      emoji: '📈', color: '#2196F3' },
  { value: 'thanks',     label: 'Remerciements',  emoji: '🙏', color: '#FF9800' },
  { value: 'newyear',    label: 'Nouvel An',      emoji: '🎆', color: '#9C27B0' },
  { value: 'christmas',  label: 'Noël',           emoji: '🎄', color: '#C62828' },
  { value: 'easter',     label: 'Pâques',         emoji: '🐣', color: '#7CB342' },
  { value: 'valentines', label: 'Saint-Valentin', emoji: '💝', color: '#E91E63' },
  { value: 'mothersday', label: 'Fête des Mères', emoji: '👩', color: '#F06292' },
  { value: 'fathersday', label: 'Fête des Pères', emoji: '👨', color: '#1976D2' },
  { value: 'halloween',  label: 'Halloween',      emoji: '🎃', color: '#E65100' },
  { value: 'retirement', label: 'Retraite',       emoji: '🌴', color: '#00796B' },
  { value: 'support',    label: 'Soutien',        emoji: '🤍', color: '#5C8FA8' },
  { value: 'greetings', label: 'Coucou !',        emoji: '👋', color: '#43A047' },
];

const SUPPORT_SUBTYPES: { value: NonNullable<import('../../../src/stores/createStore').OccasionExtras['supportType']>; label: string; emoji: string }[] = [
  { value: 'bereavement', label: 'Deuil & condoléances', emoji: '🕊️' },
  { value: 'illness',     label: 'Maladie',        emoji: '🌿' },
  { value: 'breakup',     label: 'Séparation',     emoji: '💔' },
  { value: 'hardtime',    label: 'Période difficile', emoji: '🧠' },
  { value: 'encouragement', label: 'Encouragement', emoji: '💪' },
];

/** Returns true if the occasion uses an "age" field */
function hasAge(occasion: Occasion): boolean {
  return occasion === 'birthday' || occasion === 'graduation';
}

/** Returns true if the "mode J'ai oublié" makes sense */
function hasLateMode(occasion: Occasion): boolean {
  return occasion === 'birthday' || occasion === 'nameday';
}

/** Returns true if personality tags make sense */
function hasPersonality(occasion: Occasion): boolean {
  return occasion === 'birthday' || occasion === 'nameday' || occasion === 'wedding' || occasion === 'custom';
}

/** Returns true if this is a support/difficult moment occasion */
function isSupportOccasion(occasion: Occasion): boolean {
  return occasion === 'support';
}

/** Occasions religieuses/solennelles : pas d'humour ni de blague */
function isSolemnOccasion(occasion: Occasion): boolean {
  return occasion === 'baptism' || occasion === 'communion';
}


const RELATION_LABELS: Record<string, string> = {
  best_friend: 'Meilleur·e ami·e',
  friend: 'Ami·e',
  family: 'Famille',
  partner: 'Amour',
  colleague: 'Collègue',
  other: 'Connaissance',
  pet: 'Animal',
  child_of: 'Enfant',
};

function getRelationLabel(c: { relation: string; child_gender?: string | null; child_parent_contact_id?: string | null; child_parent_name?: string | null; pet_owner_name?: string | null }, allContacts: { id: string; name: string; civilite?: string | null; partner_contact_id?: string | null }[]): string {
  if (c.relation === 'pet') return c.pet_owner_name ? `Animal de ${c.pet_owner_name}` : 'Animal';
  if (c.relation !== 'child_of') return RELATION_LABELS[c.relation] ?? c.relation;
  const gender = c.child_gender;
  const role = gender === 'female' ? 'Fille de' : gender === 'male' ? 'Fils de' : 'Enfant de';
  const parent = allContacts.find((p) => p.id === c.child_parent_contact_id);
  if (!parent) return c.child_parent_name ? `${role} ${c.child_parent_name}` : 'Enfant';
  const partner = allContacts.find((p) => p.id === (parent as any).partner_contact_id);
  if (!partner) return `${role} ${parent.name}`;
  const isMale = parent.civilite === 'M.';
  const [p1, p2] = isMale ? [parent, partner] : [partner, parent];
  return p1.name === p2.name
    ? `${role} ${p1.name[0]}. et ${p2.name[0]}. ${p1.name}`
    : `${role} ${p1.name} et ${p2.name}`;
}

const RELATIONS: { value: Relation; label: string; emoji: string }[] = [
  { value: 'colleague', label: 'Collègue', emoji: '💼' },
  { value: 'partner', label: 'Amour', emoji: '💑' },
  { value: 'best_friend', label: 'Meilleur·e ami·e', emoji: '💜' },
  { value: 'friend', label: 'Ami·e', emoji: '😊' },
  { value: 'family', label: 'Famille', emoji: '👨‍👩‍👧' },
  { value: 'other', label: 'Connaissance', emoji: '👤' },
];

const PERSONALITY_TAGS: { value: PersonalityTag; label: string }[] = [
  { value: 'drôle', label: 'Drôle' }, { value: 'calme', label: 'Calme' },
  { value: 'passionné', label: 'Passionné·e' }, { value: 'créatif', label: 'Créatif·ve' },
  { value: 'sportif', label: 'Sportif·ve' }, { value: 'gourmand', label: 'Gourmand·e' },
  { value: 'voyageur', label: 'Voyageur·se' }, { value: 'geek', label: 'Geek' },
];

const DOG_TAGS: { value: DogPersonalityTag; label: string; emoji: string }[] = [
  { value: 'câlin',        label: 'Câlin',           emoji: '🤗' },
  { value: 'joueur',       label: 'Joueur',          emoji: '🎾' },
  { value: 'gourmand',     label: 'Gourmand',        emoji: '🍖' },
  { value: 'peureux',      label: 'Peureux',         emoji: '😨' },
  { value: 'protecteur',   label: 'Protecteur',      emoji: '🛡️' },
  { value: 'bavard',       label: 'Bavard',          emoji: '🗣️' },
  { value: 'énergique',    label: 'Énergique',       emoji: '⚡' },
  { value: 'canapé-addict',label: 'Canapé-addict',  emoji: '🛋️' },
  { value: 'chasseur',     label: 'Chasseur',        emoji: '🐿️' },
  { value: 'fidèle',       label: 'Fidèle',          emoji: '❤️' },
];

const CAT_TAGS: { value: CatPersonalityTag; label: string; emoji: string }[] = [
  { value: 'royal',             label: 'Royal',              emoji: '👑' },
  { value: 'indifférent',       label: 'Indifférent',        emoji: '😑' },
  { value: 'destructeur',       label: 'Destructeur',        emoji: '💥' },
  { value: 'chasseur nocturne', label: 'Chasseur nocturne',  emoji: '🌙' },
  { value: 'gourmet difficile', label: 'Gourmet difficile',  emoji: '🍽️' },
  { value: 'câlin capricieux',  label: 'Câlin capricieux',   emoji: '😽' },
  { value: 'contemplatif',      label: 'Contemplatif',       emoji: '🔮' },
  { value: 'jaloux',            label: 'Jaloux',             emoji: '😾' },
  { value: 'acrobate',          label: 'Acrobate',           emoji: '🤸' },
  { value: 'mystérieux',        label: 'Mystérieux',         emoji: '✨' },
];

const TONES: { value: MessageTone; label: string; emoji: string }[] = [
  { value: 'humorous', label: 'Humoristique', emoji: '😂' },
  { value: 'touching', label: 'Touchant', emoji: '🥹' },
  { value: 'playful', label: 'Chaleureux', emoji: '🤗' },
  { value: 'poetic', label: 'Poétique', emoji: '🌙' },
  { value: 'childlike', label: 'Enfantin ✨', emoji: '🧸' },
];

const FORMATS: { value: MessageFormat; label: string; emoji: string }[] = [
  { value: 'song', label: 'Chanson', emoji: '🎵' },
  { value: 'poem', label: 'Poème', emoji: '✍️' },
  { value: 'message', label: 'Message', emoji: '💬' },
];

// ── Langues disponibles pour le message ──────────────────────────────────────
const MESSAGE_LANGUAGES = [
  { code: 'fr', flag: '🇫🇷', label: 'Français' },
  { code: 'en', flag: '🇬🇧', label: 'Anglais' },
  { code: 'de', flag: '🇩🇪', label: 'Allemand' },
  { code: 'es', flag: '🇪🇸', label: 'Espagnol' },
  { code: 'it', flag: '🇮🇹', label: 'Italien' },
  { code: 'pt', flag: '🇵🇹', label: 'Portugais' },
];

// ── Section label ─────────────────────────────────────────────────────────────
function SectionLabel({ text, large }: { text: string; large?: boolean }) {
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  return <Text style={[styles.sectionLabel, large && styles.sectionLabelLarge]}>{text}</Text>;
}

// ── Extra fields per occasion ─────────────────────────────────────────────────
function ExtraFields({ color }: { color: string }) {
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const { t } = useTranslation();
  const { occasion, extras, setExtras, contactName, contactId, relation } = useCreateStore();
  const bg = color + '18'; // fond très léger de la couleur de l'occasion

  // Mariage / fiançailles : prénom de l'autre personne du couple, enregistré sur la fiche du contact
  const { data: allContacts = [] } = useContacts();
  const currentContact = allContacts.find((c) => c.id === contactId);
  const linkedPartner = currentContact?.partner_contact_id ? allContacts.find((c) => c.id === currentContact.partner_contact_id) : undefined;
  const savedSpouse = currentContact?.spouse_name?.trim() || (linkedPartner ? extractFirstName(linkedPartner.name) : '');
  const isCouple = occasion === 'wedding' || occasion === 'engagement';
  // Naissance / baptême : le prénom de l'enfant est propre à chaque message, on ne le garde pas d'un contact à l'autre
  const isChild = occasion === 'birth' || occasion === 'baptism';
  useEffect(() => {
    if (!isChild) return;
    const key = contactId ?? '';
    if (extras.babyForContactId !== key) {
      setExtras({ babyName: '', parent2Name: '', babyForContactId: key });
    }
  }, [isChild, contactId]);
  useEffect(() => {
    if (!isCouple) return;
    const key = contactId ?? '';
    if (extras.partner2ForContactId !== key) {
      setExtras({ partner2Name: savedSpouse, partner2ForContactId: key });
    } else if (!extras.partner2Name && savedSpouse) {
      setExtras({ partner2Name: savedSpouse });
    }
  }, [isCouple, contactId, savedSpouse]);

  const wrap = (children: React.ReactNode) => (
    <View style={{ backgroundColor: bg, borderRadius: 12, padding: 12, marginTop: 8, marginBottom: 8, borderWidth: 1.5, borderColor: color }}>
      {children}
    </View>
  );

  switch (occasion) {
    case 'wedding':
    case 'engagement': {
      // Le contact est l'un des deux mariés/fiancés. S'il s'agit du/de la partenaire de l'utilisateur, l'autre membre du couple, c'est l'utilisateur : rien à demander.
      if (relation === 'partner') return null;
      const who = contactName ? extractFirstName(contactName) : t('create.thisPerson');
      const isWedding = occasion === 'wedding';
      return wrap(
        <>
          <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: Colors.onSurface, lineHeight: 18, marginBottom: 8 }}>
            {t(isWedding ? 'create.weddingOtherHint' : 'create.engagementOtherHint', { name: who })}
          </Text>
          <TextInput
            style={[styles.input, { backgroundColor: 'rgba(255,255,255,0.7)' }, !extras.partner2Name?.trim() && { borderWidth: 2, borderColor: '#DC2626' }]}
            value={extras.partner2Name ?? ''}
            onChangeText={(v) => setExtras({ partner2Name: v })}
            placeholder={t(isWedding ? 'create.weddingOtherPh' : 'create.engagementOtherPh')}
            placeholderTextColor={Colors.outlineVariant}
            autoCapitalize="words"
          />
        </>
      );
    }

    case 'birth': {
      // Le contact est le parent du bébé : le message lui est adressé, on ne lui parle pas comme au nouveau-né.
      const who = contactName ? extractFirstName(contactName) : t('create.thisPerson');
      return wrap(
        <>
          <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: Colors.onSurface, lineHeight: 18, marginBottom: 8 }}>
            {t('create.birthParentHint', { name: who })}
          </Text>
          <TextInput
            style={[styles.input, { backgroundColor: 'rgba(255,255,255,0.7)', marginBottom: 8 }, !extras.babyName?.trim() && { borderWidth: 2, borderColor: '#DC2626' }]}
            value={extras.babyName ?? ''}
            onChangeText={(v) => setExtras({ babyName: v })}
            placeholder={t('create.babyNamePh')}
            placeholderTextColor={Colors.outlineVariant}
            autoCapitalize="words"
          />
          <TextInput
            style={[styles.input, { backgroundColor: 'rgba(255,255,255,0.7)' }]}
            value={extras.parent2Name ?? ''}
            onChangeText={(v) => setExtras({ parent2Name: v })}
            placeholder={t('create.birthOtherParentPh')}
            placeholderTextColor={Colors.outlineVariant}
            autoCapitalize="words"
          />
        </>
      );
    }

    case 'baptism': {
      // Le contact est le parent de l'enfant baptisé : le message lui est adressé.
      const who = contactName ? extractFirstName(contactName) : t('create.thisPerson');
      return wrap(
        <>
          <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: Colors.onSurface, lineHeight: 18, marginBottom: 8 }}>
            {t('create.baptismParentHint', { name: who })}
          </Text>
          <TextInput
            style={[styles.input, { backgroundColor: 'rgba(255,255,255,0.7)' }, !extras.babyName?.trim() && { borderWidth: 2, borderColor: '#DC2626' }]}
            value={extras.babyName ?? ''}
            onChangeText={(v) => setExtras({ babyName: v })}
            placeholder={t('create.baptismChildPh')}
            placeholderTextColor={Colors.outlineVariant}
            autoCapitalize="words"
          />
          <TextInput
            style={[styles.input, { backgroundColor: 'rgba(255,255,255,0.7)', marginTop: 8 }]}
            value={extras.parent2Name ?? ''}
            onChangeText={(v) => setExtras({ parent2Name: v })}
            placeholder={t('create.birthOtherParentPh')}
            placeholderTextColor={Colors.outlineVariant}
            autoCapitalize="words"
          />
        </>
      );
    }

    case 'promotion':
      return wrap(
        <TextInput
          style={[styles.input, { backgroundColor: 'rgba(255,255,255,0.7)' }]}
          value={extras.newJobTitle ?? ''}
          onChangeText={(v) => setExtras({ newJobTitle: v })}
          placeholder={t('create.newJobTitlePh')}
          placeholderTextColor={Colors.outlineVariant}
        />
      );

    case 'thanks':
      return wrap(
        <TextInput
          style={[styles.input, styles.textArea, { backgroundColor: 'rgba(255,255,255,0.7)' }]}
          value={extras.thankReason ?? ''}
          onChangeText={(v) => setExtras({ thankReason: v })}
          placeholder={t('create.thankReasonPh')}
          placeholderTextColor={Colors.outlineVariant}
          multiline
          numberOfLines={3}
        />
      );

    case 'support':
      return wrap(
        <>
          <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: '#5C8FA8', marginBottom: 8 }}>
            {t('create.supportWhatIsIt')}
          </Text>
          <View style={styles.chipRow}>
            {SUPPORT_SUBTYPES.map((s) => (
              <TouchableOpacity
                key={s.value}
                style={[styles.chip, extras.supportType === s.value && { backgroundColor: '#5C8FA820', borderColor: '#5C8FA8' }]}
                onPress={() => setExtras({ supportType: extras.supportType === s.value ? undefined : s.value })}
              >
                <Text style={styles.chipEmoji}>{s.emoji}</Text>
                <Text style={[styles.chipLabel, extras.supportType === s.value && { color: '#5C8FA8', fontFamily: 'BeVietnamPro_700Bold' }]}>
                  {t(`create.supportSubtypes.${s.value}`, s.label)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      );

    case 'custom':
      return wrap(
        <TextInput
          style={[styles.input, { backgroundColor: 'rgba(255,255,255,0.7)' }]}
          value={extras.customOccasionLabel ?? ''}
          onChangeText={(v) => setExtras({ customOccasionLabel: v })}
          placeholder={t('create.customOccasionPh')}
          placeholderTextColor={Colors.outlineVariant}
          autoCapitalize="sentences"
        />
      );

    default:
      return null;
  }
}

// Occasions qui demandent des informations supplémentaires (prénom de l'autre marié·e, de l'enfant…)
const OCCASIONS_WITH_EXTRAS = new Set(['wedding', 'engagement', 'birth', 'baptism', 'promotion', 'thanks', 'support', 'custom']);

// ── Contact chooser (étape initiale) ─────────────────────────────────────────
type ModeHero = { image: any; emoji: string; noIcon?: boolean; topTitle?: string; title: string; sub?: string; boldSub?: string; body?: string; intro?: string };

function ContactChooser({ onExisting, onNew, hero }: { onExisting: () => void; onNew: () => void; hero?: ModeHero | null }) {
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const { t } = useTranslation();
  const { isTablet } = useTablet();
  const router = useRouter();
  // Avec une photo de mode, la page peut dépasser l'écran : elle devient défilante
  const Body: any = hero ? ScrollView : View;
  const bodyProps = hero
    ? { contentContainerStyle: [styles.chooserContent, { flex: undefined, flexGrow: 1, paddingBottom: 120 }, isTablet && styles.chooserContentTablet], showsVerticalScrollIndicator: false }
    : { style: [styles.chooserContent, isTablet && styles.chooserContentTablet] };
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{hero?.topTitle ?? t('create.createMessageTitle')}</Text>
        <View style={{ minWidth: 70 }} />
      </View>
      <Body {...bodyProps}>
        {hero ? (
          <>
            <FullImage source={hero.image} />
            <View style={{ backgroundColor: '#BE185D', borderRadius: 18, borderWidth: 3, borderColor: '#F9A8D4', paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14, shadowColor: '#BE185D', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}>
              {hero.noIcon ? null : (
                <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 34 }}>{hero.emoji}</Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: '#FFFFFF', lineHeight: 26 }}>{hero.title}</Text>
                {hero.sub ? <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.base, color: '#FFFFFF', lineHeight: 22, marginTop: 4 }}>{hero.sub}</Text> : null}
                {hero.boldSub ? <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#FFFFFF', lineHeight: 22, marginTop: 4 }}>{hero.boldSub}</Text> : null}
              </View>
            </View>
            {hero.intro ? (
              <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
                <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                  {hero.intro}
                </Text>
              </View>
            ) : null}
            {hero.body ? (
              <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
                <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>{hero.body}</Text>
              </View>
            ) : null}
          </>
        ) : (
          <LinearGradient colors={['#9b6bb5', '#7C3AED', '#4A148C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chooserHero}>
            <Text style={styles.chooserHeroEmoji}>✨</Text>
            <Text style={styles.chooserHeroTagline}>{t('create.chooserTagline')}</Text>
          </LinearGradient>
        )}

        <Text style={styles.chooserTitle}>{t('create.whoIsMessage')}</Text>
        <Text style={styles.chooserSub}>{t('create.chooserContactSub')}</Text>

        <TouchableOpacity style={styles.chooserBtn} onPress={onExisting} activeOpacity={0.85}>
          <Text style={styles.chooserBtnEmoji}>👥</Text>
          <View style={styles.chooserBtnText}>
            <Text style={styles.chooserBtnTitle}>{t('create.existingContact')}</Text>
            <Text style={styles.chooserBtnSub}>{t('create.existingContactSub')}</Text>
          </View>
          <Text style={styles.chooserArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.chooserBtn, styles.chooserBtnSecondary]} onPress={onNew} activeOpacity={0.85}>
          <Text style={styles.chooserBtnEmoji}>✚</Text>
          <View style={styles.chooserBtnText}>
            <Text style={[styles.chooserBtnTitle, { color: Colors.primary }]}>{t('create.newContact')}</Text>
            <Text style={[styles.chooserBtnSub, { color: Colors.onSurfaceVariant }]}>{t('create.newContactSub')}</Text>
          </View>
          <Text style={styles.chooserArrow}>›</Text>
        </TouchableOpacity>
      </Body>
    </SafeAreaView>
  );
}

// ── Contact list picker ───────────────────────────────────────────────────────
// Mode jeune : tranche d'âge couverte par les messages (13-25 ans)
const YOUTH_RANGE: [number, number] = [13, 25];

function ContactListPicker({ onSelect, onBack, youth, heading }: { onSelect: (id: string, name: string, rel: Relation) => void; onBack: () => void; youth?: boolean; heading?: string }) {
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const { t } = useTranslation();
  const { isTablet } = useTablet();
  const { data: contacts = [] } = useContacts();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'humans' | 'pets' | null>(null);
  // Mode jeune : aucune liste tant qu'on n'a pas touché l'un des deux boutons
  const [youthMode, setYouthMode] = useState<'range' | 'all' | null>(null);
  const youthFilter = !!youth && youthMode !== 'all';
  const rangeP = { min: YOUTH_RANGE[0], max: YOUTH_RANGE[1] };
  const humansAll = contacts.filter((c) => c.relation !== 'pet');
  const allHumansCount = humansAll.length;
  const youthCount = humansAll.filter((c) => { const a = c.birthday ? getAge(c.birthday, false) : null; return a !== null && a >= YOUTH_RANGE[0] && a <= YOUTH_RANGE[1]; }).length;
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  const filtered = contacts.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));
  const humans = filtered.filter((c) => {
    if (c.relation === 'pet') return false;
    if (!youthFilter) return true;
    const a = c.birthday ? getAge(c.birthday, false) : null;
    return a !== null && a >= YOUTH_RANGE[0] && a <= YOUTH_RANGE[1];
  }).sort(byName);
  const pets = youth ? [] : filtered.filter((c) => c.relation === 'pet').sort(byName);
  // Par défaut : les humains, sauf s'il n'y en a aucun (alors les animaux)
  const activeTab = tab ?? (humans.length === 0 && pets.length > 0 ? 'pets' : 'humans');
  const shown = youth && youthMode === null ? [] : activeTab === 'pets' ? pets : humans;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t('create.chooseContact')}</Text>
        <View style={{ minWidth: 70 }} />
      </View>
      <View style={[{ padding: Spacing[4] }, isTablet && styles.chooserContentTablet]}>
        {heading ? <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#BE185D', marginBottom: 12 }}>{heading}</Text> : null}
        <TextInput
          style={styles.input}
          value={search}
          onChangeText={setSearch}
          placeholder={t('create.search')}
          placeholderTextColor={Colors.outlineVariant}
          autoFocus
        />
        {youth ? (
          <View style={{ marginTop: 12, gap: 10 }}>
            {([
              { key: 'range', active: youthMode === 'range', label: youthCount === 0 ? t('create.youthSeeNone', rangeP) : `${t('create.youthSeeRange', { ...rangeP, count: youthCount })} (${youthCount})` },
              { key: 'all', active: youthMode === 'all', label: `${t('modeJeune.pickerShowAll')} (${allHumansCount})` },
            ]).map((b) => (
              <TouchableOpacity
                key={b.key}
                onPress={() => setYouthMode(b.key as 'range' | 'all')}
                activeOpacity={0.85}
                style={{ paddingVertical: 16, paddingHorizontal: 14, borderRadius: Radii.xl, borderWidth: 3, borderColor: '#7C3AED', backgroundColor: b.active ? '#7C3AED' : '#FFFFFF', alignItems: 'center' }}
              >
                <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: b.active ? '#FFFFFF' : '#7C3AED', textAlign: 'center' }}>{b.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          {([
            { key: 'humans' as const, label: `👥 ${t('create.pickerHumans')} (${humans.length})` },
            { key: 'pets' as const, label: `🐾 ${t('create.pickerAnimals')} (${pets.length})` },
          ]).filter((b) => !youth || b.key === 'humans').map((b) => {
            const active = activeTab === b.key;
            return (
              <TouchableOpacity
                key={b.key}
                onPress={() => setTab(b.key)}
                activeOpacity={0.85}
                style={{ flex: 1, paddingVertical: 12, borderRadius: Radii.xl, borderWidth: 2, borderColor: active ? C.primary : Colors.outlineVariant, backgroundColor: active ? C.primary : Colors.white, alignItems: 'center' }}
              >
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.md, color: active ? C.onPrimary : Colors.onSurface }}>{b.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={isTablet ? styles.chooserContentTablet : undefined}>
        {shown.length === 0 && !(youth && youthMode === null) && (
          <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.sm, color: Colors.onSurfaceVariant, textAlign: 'center', padding: Spacing[4] }}>
            {activeTab === 'pets' ? t('create.pickerNoAnimals') : t('create.pickerNoHumans')}
          </Text>
        )}
        {shown.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={styles.contactRow}
            onPress={() => onSelect(c.id, c.name, c.relation)}
          >
            <View style={styles.contactAvatar}>
              <Text style={{ fontSize: 16, color: Colors.white }}>{c.name[0]?.toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.contactRowName}>{c.name}</Text>
              <Text style={styles.contactRowRelation}>{getRelationLabel(c as any, contacts as any[])}</Text>
            </View>
            <Text style={styles.chooserArrow}>›</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Card picker pour le flow "De la part de l'enfant" ────────────────────────
function CardPickerForChild({ occasion, contactId, contactName, senderName }: {
  occasion: string; contactId: string | null; contactName: string; senderName: string;
}) {
  const router = useRouter();
  const { t } = useTranslation();
  const { data: cards = [], isLoading } = useCardTemplates(occasion);
  const profile = useAuthStore((s) => s.profile);
  const isPremium = profile?.plan !== 'free';
  const [lockedCardGateVisible, setLockedCardGateVisible] = useState(false);
  if (isLoading || cards.length === 0) return null;
  return (
    <View style={{ marginTop: 20, gap: 10 }}>
      <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: Colors.onSurface }}>
        {t('create.cardPickerTitle')}
      </Text>
      <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: Colors.onSurfaceVariant, lineHeight: 18 }}>
        {t('create.cardPickerDesc', { name: senderName })}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 16 }}>
        {cards.slice(0, 8).map((card) => (
          <View key={card.id} style={{ width: 110 }}>
            <CardThumbnail
              template={card}
              isPremium={isPremium}
              onPress={() => router.push({
                pathname: '/(app)/cards/[id]',
                params: { id: card.id, contactName, ...(contactId ? { contactId } : {}), senderName },
              } as never)}
              onPressLocked={() => setLockedCardGateVisible(true)}
            />
          </View>
        ))}
      </ScrollView>
      <PremiumGateModal
        visible={lockedCardGateVisible}
        onClose={() => setLockedCardGateVisible(false)}
        emoji="⭐"
        title="Cette carte est exclusive Premium ⭐"
        description="Débloque cette carte animée et toutes les autres créations exclusives en passant en Premium — pour des messages encore plus mémorables."
      />
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
// Image d'illustration : même taille que celle de la page Message festif animé
function FullImage({ source }: { source: any }) {
  const { width: winW } = useWindowDimensions();
  return <Image source={source} style={{ width: '100%', height: Math.round((Math.min(winW, 700) - 32) * 2 / 3), borderRadius: 18 }} resizeMode="contain" />;
}

export default function CreateScreen() {
  const router = useRouter();
  const { isTablet } = useTablet();
  const insets = useSafeAreaInsets();
  const C = useColors();
  const { t, i18n } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const myProfile = useAuthStore((s) => s.profile);
  const { data: contacts = [] } = useContacts();
  const myPets = useMyPets();
  const updateContact = useUpdateContact();
  const { generate, isPending } = useAIGenerate(() => { vocalIntent.pending = ttsModeRef.current; bumpSessionKey(); router.push('/(app)/create/preview' as never); });

  const {
    contactId, contactName, relation, familySubRelation, petSubRelation, occasion, age,
    personalityTags, petPersonalityTags, memories, lateMode, format, tone, formality, extras, musicVoice, setMusicVoice,
    messageLanguage, setMessageLanguage,
    setContact, setFavouriteColor, setFamilySubRelation, setPetSubRelation, setOccasion, setAge,
    togglePersonalityTag, togglePetPersonalityTag,
    setMemories, setLateMode, setFormat, setTone, setFormality, setExtras,
    setGeneratedContent, setSavedMessageId,
    setFontStyle, setFontSize, setIsItalic,
    generationError, generatedContent, reset, bumpSessionKey,
  } = useCreateStore();

  const { contactId: contactIdParam, prefillMessage, occasion: occasionParam, fromGuide, vocal, startMode, childName: childNameParam, childAge: childAgeParam, childFromName: childFromNameParam, childFromAge: childFromAgeParam, childToOther: childToOtherParam, toTemplates, childMode, petMode, childParentName: childParentNameParam, childGender: childGenderParam } = useLocalSearchParams<{ contactId?: string; prefillMessage?: string; occasion?: string; fromGuide?: string; vocal?: string; startMode?: string; childName?: string; childAge?: string; childFromName?: string; childFromAge?: string; childToOther?: string; toTemplates?: string; childMode?: string; petMode?: string; childParentName?: string; childGender?: string }>();

  const effectiveContactId = contactId ?? contactIdParam ?? null;
  const contactPets = useMemo(() => {
    if (!effectiveContactId) return [];
    const owner = contacts.find((c) => c.id === effectiveContactId);
    return contacts.filter((c) =>
      c.relation === 'pet' && (
        (c as any).pet_owner_contact_id === effectiveContactId ||
        (owner != null && (c as any).pet_owner_name === owner.name)
      )
    );
  }, [contacts, effectiveContactId]);
  const contactChildren = useMemo(() => {
    if (!effectiveContactId) return [];
    // seuls les enfants liés à mon profil (« C'est mon enfant ») peuvent écrire
    return contacts.filter((c) => c.relation === 'child_of' && (c as any).child_is_mine && childCanWrite(c.birthday) && (c as any).child_parent_contact_id === effectiveContactId);
  }, [contacts, effectiveContactId]);
  // Parents (contacts) qui ont au moins un enfant enregistré — écran de départ de « Ton enfant écrit »
  const childParents = useMemo(() => {
    const byParent = new Map<string, typeof contacts>();
    contacts.forEach((c) => {
      const pid = c.relation === 'child_of' && (c as any).child_is_mine && childCanWrite(c.birthday) ? ((c as any).child_parent_contact_id as string | null) : null;
      if (!pid) return;
      byParent.set(pid, [...(byParent.get(pid) ?? []), c]);
    });
    return Array.from(byParent.entries())
      .map(([pid, kids]) => ({ parent: contacts.find((c) => c.id === pid), kids }))
      .filter((x): x is { parent: typeof contacts[number]; kids: typeof contacts } => !!x.parent);
  }, [contacts]);
  const childToOther  = childToOtherParam === '1';
  const goChildMessage = async (mode: 'to_parent' | 'to_other', ch: typeof contactChildren[number]) => {
    if (!(await confirmIsParent(ch as any, (id) => updateContact.mutateAsync({ id, updates: { child_is_mine: true } as any })))) return;
    const b = ch.birthday && !ch.birthday.startsWith('0000-') ? new Date(ch.birthday) : null;
    let age: number | null = null;
    if (b) {
      const now = new Date();
      age = now.getFullYear() - b.getFullYear();
      if (now < new Date(now.getFullYear(), b.getMonth(), b.getDate())) age--;
      if (age < 0) age = null;
    }
    const name = extractFirstName(ch.name);
    if (mode === 'to_parent') {
      router.push({ pathname: '/(app)/create', params: { contactId: effectiveContactId ?? '', childFromName: name, ...(age !== null ? { childFromAge: String(age) } : {}) } } as never);
    } else {
      setChildOtherSearch('');
      const parentContact = contacts.find((c) => c.id === effectiveContactId);
      setChildOtherSender({ name, age, parentName: parentContact?.name ?? contactName ?? '', gender: (ch as any).child_gender ?? '' });
    }
  };
  // Tous mes enfants (liés à mon profil), quel que soit le contact dont on ouvre la page d'écriture
  const myChildren = useMemo(
    () => contacts.filter((c) => c.relation === 'child_of' && (c as any).child_is_mine && childCanWrite(c.birthday)),
    [contacts],
  );
  // L'enfant choisi écrit au contact de cette page : à son parent (Maman/Papa) si c'est lui, sinon à une tierce personne
  // Enfants proposés pour écrire à ce contact : pas ses propres enfants (ceux-là s'ouvrent depuis sa fiche)
  const hereChildren = myChildren.filter((c) => !((c as any).child_parent_contact_id && (c as any).child_parent_contact_id === effectiveContactId));
  const goChildToHere = async (ch: typeof myChildren[number]) => {
    if ((ch as any).child_parent_contact_id && (ch as any).child_parent_contact_id === effectiveContactId) {
      return goChildMessage('to_parent', ch);
    }
    const b = ch.birthday && !ch.birthday.startsWith('0000-') ? new Date(ch.birthday) : null;
    let age: number | null = null;
    if (b) {
      const now = new Date();
      age = now.getFullYear() - b.getFullYear();
      if (now < new Date(now.getFullYear(), b.getMonth(), b.getDate())) age--;
      if (age < 0) age = null;
    }
    const parentContact = contacts.find((c) => c.id === (ch as any).child_parent_contact_id);
    router.push({
      pathname: '/(app)/create',
      params: {
        contactId: effectiveContactId ?? '',
        childFromName: extractFirstName(ch.name),
        childToOther: '1',
        childParentName: parentContact?.name ?? (ch as any).child_parent_name ?? '',
        childGender: (ch as any).child_gender ?? '',
        ...(age !== null ? { childFromAge: String(age) } : {}),
      },
    } as never);
  };
  const startChildToHere = () => {
    if (hereChildren.length === 1) goChildToHere(hereChildren[0]);
    else setChildPickerMode('to_here');
  };
  const childName     = childNameParam ?? null;
  const childAge      = childAgeParam ? parseInt(childAgeParam) : null;
  const childFromName = childFromNameParam ?? null;
  const childFromAge  = childFromAgeParam ? parseInt(childFromAgeParam) : null;

  // Récupère le contact depuis le cache React Query (déjà chargé depuis la fiche contact)
  const { data: contactFromParam } = useContact(contactIdParam ?? '');

  const [firstNameInput, setFirstNameInput] = useState('');
  const [lastNameInput, setLastNameInput] = useState('');
  const [manualCivilite, setManualCivilite] = useState<'M.' | 'Mme' | null>(null);
  const [ageInput, setAgeInput] = useState('');
  const [showContactPicker, setShowContactPicker] = useState(false);
  const [petPickerDirection, setPetPickerDirection] = useState<'to' | 'from' | 'from_to_third' | null>(null);
  const [petPickerFreeThird, setPetPickerFreeThird] = useState(false);
  const [childPickerMode, setChildPickerMode] = useState<'to_parent' | 'to_other' | 'to_here' | null>(null);
  const [childOtherSender, setChildOtherSender] = useState<{ name: string; age: number | null; parentName: string; gender: string } | null>(null);
  const [childOtherSearch, setChildOtherSearch] = useState('');
  const [ttsMode, setTtsMode] = useState(false);
  const ttsModeRef = useRef(false);
  // Mode choisi sur l'accueil (« Avec l'IA », « Avec un modèle »…) : appliqué une fois le contact choisi, pour ne pas le redemander
  const pendingStartMode = useRef<'ai' | 'template' | 'manual' | null>(null);
  const [childPicked, setChildPicked] = useState<any | null>(null);
  const [petPicked, setPetPicked] = useState<any | null>(null);
  ttsModeRef.current = ttsMode;
  // Si on arrive depuis une fiche contact, on va directement au formulaire
  const [step, setStep] = useState<'choose' | 'pick' | 'form' | 'ai-guide' | 'template-occasion' | 'template-birthday-category' | 'template-birthday-subgroup' | 'template-birthday-messages' | 'template-fete-subgroup' | 'template-fete-messages' | 'template-support-subtype' | 'template-list' | 'template-from-child' | 'child-start' | 'pet-start'>(
    () => toTemplates ? 'template-occasion' : contactIdParam ? 'form' : 'choose'
  );
  const [birthdayCategory, setBirthdayCategory] = useState<BirthdayCategory | null>(null);
  const [birthdaySubGroupId, setBirthdaySubGroupId] = useState<string | null>(null);
  const [feteSubGroupId, setFeteSubGroupId] = useState<string | null>(null);
  const [templateFeteLongueur, setTemplateFeteLongueur] = useState<'moyen' | 'long'>('moyen');
  const [templateBirthdayStyle, setTemplateBirthdayStyle] = useState<string>('chaleureux');
  const [writeMode, setWriteMode] = useState<'ai' | 'manual' | 'template' | null>(null);
  const [templateOccasion, setTemplateOccasion] = useState<Occasion>('birthday');
  const [templateTon, setTemplateTon] = useState<'tu' | 'vous'>('tu');
  const [templateLongueur, setTemplateLongueur] = useState<'court' | 'moyen' | 'long'>('court');
  const [templateSupportType, setTemplateSupportType] = useState<string | null>(null);
  const [hasPet, setHasPet] = useState(false);
  const [templates, setTemplates] = useState<{ id: string; title: string; content: string }[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [creatingTemplateContent, setCreatingTemplateContent] = useState<string | null>(null);
  const myAge = myProfile?.birthday ? getAge(myProfile.birthday, false) : null;
  const iAmAdo = myAge !== null && myAge >= 13 && myAge <= 25;
  const [templatePreview, setTemplatePreview] = useState<{ display: string; raw: string } | null>(null);

  // Réinitialiser store ET états locaux à chaque fois que l'écran est affiché
  useFocusEffect(useCallback(() => {
    // Retour depuis preview avec demande d'accès bibliothèque complète
    const { jumpToTemplates, setJumpToTemplates } = useCreateStore.getState();
    if (jumpToTemplates) {
      setJumpToTemplates(false);
      setBirthdayCategory(null);
      setBirthdaySubGroupId(null);
      setStep('template-occasion');
      return;
    }
    // Retour depuis l'aperçu avec « ‹ Retour » : on garde l'étape et le contact choisis
    if (useCreateStore.getState().keepFlow) {
      useCreateStore.getState().setKeepFlow(false);
      return;
    }
    // Toujours remettre les styles à zéro (fontStyle, fontSize, isItalic)
    setFontStyle('standard');
    setFontSize('md');
    setIsItalic(false);
    // Bouton « Message vocal » de l'accueil : mode vocal actif dès l'arrivée
    setTtsMode(vocal === '1');
    // Arrivée depuis une fiche contact : laisser useEffect gérer l'initialisation
    if (contactIdParam) return;
    reset();
    setMessageLanguage(i18n.language as import('../../../src/types/models').AppLanguage ?? 'fr');
    setFirstNameInput('');
    setLastNameInput('');
    setAgeInput('');
    setShowContactPicker(false);
    setWriteMode(null);
    setHasPet(false);
    setTemplates([]);
    setTemplateSupportType(null);
    setStep(childMode === '1' ? 'child-start' : petMode === '1' ? 'pet-start' : 'choose');
  }, [reset, setFontStyle, setFontSize, setIsItalic, contactIdParam, vocal, childMode, petMode]));

  // Pré-remplir le formulaire dès que le contact est disponible (cache ou réseau)
  useEffect(() => {
    if (!contactIdParam || !contactFromParam) return;
    const contact = contactFromParam;
    // Animal → rediriger vers la fiche contact
    if (contact.relation === 'pet') {
      router.replace({ pathname: '/(app)/contact/[id]', params: { id: contact.id } } as never);
      return;
    }
    const parts = contact.name.trim().split(/\s+/);
    const firstParts = parts.filter((w) => !(w === w.toUpperCase() && /[A-Z]/.test(w)));
    const lastParts  = parts.filter((w) =>   w === w.toUpperCase() && /[A-Z]/.test(w));
    const first = firstParts.join(' ') || parts[parts.length - 1] || '';
    const last  = lastParts.join(' ') || '';
    setFirstNameInput(first);
    setLastNameInput(last);
    setContact(contact.id, contact.name, contact.relation, contact.phone ?? null, contact.email ?? null, contact.civilite ?? null);
    if (contact.preferred_language) setMessageLanguage(contact.preferred_language);
    if (contact.relation === 'family' && contact.notes) {
      const linkMatch = contact.notes.match(/^Lien\s*:\s*(.+?)(\n|$)/);
      if (linkMatch) setFamilySubRelation(linkMatch[1].trim());
    }
    if (contact.birthday) {
      const computed = getAge(contact.birthday, false);
      if (computed !== null && computed >= 0) { setAgeInput(String(computed)); setAge(computed); }
    }
    if (contact.personality_tags?.length) {
      const { personalityTags: current } = useCreateStore.getState();
      contact.personality_tags.forEach((tag) => {
        if (!current.includes(tag as PersonalityTag)) togglePersonalityTag(tag as PersonalityTag);
      });
    }
    setFavouriteColor(contact.favourite_color ?? null);

    if (prefillMessage) {
      setOccasion('birthday');
      setGeneratedContent(prefillMessage);
      bumpSessionKey();
      router.replace('/(app)/create/preview' as never);
      return;
    }

    if (occasionParam) setOccasion(occasionParam as Occasion);

    if (childNameParam) {
      setExtras({ childName: childNameParam, childAge: childAgeParam ? parseInt(childAgeParam) : undefined });
    }
    // Toujours réécrit (undefined si on n'est pas dans le mode « enfant ») : évite qu'un ancien enfant reste dans la signature
    setExtras({
      childFromName: childFromNameParam || undefined,
      childFromAge: childFromNameParam && childFromAgeParam ? parseInt(childFromAgeParam) : undefined,
      childParentName: childFromNameParam && childParentNameParam ? childParentNameParam : undefined,
      childGender: childFromNameParam && childGenderParam ? childGenderParam : undefined,
    });

    setStep(toTemplates ? 'template-occasion' : 'form');
  }, [contactIdParam, contactFromParam, prefillMessage, occasionParam, childNameParam, childAgeParam, childFromNameParam, childFromAgeParam, childParentNameParam, childGenderParam, toTemplates]);

  // Charger les modèles filtrés par occasion + ton + longueur (+ style pour anniversaire)
  useEffect(() => {
    if (step !== 'template-list') return;
    // Pour "soutien", attendre que le sous-type soit sélectionné
    if (templateOccasion === 'support' && !templateSupportType) {
      setTemplates([]);
      return;
    }
    setTemplatesLoading(true);
    let query = supabase
      .from('message_templates')
      .select('id, title, content')
      .eq('occasion', templateOccasion)
      .eq('ton', templateTon)
      .eq('longueur', templateLongueur)
      .eq('is_system', true)
      .eq('is_manual_only', false);
    if (templateOccasion === 'support' && templateSupportType) {
      query = query.eq('support_type', templateSupportType);
    }
    if (templateOccasion === 'birthday') {
      query = query.eq('style', templateBirthdayStyle);
    }
    let cancelled = false;
    query
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (cancelled) return;
        setTemplates((data as { id: string; title: string; content: string }[]) ?? []);
        setTemplatesLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setTemplates([]);
        setTemplatesLoading(false);
      });
    return () => { cancelled = true; };
  }, [step, templateOccasion, templateTon, templateLongueur, templateSupportType, templateBirthdayStyle]);

  const handleTemplateSelect = async (content: string) => {
    if (!user) return;
    if (!contactId) {
      Alert.alert(t('create.alertContactRequired'), t('create.alertSelectContact'));
      return;
    }
    const firstName = firstNameInput.trim() || 'toi';
    const currentYear = new Date().getFullYear().toString();
    const filled = content
      .replace(/\{prenom\}/gi, firstName)
      .replace(/\{annee\}/gi, currentYear)
      .replace(/\r\n/g, '\n')
      .replace(/\n+/g, '\n\n')
      .replace(/([.!?…])[^\S\n]+([A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜÇ\p{Emoji_Presentation}])/gu, '$1\n\n$2')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    try {
      setCreatingTemplateContent(content);
      setOccasion(templateOccasion);
      const saved = await saveMessage(user.id, {
        contact_id: contactId,
        contact_name: combinedName(firstNameInput, lastNameInput),
        format: 'message',
        tone: 'playful',
        content: filled,
        relation,
      });
      setGeneratedContent(filled);
      setSavedMessageId(saved.id);
      bumpSessionKey();
      router.push({ pathname: '/(app)/create/preview', params: { fromTemplate: '1' } } as never);
    } catch (err) {
      Alert.alert(t('common.error'), err instanceof Error ? err.message : t('create.alertTemplateError'));
    } finally {
      setCreatingTemplateContent(null);
    }
  };

  const selectedOccasion = OCCASIONS.find((o) => o.value === occasion)!;

  const firstNamePlaceholder: Record<Occasion, string> = {
    birthday: 'Ex: Marie', nameday: 'Ex: Jean', wedding: 'Ex: Sophie',
    engagement: 'Ex: Léa', birth: 'Ex: Sophie', baptism: 'Ex: Sophie',
    communion: 'Ex: Emma', graduation: 'Ex: Lucas', promotion: 'Ex: Camille',
    thanks: 'Ex: Marc', newyear: 'Ex: Famille', christmas: 'Ex: Famille',
    easter: 'Ex: Famille', valentines: 'Ex: Chéri(e)', mothersday: 'Ex: Maman',
    fathersday: 'Ex: Papa', halloween: 'Ex: Les enfants', retirement: 'Ex: Michel',
    support: 'Ex: Paul', greetings: 'Ex: Lucie', custom: 'Ex: Lucie',
  };

  // Formats et tonalités disponibles selon l'occasion
  const availableFormats = isSupportOccasion(occasion) || isSolemnOccasion(occasion)
    ? FORMATS.filter((f) => f.value === 'message' || f.value === 'poem')
    : FORMATS;

  const availableTones = isSupportOccasion(occasion) || isSolemnOccasion(occasion)
    ? TONES.filter((t) => t.value === 'touching' || t.value === 'poetic' || t.value === 'professional')
    : TONES;

  // Recaler format/tone si invalide pour l'occasion en cours
  useEffect(() => {
    if (isSupportOccasion(occasion) || isSolemnOccasion(occasion)) {
      if (format === 'song' || format === 'joke') setFormat('message');
      if (tone === 'humorous' || tone === 'playful') setTone('touching');
    }
  }, [occasion]);

  const combinedName = (fn: string, ln: string) =>
    [fn.trim(), ln.trim()].filter(Boolean).join(' ');

  const handleFirstNameChange = (text: string) => {
    setFirstNameInput(text);
    setContact(null, combinedName(text, lastNameInput), relation, null, null, manualCivilite);
  };

  const handleLastNameChange = (text: string) => {
    const upper = text.toUpperCase();
    setLastNameInput(upper);
    setContact(null, combinedName(firstNameInput, upper), relation, null, null, manualCivilite);
  };

  const handleAgeChange = (text: string) => {
    setAgeInput(text);
    const parsed = parseInt(text, 10);
    setAge(isNaN(parsed) ? null : parsed);
  };

  const handleContactSelect = (id: string, name: string, rel: Relation) => {
    // Mode jeune : on part directement vers les catégories de messages avec ce contact
    if (startMode === 'youth') {
      setShowContactPicker(false);
      router.replace({ pathname: '/(app)/mode-jeune', params: { preselectedContactId: id } } as never);
      return;
    }
    // Animal → renvoyer vers la fiche contact qui affiche les 3 options animal
    if (rel === 'pet') {
      setShowContactPicker(false);
      router.push({ pathname: '/(app)/contact/[id]', params: { id } } as never);
      return;
    }
    const contact = contacts.find((c) => c.id === id);
    // Split name into first / last — gère les noms composés type "DESCOURVIERES FONTAINE Carine"
    const parts = name.trim().split(/\s+/);
    const firstParts = parts.filter((w) => !(w === w.toUpperCase() && /[A-Z]/.test(w)));
    const lastParts  = parts.filter((w) =>   w === w.toUpperCase() && /[A-Z]/.test(w));
    const first = firstParts.join(' ') || parts[parts.length - 1] || '';
    const last  = lastParts.join(' ') || '';
    setFirstNameInput(first);
    setLastNameInput(last);
    setContact(id, name, rel, contact?.phone ?? null, contact?.email ?? null, contact?.civilite ?? null);
    // Auto-fill langue du message depuis la fiche contact
    if (contact?.preferred_language) {
      setMessageLanguage(contact.preferred_language);
    }
    // Auto-fill age from birthday
    if (contact?.birthday) {
      const computed = getAge(contact.birthday, false);
      if (computed !== null && computed >= 0) {
        setAgeInput(String(computed));
        setAge(computed);
      }
    }
    // Auto-fill personality tags from contact profile
    if (contact?.personality_tags?.length) {
      const { personalityTags: current } = useCreateStore.getState();
      contact.personality_tags.forEach((tag) => {
        if (!current.includes(tag as PersonalityTag)) togglePersonalityTag(tag as PersonalityTag);
      });
    }
    // Pré-remplir le lien de parenté famille depuis les notes
    if (contact?.relation === 'family' && contact.notes) {
      const linkMatch = contact.notes.match(/^Lien\s*:\s*(.+?)(\n|$)/);
      if (linkMatch) setFamilySubRelation(linkMatch[1].trim());
    }
    // Couleur préférée
    setFavouriteColor(contact?.favourite_color ?? null);
    setShowContactPicker(false);
    if (vocal === '1') {
      // Parcours « Message vocal » : on va directement à la rédaction par l'IA
      setTtsMode(true);
      setWriteMode('ai');
      setStep('ai-guide');
    } else {
      if (startMode === 'ai' || startMode === 'template' || startMode === 'manual') pendingStartMode.current = startMode;
      setStep('form');
    }
  };

  const handleGenerate = () => {
    if (alertMissing(firstNameInput.trim() ? [] : [t('validation.recipientName')])) return;
    // Mariage / fiançailles : le prénom de l'autre personne du couple est obligatoire (sauf si le contact est le/la partenaire de l'utilisateur)
    const needsSpouse = (occasion === 'wedding' || occasion === 'engagement') && relation !== 'partner';
    const spouse = extras.partner2Name?.trim() ?? '';
    if (needsSpouse) {
      if (!spouse) {
        Alert.alert(
          t('create.spouseRequiredTitle'),
          t(occasion === 'wedding' ? 'create.spouseRequiredWedding' : 'create.spouseRequiredEngagement'),
        );
        return;
      }
      // On l'enregistre sur la fiche du contact pour ne pas avoir à le ressaisir
      if (contactId && contacts.find((c) => c.id === contactId)?.spouse_name !== spouse) {
        updateContact.mutate({ id: contactId, updates: { spouse_name: spouse } });
      }
    }
    // Naissance / baptême : le prénom de l'enfant est obligatoire (le message le cite)
    if ((occasion === 'birth' || occasion === 'baptism') && !extras.babyName?.trim()) {
      Alert.alert(
        t('create.spouseRequiredTitle'),
        t(occasion === 'birth' ? 'create.childRequiredBirth' : 'create.childRequiredBaptism'),
      );
      return;
    }
    generate();
  };

  const [isCreatingManual, setIsCreatingManual] = useState(false);

  const styles = useMemo(() => makeStyles(C), [C]);

  const handleWriteManually = async () => {
    if (alertMissing(firstNameInput.trim() ? [] : [t('validation.recipientName')])) return;
    if (!user) return;
    if (!contactId) {
      Alert.alert(
        t('create.alertContactRequired'),
        t('create.alertSelectContactWrite'),
      );
      return;
    }
    try {
      setIsCreatingManual(true);
      const manualFormat = format === 'song' ? 'message' : format;
      const saved = await saveMessage(user.id, {
        contact_id: contactId,
        contact_name: combinedName(firstNameInput, lastNameInput),
        format: manualFormat,
        tone,
        content: ' ',
        relation,
        memories: memories || null,
      });
      setGeneratedContent(' ');
      setSavedMessageId(saved.id);
      bumpSessionKey();
      router.push({ pathname: '/(app)/create/preview', params: { manualMode: '1' } } as never);
    } catch (err) {
      Alert.alert(t('common.error'), err instanceof Error ? err.message : t('create.alertCreateError'));
    } finally {
      setIsCreatingManual(false);
    }
  };

  // Applique le mode choisi sur l'accueil dès que le formulaire du contact est prêt (une seule fois)
  useEffect(() => {
    const mode = pendingStartMode.current;
    if (!mode || step !== 'form' || !contactId) return;
    pendingStartMode.current = null;
    if (mode === 'ai') {
      setTtsMode(false);
      setWriteMode('ai');
      setStep('ai-guide');
    } else if (mode === 'template') {
      setBirthdayCategory(null);
      setBirthdaySubGroupId(null);
      setStep(childFromName ? 'template-from-child' : 'template-occasion');
    } else if (mode === 'manual') {
      handleWriteManually();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, contactId, firstNameInput]);

  if (step === 'child-start') {
    // Mes enfants liés au profil : un seul → on passe directement au choix du destinataire
    const activeChild: any = myChildren.length === 1 ? myChildren[0] : childPicked;
    if (activeChild) {
      const kidName = extractFirstName(activeChild.name);
      return (
        <ContactListPicker
          heading={t('create.childStartToWho', { name: kidName })}
          onBack={() => (myChildren.length === 1 ? router.back() : setChildPicked(null))}
          onSelect={(targetId) => {
            const b = activeChild.birthday && !activeChild.birthday.startsWith('0000-') ? new Date(activeChild.birthday) : null;
            let age: number | null = null;
            if (b) { const now = new Date(); age = now.getFullYear() - b.getFullYear(); if (now < new Date(now.getFullYear(), b.getMonth(), b.getDate())) age--; if (age < 0) age = null; }
            const parentId = activeChild.child_parent_contact_id as string | null;
            if (parentId && targetId === parentId) {
              router.push({ pathname: '/(app)/create', params: { contactId: targetId, childFromName: kidName, ...(age !== null ? { childFromAge: String(age) } : {}) } } as never);
            } else {
              const parentContact = contacts.find((x) => x.id === parentId);
              router.push({ pathname: '/(app)/create', params: { contactId: targetId, childFromName: kidName, childToOther: '1', childParentName: parentContact?.name ?? activeChild.child_parent_name ?? '', childGender: activeChild.child_gender ?? '', ...(age !== null ? { childFromAge: String(age) } : {}) } } as never);
            }
          }}
        />
      );
    }
    return (
      <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1}>{t('home.tileChild')}</Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 120, gap: 16 }}>
          <FullImage source={MODE_IMAGES.tileChild} />
          <View style={{ backgroundColor: '#BE185D', borderRadius: 18, borderWidth: 3, borderColor: '#F9A8D4', paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 34 }}>🧒</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#FFFFFF' }}>{i18n.exists('create.childStartHeroTitle') ? t('create.childStartHeroTitle') : t('home.tileChild')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.base, color: '#FFFFFF', lineHeight: 22, marginTop: 4 }}>{t('create.childStartIntro')}</Text>
            </View>
          </View>
          {myChildren.length > 1 ? (
            <>
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.md, color: Colors.onSurface }}>{t('create.childStartWhich')}</Text>
              {myChildren.map((ch: any) => (
                <TouchableOpacity
                  key={ch.id}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: Radii.lg, borderWidth: 2, borderColor: '#BE185D', padding: 14 }}
                  activeOpacity={0.85}
                  onPress={() => setChildPicked(ch)}
                >
                  <Text style={{ fontSize: 28 }}>{ch.child_gender === 'female' ? '👧' : ch.child_gender === 'male' ? '👦' : '🧒'}</Text>
                  <Text style={{ flex: 1, fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: Colors.onSurface }}>{extractFirstName(ch.name)}</Text>
                  <Text style={{ fontSize: 20, color: '#BE185D' }}>›</Text>
                </TouchableOpacity>
              ))}
            </>
          ) : (
            <View style={{ backgroundColor: '#FFFFFF', borderRadius: Radii.xl, borderWidth: 3, borderColor: '#BE185D', padding: Spacing[4], gap: 10 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#BE185D' }}>{t('create.childStartEmptyTitle')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 21 }}>{t('create.childStartEmptyBody')}</Text>
              <TouchableOpacity
                style={{ alignSelf: 'flex-start', backgroundColor: '#BE185D', borderRadius: Radii.full, paddingVertical: 10, paddingHorizontal: 18 }}
                activeOpacity={0.85}
                onPress={() => router.push('/(app)/contacts' as never)}
              >
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#FFFFFF' }}>{t('create.childStartEmptyBtn')}</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (step === 'pet-start') {
    // Mes animaux : un seul → on passe directement au choix du destinataire (même parcours que « Ton enfant écrit »)
    const activePet: any = myPets.length === 1 ? myPets[0] : petPicked;
    if (activePet) {
      return (
        <ContactListPicker
          heading={t('create.petStartToWho', { name: activePet.name })}
          onBack={() => (myPets.length === 1 ? router.back() : setPetPicked(null))}
          onSelect={(targetId) => {
            const target = contacts.find((x) => x.id === targetId);
            router.push({ pathname: '/(app)/animal-message', params: { petId: activePet.id, petName: activePet.name, petType: activePet.pet_type ?? 'autre', breed: activePet.breed ?? '', petGender: activePet.pet_gender ?? '', direction: 'from_to_third', ownerName: useAuthStore.getState().profile?.full_name ?? '', ownerId: '', thirdName: target?.name ?? '', thirdId: targetId, personalityTags: JSON.stringify(activePet.personality_tags ?? []) } } as never);
          }}
        />
      );
    }
    const PET_START_EMOJIS: Record<string, string> = { chien: '🐶', chat: '🐱', lapin: '🐰', oiseau: '🐦', cheval: '🐴', hamster: '🐹', perroquet: '🦜', souris: '🐭', poisson: '🐠', tortue: '🐢' };
    return (
      <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1}>{t('home.tileAnimal')}</Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 120, gap: 16 }}>
          <FullImage source={MODE_IMAGES.tileAnimal} />
          <View style={{ backgroundColor: '#064E3B', borderRadius: 18, borderWidth: 3, borderColor: '#FDE047', paddingVertical: 18, paddingHorizontal: 16, gap: 6 }}>
            <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.base, color: '#FFFFFF', lineHeight: 22 }}>{t('home.animalCardIntro')}</Text>
          </View>
          {myPets.length > 1 ? (
            <>
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.md, color: Colors.onSurface }}>{t('create.petStartWhich')}</Text>
              {myPets.map((p: any) => (
                <TouchableOpacity
                  key={p.id}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: Radii.lg, borderWidth: 2, borderColor: '#059669', padding: 14 }}
                  activeOpacity={0.85}
                  onPress={() => setPetPicked(p)}
                >
                  {p.avatar_url
                    ? <Image source={{ uri: p.avatar_url }} style={{ width: 36, height: 36, borderRadius: 18 }} />
                    : <Text style={{ fontSize: 28 }}>{PET_START_EMOJIS[p.pet_type ?? ''] ?? '🐾'}</Text>}
                  <Text style={{ flex: 1, fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: Colors.onSurface }}>{p.name}</Text>
                  <Text style={{ fontSize: 20, color: '#059669' }}>›</Text>
                </TouchableOpacity>
              ))}
            </>
          ) : (
            <View style={{ backgroundColor: '#FFFFFF', borderRadius: Radii.xl, borderWidth: 3, borderColor: '#059669', padding: Spacing[4], gap: 10 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#059669' }}>{t('create.petStartEmptyTitle')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 21 }}>{t('create.petStartEmptyBody')}</Text>
              <TouchableOpacity
                style={{ alignSelf: 'flex-start', backgroundColor: '#059669', borderRadius: Radii.full, paddingVertical: 10, paddingHorizontal: 18 }}
                activeOpacity={0.85}
                onPress={() => router.push('/(app)/animaux/new' as never)}
              >
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#FFFFFF' }}>{t('create.petStartEmptyBtn')}</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Quand on arrive depuis un mode d'envoi de l'accueil : la photo et le pavé du mode en haut de la page « Pour qui ? »
  const modeHero: ModeHero | null = vocal === '1'
    ? { image: MODE_IMAGES.tileVoice, emoji: '🎙️', topTitle: t('home.tileVoice'), title: t('create.vocalModeActive'), body: t('create.vocalModeDesc') }
    : startMode === 'manual'
    ? { image: MODE_IMAGES.tileManual, emoji: '✏️', topTitle: t('home.tileManual'), title: t('create.manualHeroTitle'), sub: t('create.manualHeroSub'), intro: t('create.manualIntro') }
    : startMode === 'template'
    ? { image: MODE_IMAGES.tileTemplate, emoji: '📋', topTitle: t('home.tileTemplate'), title: t('create.thousandsOfTemplates'), boldSub: t('create.writtenWithCare'), body: t('create.templateIntroBody') }
    : startMode === 'youth'
    ? { image: MODE_IMAGES.tileYouth, emoji: '😎', noIcon: true, topTitle: t('home.tileYouth'), title: t('modeJeune.title'), intro: t('modeJeune.presentation'), ...(i18n.exists('create.youthHeroSub') ? { sub: t('create.youthHeroSub') } : {}) }
    : startMode === 'ai'
    ? { image: MODE_IMAGES.tileAi, emoji: '✨', topTitle: t('home.tileAi'), title: t('create.aiIntroTitle'), sub: t('create.aiIntroSub'), body: t('create.aiIntroText') }
    : null;

  // Évite d'afficher une seconde le formulaire « Générateur magique » quand un mode de départ est déjà choisi : il bascule tout seul
  if (step === 'form' && (pendingStartMode.current || (startMode === 'manual' && isCreatingManual))) {
    return (<SafeAreaView style={styles.container} edges={['top']}><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color={Colors.primary} /></View></SafeAreaView>);
  }

  if (step === 'choose') {
    return (
      <ContactChooser
        hero={modeHero}
        onExisting={() => setStep('pick')}
        onNew={() => router.push({ pathname: '/(app)/contacts/new', params: { resetKey: Date.now().toString() } } as never)}
      />
    );
  }

  if (step === 'pick') {
    return (
      <ContactListPicker
        onSelect={handleContactSelect}
        onBack={() => setStep('choose')}
        youth={startMode === 'youth'}
      />
    );
  }

  // ── Page dédiée IA (mode apprentissage) ─────────────────────────────────────
  if (step === 'ai-guide') {
    return (
      <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => setStep('form')} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{ttsMode ? t('create.vocalModeTitle') : t('create.aiGuideTitle')}</Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 120, gap: 16 }} keyboardShouldPersistTaps="handled">

          {ttsMode && (
            <FullImage source={MODE_IMAGES.tileVoice} />
          )}

          {/* ── Bandeau mode vocal ── */}
          {ttsMode && (
            <View style={{ backgroundColor: '#BE185D', borderRadius: 18, borderWidth: 3, borderColor: '#F9A8D4', paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14, shadowColor: '#BE185D', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}>
              <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 34 }}>🎙️</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#FFFFFF' }}>{t('create.vocalModeActive')}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.base, color: '#FFFFFF', lineHeight: 22, marginTop: 4 }}>
                  {t('create.vocalModeDesc')}
                </Text>
              </View>
            </View>
          )}

          {!ttsMode && (
            <FullImage source={MODE_IMAGES.tileAi} />
          )}

          {/* ── Pavé titre (écriture avec l'IA) ── */}
          {!ttsMode && (
            <View style={{ backgroundColor: '#BE185D', borderRadius: 18, borderWidth: 3, borderColor: '#F9A8D4', paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14, shadowColor: '#BE185D', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}>
              <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 34 }}>✨</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: '#FFFFFF', lineHeight: 26 }}>
                  {t('create.aiIntroTitle')}
                </Text>
                <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.base, color: '#FFFFFF', lineHeight: 22, marginTop: 4 }}>
                  {t('create.aiIntroSub')}
                </Text>
              </View>
            </View>
          )}

          {/* ── Intro IA mise en valeur ── */}
          <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
              {t('create.aiIntroText')}
            </Text>
          </View>

          {/* ── Intro IA ── */}
          <View style={{ backgroundColor: Colors.white, borderRadius: 16, padding: 18, gap: 12, borderWidth: 1, borderColor: Colors.outlineVariant }}>
            {/* En-tête : en mode vocal seulement (sinon il est remonté dans le pavé rose) */}
            {ttsMode && (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#F3EFFF', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 24 }}>✨</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: Colors.onSurface, lineHeight: 24 }}>
                      {t('create.aiIntroTitle')}
                    </Text>
                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, marginTop: 2 }}>
                      {t('create.aiIntroSub')}
                    </Text>
                  </View>
                </View>

                <View style={{ height: 1, backgroundColor: Colors.outlineVariant + '60' }} />
              </>
            )}


            <View style={{ gap: 8 }}>
              {[
                { emoji: '🎯', tKey: 'create.aiStep1' },
                { emoji: '💭', tKey: 'create.aiStep2' },
                { emoji: '↺',  tKey: 'create.aiStep3' },
              ].map((item) => (
                <View key={item.emoji} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                  <Text style={{ fontSize: 16, marginTop: 1 }}>{item.emoji}</Text>
                  <Text style={{ flex: 1, fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 20 }}>
                    {t(item.tKey)}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Destinataire */}
          {firstNameInput ? (
            <View style={{ backgroundColor: '#F3EFFF', borderRadius: Radii.xl, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={{ fontSize: 24 }}>🎯</Text>
              <View>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant }}>{t('create.messageFor')}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.lg, color: '#7C3AED' }}>{firstNameInput}</Text>
              </View>
            </View>
          ) : null}

          {/* Occasion */}
          <View>
            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: Colors.onSurface, marginBottom: 10 }}>{firstNameInput ? t('create.forWhatOccasionNamed', { name: firstNameInput }) : t('create.forWhatOccasion')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {OCCASIONS.map((o) => (
                <TouchableOpacity
                  key={o.value}
                  style={[styles.occasionBtn, occasion === o.value && { backgroundColor: o.color + '20', borderColor: o.color }]}
                  onPress={() => setOccasion(o.value)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.occasionEmoji}>{o.emoji}</Text>
                  <Text style={[styles.occasionLabel, occasion === o.value && { color: o.color, fontFamily: 'BeVietnamPro_700Bold' }]} numberOfLines={1}>
                    {t(`create.occasions.${o.value}`, o.label)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {OCCASIONS_WITH_EXTRAS.has(occasion) && (
              <ExtraFields color={selectedOccasion?.color ?? '#607D8B'} />
            )}
          </View>

          {/* Ton */}
          <View>
            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: Colors.onSurface, marginBottom: 10 }}>{t('create.whatTone')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {TONES.map((ton) => (
                <TouchableOpacity
                  key={ton.value}
                  style={[styles.toneBtn, tone === ton.value && styles.toneBtnActive]}
                  onPress={() => setTone(ton.value)}
                  activeOpacity={0.7}
                >
                  <Text style={{ fontFamily: tone === ton.value ? 'BeVietnamPro_700Bold' : 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: tone === ton.value ? C.primary : Colors.onSurface }}>{t(`create.tones.${ton.value}`, ton.label)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Tutoiement / vouvoiement */}
          {relation !== 'pet' && (
            <View>
              <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: Colors.onSurface, marginBottom: 10 }}>{t('create.sectionFormality')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {([
                  { value: 'tu' as const, emoji: '🤝', tKey: 'create.formalityTu' },
                  { value: 'vous' as const, emoji: '🎩', tKey: 'create.formalityVous' },
                ]).map((f) => (
                  <TouchableOpacity
                    key={f.value}
                    style={[styles.toneBtn, formality === f.value && styles.toneBtnActive]}
                    onPress={() => setFormality(f.value)}
                    activeOpacity={0.7}
                  >
                    <Text style={{ fontFamily: formality === f.value ? 'BeVietnamPro_700Bold' : 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: formality === f.value ? C.primary : Colors.onSurface }}>{f.emoji} {t(f.tKey)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Souvenirs / contexte */}
          <View>
            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: Colors.onSurface, marginBottom: 6 }}>
              {t('create.memoriesQuestion')} <Text style={{ fontFamily: 'BeVietnamPro_400Regular', color: Colors.onSurfaceVariant }}>{t('create.optionalLabel')}</Text>
            </Text>
            <TextInput
              style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
              value={memories}
              onChangeText={setMemories}
              placeholder={t('create.memoriesAiPlaceholder')}
              placeholderTextColor={Colors.outlineVariant}
              multiline
            />
          </View>

          {/* Mode "J'ai oublié" */}
          {hasLateMode(occasion) && (
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFF7ED', borderRadius: Radii.xl, padding: 14, borderWidth: 1, borderColor: '#FED7AA', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#92400E' }}>{t('create.forgotTitle')}</Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: '#B45309', marginTop: 2 }}>{t('create.forgotActivate')}</Text>
                </View>
                <Switch
                  value={lateMode}
                  onValueChange={setLateMode}
                  trackColor={{ false: Colors.surfaceContainerHighest, true: '#D97706' }}
                  thumbColor={lateMode ? '#fff' : Colors.outlineVariant}
                />
              </View>
              {lateMode && (
                <View style={{ backgroundColor: '#FFFBEB', borderRadius: Radii.lg, padding: 14, borderWidth: 1, borderColor: '#FDE68A', gap: 6 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.xs, color: '#92400E' }}>
                    {t('create.forgotExampleLabel')}
                  </Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#78350F', lineHeight: 20, fontStyle: 'italic' }}>
                    {[
                      '"J\'attendais que tout le monde te le souhaite avant de faire une entrée remarquée."',
                      '"Je vis dans un fuseau horaire émotionnel différent."',
                      '"Mon calendrier fonctionne à l\'énergie solaire et il y avait des nuages."',
                      '"Je t\'écris depuis le futur où les anniversaires durent toute la semaine."',
                      '"J\'ai d\'abord voulu vérifier que tu méritais vraiment un message — tu l\'as prouvé."',
                    ][Math.floor(Date.now() / 86400000) % 5]}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Bouton générer */}
          <TouchableOpacity
            style={[{ borderRadius: Radii.full, paddingVertical: 14, alignItems: 'center' as const, backgroundColor: '#7C3AED' }, isPending && { opacity: 0.5 }]}
            onPress={handleGenerate}
            disabled={isPending}
            activeOpacity={0.85}
          >
            {isPending
              ? <ActivityIndicator color="#fff" />
              : <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: '#fff' }}>{t('create.generateMessage')}</Text>}
          </TouchableOpacity>

          {/* Résultat */}
          {generationError ? (
            <View style={{ backgroundColor: Colors.errorContainer, borderRadius: Radii.lg, padding: 12 }}>
              <Text style={{ color: Colors.error, fontFamily: 'BeVietnamPro_400Regular' }}>{generationError}</Text>
            </View>
          ) : null}
          {generatedContent ? (
            <View style={{ backgroundColor: Colors.surface, borderRadius: Radii.xl, padding: 16, gap: 12 }}>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md, color: Colors.onSurface, lineHeight: 24 }}>
                {generatedContent}
              </Text>
              <View style={{ backgroundColor: '#F5F3FF', borderRadius: Radii.lg, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontSize: 20 }}>🎙️</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.xs, color: '#7C3AED', flex: 1, lineHeight: 18 }}>
                  {t('create.voicePreviewHint')}
                </Text>
              </View>
              <TouchableOpacity
                style={{ borderRadius: Radii.full, paddingVertical: 13, alignItems: 'center' as const, backgroundColor: '#7C3AED' }}
                onPress={() => { vocalIntent.pending = ttsMode; bumpSessionKey(); router.push('/(app)/create/preview' as never); }}
                activeOpacity={0.85}
              >
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: '#fff' }}>{t('create.useThisMessage')}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleGenerate} activeOpacity={0.75} style={{ alignItems: 'center' }}>
                <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: '#7C3AED' }}>{t('create.regenerate')}</Text>
              </TouchableOpacity>
            </View>
          ) : null}

        </ScrollView>
      </SafeAreaView>
    );
  }

  if (step === 'template-from-child') {
    const isNameday = occasion === 'nameday';
    const isParentDay = !childToOther && (occasion === 'mothersday' || occasion === 'fathersday');
    const msgs = childToOther
      ? pickByAge(isNameday ? FROM_CHILD_OTHER_NAMEDAY_BY_AGE : FROM_CHILD_OTHER_BIRTHDAY_BY_AGE, isNameday ? FROM_CHILD_OTHER_NAMEDAY : FROM_CHILD_OTHER_BIRTHDAY, childFromAge)
      : isParentDay
      ? pickByAge(FROM_CHILD_PARENTDAY_BY_AGE, FROM_CHILD_PARENTDAY, childFromAge)
      : pickByAge(isNameday ? FROM_CHILD_NAMEDAY_BY_AGE : FROM_CHILD_BIRTHDAY_BY_AGE, isNameday ? FROM_CHILD_NAMEDAY : FROM_CHILD_BIRTHDAY, childFromAge);
    const parentFirstName = firstNameInput.trim() || 'ce parent';
    const cardOccasion = isParentDay ? occasion : occasion === 'nameday' ? 'nameday' : 'birthday';
    return (
      <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => setStep('form')} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1}>
            {t('create.fromChildTitle', { name: childFromName })}
          </Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 120, gap: 12 }}>
          <View style={{ backgroundColor: '#FDF4FF', borderRadius: 14, borderWidth: 1.5, borderColor: '#9333EA30', padding: 14, gap: 6, marginBottom: 4 }}>
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: '#7C3AED' }}>
              {t('create.childTakesThePen', { name: childFromName })}
            </Text>
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: '#6D28D9', lineHeight: 20 }}>
              {t('create.fromChildDesc', { name: childFromName })}
            </Text>
          </View>
          {msgs.map((msg) => {
            const contactCivilite = contacts.find((c) => c.id === contactId)?.civilite;
            const lang = (i18n.language || 'fr').slice(0, 2) as ParentDayLang | 'fr';
            // Messages fête des Mères/Pères : traduits hors français ; le rôle suit la fête quand la civilité est inconnue
            const localized = isParentDay && lang !== 'fr' ? PARENTDAY_I18N[lang]?.[msg.id] : undefined;
            const isMotherDay = occasion === 'mothersday';
            const isFemale2 = contactCivilite === 'Mme' || (isParentDay && contactCivilite !== 'M.' && isMotherDay);
            const isMale = contactCivilite === 'M.' || (isParentDay && contactCivilite !== 'Mme' && !isMotherDay);
            const frRole = isMale ? 'Papa' : isFemale2 ? 'Maman' : parentFirstName;
            const parentRole = localized && PARENTDAY_ROLE[lang as ParentDayLang]
              ? PARENTDAY_ROLE[lang as ParentDayLang][isMale ? 'father' : 'mother']
              : frRole;
            const fete = localized ? PARENTDAY_FETE[lang as ParentDayLang][isMotherDay ? 'mothersday' : 'fathersday'] : '';
            const rawText = localized ? localized[1] : msg.text;
            const label = localized ? localized[0] : msg.label;
            const filled = rawText
              .replace(/\{fete\}/gi, fete)
              .replace(/\{role\}/gi, parentRole)
              .replace(/\{le_la\}/gi, isFemale2 ? 'la' : 'le')
              .replace(/\{meilleur_e\}/gi, isFemale2 ? 'meilleure' : 'meilleur')
              .replace(/\{e_cuisin\}/gi, isFemale2 ? 'ère' : '')
              .replace(/\{prenom\}/gi, parentFirstName);
            return (
              <View key={msg.id} style={styles.templateCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <Text style={{ fontSize: 20 }}>{msg.emoji}</Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: Colors.onSurface }}>{label}</Text>
                </View>
                <Text style={styles.templateCardPreview} numberOfLines={6}>{filled}</Text>
                <View style={styles.templateCardFooter}>
                  <TouchableOpacity
                    onPress={() => setTemplatePreview({ display: filled, raw: filled })}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.templateCardSeeMore, { color: '#7C3AED' }]}>👁️ {t('create.seeFullMessage')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleTemplateSelect(filled)}
                    disabled={creatingTemplateContent !== null}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.templateCardCta}>
                      {creatingTemplateContent === filled ? t('create.loading') : t('create.useThisMessage')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
          <CardPickerForChild
            occasion={cardOccasion}
            contactId={contactId}
            contactName={parentFirstName}
            senderName={childFromName ?? ''}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (step === 'template-occasion') {
    const selectedContact = contacts.find((c) => c.id === contactId);
    const contactCivilite = selectedContact?.civilite;
    const templateOccasions = OCCASIONS.filter((o) => {
      if (o.value === 'custom') return false;
      if (o.value === 'mothersday' && contactCivilite === 'M.') return false;
      if (o.value === 'fathersday' && contactCivilite === 'Mme') return false;
      return true;
    });
    return (
      <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => setStep('form')} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t('create.templateOccasionTitle')}</Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 120, gap: 16 }}>

          <FullImage source={MODE_IMAGES.tileTemplate} />

          {/* ── Pavé titre ── */}
          <View style={{ backgroundColor: '#BE185D', borderRadius: 18, borderWidth: 3, borderColor: '#F9A8D4', paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14, shadowColor: '#BE185D', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}>
            <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 34 }}>📋</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: '#FFFFFF', lineHeight: 26 }}>
                {t('create.thousandsOfTemplates')}
              </Text>
            </View>
          </View>

          {/* Phrase d'introduction, sous le pavé titre */}
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 17, color: Colors.onSurface, lineHeight: 24, textAlign: 'center' }}>
            {t('create.writtenWithCare')}
          </Text>

          {/* ── Intro mise en valeur ── */}
          <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
              {t('create.templateIntroBody')}
            </Text>
          </View>

          {/* ── Intro ── */}
          <View style={{ backgroundColor: Colors.white, borderRadius: 16, padding: 18, gap: 12, borderWidth: 1, borderColor: Colors.outlineVariant }}>

            <View style={{ gap: 8 }}>
              {[
                { emoji: '🎯', tKey: 'create.chooseOccasionBelow' },
                { emoji: '💜', tKey: 'create.exploreStyles' },
                { emoji: '✏️', tKey: 'create.personalizeMessage' },
              ].map((item) => (
                <View key={item.emoji} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                  <Text style={{ fontSize: 16, marginTop: 1 }}>{item.emoji}</Text>
                  <Text style={{ flex: 1, fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 20 }}>
                    {t(item.tKey)}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <View style={{ borderLeftWidth: 4, borderLeftColor: C.primary, paddingLeft: 10 }}>
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: Colors.onSurface }}>
              {firstNameInput ? `${t('create.forWhatOccasionNamed', { name: firstNameInput })} 👇` : t('create.forWhatOccasionBelow')}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(() => {
              const NON_ANNIVERSAIRE_TILE = { value: '__non_anniversaire__' as const, label: 'Non-Anniversaire', emoji: '🎉', color: '#DB2777' };
              const tiles: (typeof templateOccasions[number] | typeof NON_ANNIVERSAIRE_TILE)[] = [...templateOccasions];
              tiles.splice(1, 0, NON_ANNIVERSAIRE_TILE);
              return tiles.map((o) => (
                <TouchableOpacity
                  key={o.value}
                  style={[
                    styles.occasionBtn,
                    templateOccasion === o.value && { backgroundColor: o.color + '20', borderColor: o.color },
                  ]}
                  onPress={() => {
                    if (o.value === '__non_anniversaire__') {
                      router.push({ pathname: '/(app)/unbirthday', params: { contactId: effectiveContactId ?? '' } } as never);
                      return;
                    }
                    setTemplateOccasion(o.value);
                    setTemplateSupportType(null);
                    if (o.value === 'birthday') {
                      setBirthdayCategory(null);
                      setBirthdaySubGroupId(null);
                      setStep('template-birthday-category');
                    } else if (o.value === 'nameday') {
                      setFeteSubGroupId(null);
                      setStep('template-fete-subgroup');
                    } else if (o.value === 'support') {
                      setTemplateSupportType(null);
                      setStep('template-support-subtype');
                    } else {
                      setStep('template-list');
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.occasionEmoji}>{o.emoji}</Text>
                  <Text
                    style={[styles.occasionLabel, templateOccasion === o.value && { color: o.color }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                  >
                    {o.value === '__non_anniversaire__' ? o.label : t(`create.occasions.${o.value}`, o.label)}
                  </Text>
                </TouchableOpacity>
              ));
            })()}
          </View>

          <View style={{ borderLeftWidth: 4, borderLeftColor: '#7C3AED', paddingLeft: 10 }}>
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: Colors.onSurface }}>
              {t('create.andInNewSection')}
            </Text>
          </View>

          <TouchableOpacity onPress={() => router.push('/(app)/mode-jeune' as never)} activeOpacity={0.85}>
            <LinearGradient
              colors={['#4C1D95', '#7C3AED', '#A855F7']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={{ borderRadius: 16, padding: 14, alignItems: 'center', gap: 4 }}
            >
              <Text style={{ fontSize: 24 }}>😎</Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 18, color: '#fff', textAlign: 'center' }}>
                Mode Jeune
              </Text>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#EDE9FE', textAlign: 'center', lineHeight: 19 }}>
                Ado · BFF · Sans filtre · Humour · 18 ans… des centaines de messages dans le vrai style jeune →
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Étape : choix de la catégorie anniversaire ───────────────────────────────
  if (step === 'template-birthday-category') {
    const BIRTHDAY_CATS: { cat: BirthdayCategory | 'classique'; labelKey: string; emoji: string; subKey: string; color: string }[] = [
      { cat: 'classique',   labelKey: 'create.bdCatClassique',   emoji: '🎁', subKey: 'create.bdCatClassiqueSub',   color: '#9b6bb5' },
      { cat: 'bff',         labelKey: 'create.bdCatBff',         emoji: '💜', subKey: 'create.bdCatBffSub',         color: '#7C3AED' },
      { cat: 'sans_filtre', labelKey: 'create.bdCatSansFiltre',  emoji: '🔥', subKey: 'create.bdCatSansFiltreSub',  color: '#EA580C' },
      { cat: 'ex',          labelKey: 'create.bdCatEx',          emoji: '💔', subKey: 'create.bdCatExSub',          color: '#E11D48' },
      { cat: 'enfant',      labelKey: 'create.bdCatEnfant',      emoji: '🧸', subKey: 'create.bdCatEnfantSub',      color: C.primary },
      { cat: 'ado_parent',  labelKey: 'create.bdCatAdoParent',   emoji: '🫂', subKey: 'create.bdCatAdoParentSub',   color: '#D97706' },
    ];
    return (
      <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => setStep('template-occasion')} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>Anniversaire 🎁</Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing[3], paddingBottom: 120, gap: 10 }}>
          {templateOccasion && OCCASION_IMAGES[templateOccasion] ? <View style={{ marginBottom: 4 }}><FullImage source={OCCASION_IMAGES[templateOccasion]} /></View> : null}
          <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
            {t('create.bdIntroTitle')}
          </Text>
          <>
            <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                {t('create.bdIntroBody')}
              </Text>
            </View>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 14, color: Colors.onSurfaceVariant, lineHeight: 21, marginTop: 14, marginBottom: 8 }}>
              {t('create.bdIntroHelp')}
            </Text>
          </>
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface, textAlign: 'center', marginBottom: 4 }}>
            {t('create.whatMessageType')}
          </Text>

          {/* Suggestion automatique enfant < 12 ans */}
          {age !== null && age < 12 && (
            <TouchableOpacity
              activeOpacity={0.85}
              style={{ backgroundColor: C.primaryContainer, borderWidth: 2, borderColor: C.primary, borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}
              onPress={() => { setBirthdayCategory('enfant'); setBirthdaySubGroupId(null); setStep('template-birthday-subgroup'); }}
            >
              <Text style={{ fontSize: 22 }}>🧸</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: C.primary }}>
                  ✨ {firstNameInput.trim() ? t('create.bdChildRecommendedNamed', { name: firstNameInput.trim(), age }) : t('create.bdChildRecommendedAge', { age })} — {t('create.bdChildRecommendedLabel')}
                </Text>
              </View>
              <Text style={{ fontSize: 16, color: C.primary }}>›</Text>
            </TouchableOpacity>
          )}

          {/* Mode Jeune EN PREMIER si l'utilisateur lui-même est ado/jeune adulte */}
          {iAmAdo && (
            <TouchableOpacity
              activeOpacity={0.85}
              style={{ backgroundColor: '#7C3AED', borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}
              onPress={() => router.push({ pathname: '/(app)/youth-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'birthday', ...(age !== null ? { contactAge: String(age) } : {}) } } as never)}
            >
              <Text style={{ fontSize: 28 }}>😎</Text>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: '#fff' }}>{t('create.youthMode')}</Text>
                  <View style={{ backgroundColor: '#ffffff30', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}>
                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 10, color: '#fff' }}>{t('create.youthModeForYou')}</Text>
                  </View>
                </View>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: '#ffffff99' }}>{t('create.youthModeStyle')}</Text>
              </View>
              <Text style={{ fontSize: 18, color: '#fff' }}>›</Text>
            </TouchableOpacity>
          )}

          {/* Suggestion automatique Mode Jeune si destinataire 13-25 ans (et moi pas ado) */}
          {!iAmAdo && age !== null && age >= 13 && age <= 25 && (
            <TouchableOpacity
              activeOpacity={0.85}
              style={{ backgroundColor: '#F3EFFF', borderWidth: 2, borderColor: '#7C3AED', borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}
              onPress={() => router.push({ pathname: '/(app)/youth-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'birthday', contactAge: String(age) } } as never)}
            >
              <Text style={{ fontSize: 22 }}>😎</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#7C3AED' }}>
                  ✨ {firstNameInput.trim() ? t('create.bdYouthRecommendedNamed', { name: firstNameInput.trim(), age }) : t('create.bdYouthRecommendedAge', { age })} — {t('create.bdYouthRecommendedLabel')}
                </Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 11, color: '#6D28D9', marginTop: 1 }}>{t('create.youthModeTeenAdult')}</Text>
              </View>
              <Text style={{ fontSize: 16, color: '#7C3AED' }}>›</Text>
            </TouchableOpacity>
          )}

          {BIRTHDAY_CATS.map(({ cat, labelKey, emoji, subKey, color }) => (
            <TouchableOpacity
              key={cat}
              activeOpacity={0.82}
              style={{
                backgroundColor: color + '12',
                borderColor: color,
                borderWidth: 2,
                borderRadius: 14,
                padding: 14,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}
              onPress={() => {
                if (cat === 'classique') {
                  if (templateLongueur === 'court') setTemplateLongueur('moyen');
                  setStep('template-list');
                } else {
                  setBirthdayCategory(cat as BirthdayCategory);
                  setBirthdaySubGroupId(null);
                  setStep('template-birthday-subgroup');
                }
              }}
            >
              <Text style={{ fontSize: 28 }}>{emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color }}>{t(labelKey)}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 1 }}>{t(subKey)}</Text>
              </View>
              <Text style={{ fontSize: 18, color }}>›</Text>
            </TouchableOpacity>
          ))}

          {/* Mode Jeune (toujours disponible) */}
          {(age === null || age < 13 || age > 25) && (
            <TouchableOpacity
              activeOpacity={0.82}
              style={{ backgroundColor: '#7C3AED12', borderColor: '#7C3AED', borderWidth: 2, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}
              onPress={() => router.push({ pathname: '/(app)/youth-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'birthday', ...(age !== null ? { contactAge: String(age) } : {}) } } as never)}
            >
              <Text style={{ fontSize: 28 }}>😎</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: '#7C3AED' }}>{t('create.youthMode')}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 1 }}>{t('create.youthModeTeenAdult')}</Text>
              </View>
              <Text style={{ fontSize: 18, color: '#7C3AED' }}>›</Text>
            </TouchableOpacity>
          )}

          {/* Je déteste les messages */}
          <TouchableOpacity
            activeOpacity={0.82}
            style={{ backgroundColor: '#37415112', borderColor: '#374151', borderWidth: 2, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}
            onPress={() => {
              const contact = contacts.find((c) => c.id === contactId);
              router.push({ pathname: '/(app)/deteste-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'birthday', contactCivilite: contact?.civilite ?? '' } } as never);
            }}
          >
            <Text style={{ fontSize: 28 }}>🙄</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: '#374151' }}>{t('create.hateMessages')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 1 }}>{t('create.hateMessagesSub')}</Text>
            </View>
            <Text style={{ fontSize: 18, color: '#374151' }}>›</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Étape : choix du sous-groupe ─────────────────────────────────────────────
  if (step === 'template-birthday-subgroup' && birthdayCategory) {
    const groups = BIRTHDAY_GROUPS[birthdayCategory];
    const meta = BIRTHDAY_CATEGORY_META[birthdayCategory];
    return (
      <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => setStep('template-birthday-category')} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{meta.label} {meta.emoji}</Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 120, gap: 10 }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface, textAlign: 'center', marginBottom: 6 }}>
            {t('create.chooseTheme')}
          </Text>
          {birthdayCategory === 'bff' && (
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13.5, color: '#7C3AED', textAlign: 'center', marginBottom: 10, lineHeight: 20 }}>
              {t('create.bdBffIntro')}
            </Text>
          )}
          {birthdayCategory === 'sans_filtre' && (
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13.5, color: '#EA580C', textAlign: 'center', marginBottom: 10, lineHeight: 20 }}>
              {t('create.bdSansFiltreIntro')}
            </Text>
          )}
          {birthdayCategory === 'ex' && (
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13.5, color: '#E11D48', textAlign: 'center', marginBottom: 10, lineHeight: 20 }}>
              {t('create.bdExIntro')}
            </Text>
          )}
          {birthdayCategory === 'enfant' && (
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13.5, color: C.primary, textAlign: 'center', marginBottom: 10, lineHeight: 20 }}>
              {t('create.bdEnfantIntro')}
            </Text>
          )}
          {groups.map((group) => (
            <TouchableOpacity
              key={group.id}
              activeOpacity={0.82}
              style={{
                backgroundColor: meta.color + '10',
                borderColor: meta.color + '50',
                borderWidth: 1.5,
                borderRadius: 14,
                padding: 14,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}
              onPress={() => {
                setBirthdaySubGroupId(group.id);
                setStep('template-birthday-messages');
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 15, color: meta.color }}>{group.title}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 2 }}>
                  {t('create.messageCount', { count: group.messages.length })}
                </Text>
              </View>
              <Text style={{ fontSize: 18, color: meta.color }}>›</Text>
            </TouchableOpacity>
          ))}

          {/* Je déteste les messages — Ado→Parent */}
          {birthdayCategory === 'ado_parent' && (
            <TouchableOpacity
              activeOpacity={0.82}
              style={{ backgroundColor: '#37415110', borderColor: '#374151', borderWidth: 1.5, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}
              onPress={() => {
                const contact = contacts.find((c) => c.id === contactId);
                router.push({ pathname: '/(app)/deteste-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'ado_parent', contactCivilite: contact?.civilite ?? '' } } as never);
              }}
            >
              <Text style={{ fontSize: 26 }}>🙄</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: '#374151' }}>{t('create.hateMessagesTitle')}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 1 }}>{t('create.hateMessagesSub')}</Text>
              </View>
              <Text style={{ fontSize: 18, color: '#374151' }}>›</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Étape : liste des messages locaux ────────────────────────────────────────
  if (step === 'template-birthday-messages' && birthdayCategory && birthdaySubGroupId) {
    const groups = BIRTHDAY_GROUPS[birthdayCategory];
    const meta = BIRTHDAY_CATEGORY_META[birthdayCategory];
    const group = groups.find((g) => g.id === birthdaySubGroupId);
    if (!group) return null;
    const firstName = firstNameInput.trim() || 'Prénom';
    return (
      <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => setStep('template-birthday-subgroup')} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1}>{group.title}</Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 60, gap: 12 }}>
          {birthdaySubGroupId === 'children_g1' && (
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13.5, color: '#7C3AED', textAlign: 'center', marginBottom: 4, lineHeight: 20 }}>
              {t('create.bdChildG1Intro')}
            </Text>
          )}
          {birthdaySubGroupId === 'children_g2' && (
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13.5, color: C.primary, textAlign: 'center', marginBottom: 4, lineHeight: 20 }}>
              {t('create.bdChildG2Intro')}
            </Text>
          )}
          {birthdaySubGroupId === 'children_g3' && (
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13.5, color: '#EC4899', textAlign: 'center', marginBottom: 4, lineHeight: 20 }}>
              {t('create.bdChildG3Intro')}
            </Text>
          )}
          {birthdaySubGroupId === 'children_g4' && (
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13.5, color: '#F59E0B', textAlign: 'center', marginBottom: 4, lineHeight: 20 }}>
              {t('create.bdChildG4Intro')}
            </Text>
          )}
          {birthdaySubGroupId === 'children_g5' && (
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13.5, color: '#10B981', textAlign: 'center', marginBottom: 4, lineHeight: 20 }}>
              {t('create.bdChildG5Intro')}
            </Text>
          )}
          {group.messages.map((msg) => {
            const childContact = contacts.find((c) => c.id === contactId);
            const isFemale = childContact?.civilite === 'Mme' || (childContact as any)?.child_gender === 'female';
            const parentRole = birthdayCategory === 'ado_parent'
              ? (childContact?.civilite === 'M.' ? 'Papa' : childContact?.civilite === 'Mme' ? 'Maman' : firstName)
              : firstName;
            const applyGender = (t: string) => t
              .replace(/\{e\}/g, isFemale ? 'e' : '')
              .replace(/\{se\}/g, isFemale ? 'se' : '')
              .replace(/\{ne\}/g, isFemale ? 'ne' : '')
              .replace(/\{prenom\}/gi, parentRole);
            const filled = applyGender(msg.text);
            return (
              <View key={msg.id} style={styles.templateCard}>
                <Text style={styles.templateCardPreview} numberOfLines={6}>{filled}</Text>
                <View style={styles.templateCardFooter}>
                  <TouchableOpacity
                    onPress={() => setTemplatePreview({ display: filled, raw: msg.text })}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.templateCardSeeMore, { color: meta.color }]}>👁️ {t('create.seeFullMessage')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleTemplateSelect(applyGender(msg.text))}
                    disabled={creatingTemplateContent !== null}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.templateCardCta}>
                      {creatingTemplateContent === msg.text ? t('create.loading') : t('create.useThisMessage')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
        {/* Modale aperçu texte complet (réutilisée) */}
        <Modal
          visible={!!templatePreview}
          transparent
          animationType="slide"
          onRequestClose={() => setTemplatePreview(null)}
        >
          <TouchableOpacity style={styles.templateModalOverlay} activeOpacity={1} onPress={() => setTemplatePreview(null)}>
            <TouchableOpacity activeOpacity={1} style={[styles.templateModalCard, { paddingBottom: Spacing[5] + insets.bottom }]}>
              <Text style={styles.templateModalTitle}>{t('create.messagePreviewTitle')}</Text>
              <ScrollView style={styles.templateModalScroll} showsVerticalScrollIndicator={false}>
                <Text style={styles.templateModalText}>{templatePreview?.display ?? ''}</Text>
              </ScrollView>
              <View style={styles.templateModalActions}>
                <TouchableOpacity style={styles.templateModalCancelBtn} onPress={() => setTemplatePreview(null)}>
                  <Text style={styles.templateModalCancelText}>{t('create.closeModal')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.templateModalUseBtn, { backgroundColor: meta.color }]}
                  onPress={() => { if (!templatePreview) return; setTemplatePreview(null); handleTemplateSelect(templatePreview.raw); }}
                  disabled={creatingTemplateContent !== null}
                >
                  <Text style={styles.templateModalUseBtnText}>
                    {creatingTemplateContent === templatePreview?.raw ? t('create.loading') : t('create.useThisMessage')}
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>
    );
  }

  // ── Fête : choix du sous-groupe ─────────────────────────────────────────────
  if (step === 'template-fete-subgroup') {
    return (
      <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => setStep('template-occasion')} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>Bonne Fête 🌸</Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 120, gap: 12 }}>
          {templateOccasion && OCCASION_IMAGES[templateOccasion] ? <View style={{ marginBottom: 4 }}><FullImage source={OCCASION_IMAGES[templateOccasion]} /></View> : null}
          <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
            {t('create.feteIntroTitle')}
          </Text>
          <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                {t('create.feteIntroBody1')}
              </Text>
            </View>
          <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
            {t('create.feteIntroTuVous')}
          </Text>
          <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19, marginBottom: 4 }}>
            {t('create.feteIntroSize')}
          </Text>
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 16, color: Colors.onSurface, textAlign: 'center' }}>
            {t('create.whatToneForMessage')}
          </Text>

          {/* Mode Jeune EN PREMIER si l'utilisateur lui-même est ado/jeune adulte */}
          {iAmAdo && (
            <TouchableOpacity
              activeOpacity={0.85}
              style={{ backgroundColor: '#7C3AED', borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 }}
              onPress={() => router.push({ pathname: '/(app)/youth-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'nameday', ...(age !== null ? { contactAge: String(age) } : {}) } } as never)}
            >
              <Text style={{ fontSize: 28 }}>😎</Text>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: '#fff' }}>{t('create.youthMode')}</Text>
                  <View style={{ backgroundColor: '#ffffff30', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}>
                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 10, color: '#fff' }}>{t('create.youthModeForYou')}</Text>
                  </View>
                </View>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: '#ffffff99' }}>{t('create.youthModeStyle')}</Text>
              </View>
              <Text style={{ fontSize: 18, color: '#fff' }}>›</Text>
            </TouchableOpacity>
          )}

          {/* Suggestion Mode Jeune si destinataire 13-25 ans (et moi pas ado) */}
          {!iAmAdo && age !== null && age >= 13 && age <= 25 && (
            <TouchableOpacity
              activeOpacity={0.85}
              style={{ backgroundColor: '#F3EFFF', borderWidth: 2, borderColor: '#7C3AED', borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}
              onPress={() => router.push({ pathname: '/(app)/youth-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'nameday', contactAge: String(age) } } as never)}
            >
              <Text style={{ fontSize: 22 }}>😎</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#7C3AED' }}>
                  {t('create.bdYouthRecommendedFor', { name: firstNameInput.trim() || contactName, age })}
                </Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 11, color: '#6D28D9', marginTop: 1 }}>{t('create.youthModeTeenAdult')}</Text>
              </View>
              <Text style={{ fontSize: 16, color: '#7C3AED' }}>›</Text>
            </TouchableOpacity>
          )}

          {FETE_GROUPS.map((group) => {
            const FETE_GROUP_INTROS: Record<string, string> = {
              fete_g1: t('create.feteG1Intro'),
              fete_g2: t('create.feteG2Intro'),
              fete_g3: t('create.feteG3Intro'),
              fete_g4: t('create.feteG4Intro'),
              fete_g5: t('create.feteG5Intro'),
              fete_g6: t('create.feteG6Intro'),
            };
            return (
              <TouchableOpacity
                key={group.id}
                style={{ backgroundColor: '#e88fa312', borderColor: '#e88fa3', borderWidth: 2, borderRadius: 16, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }}
                onPress={() => { setFeteSubGroupId(group.id); setStep('template-fete-messages'); }}
                activeOpacity={0.82}
              >
                <Text style={{ fontSize: 28 }}>{group.title.split(' ').pop()}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 16, color: '#e88fa3' }}>
                    {group.title.replace(/\s+\S*$/, '').trim()}
                  </Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 3, lineHeight: 17 }}>
                    {FETE_GROUP_INTROS[group.id]}
                  </Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 11, color: Colors.onSurfaceVariant, opacity: 0.6, marginTop: 4 }}>
                    {t('create.messageCount', { count: group.messages.length })}
                  </Text>
                </View>
                <Text style={{ color: '#e88fa3', fontSize: 18 }}>›</Text>
              </TouchableOpacity>
            );
          })}

          {/* Mode Jeune toujours accessible */}
          {(age === null || age < 13 || age > 25) && (
            <TouchableOpacity
              activeOpacity={0.82}
              style={{ backgroundColor: '#7C3AED12', borderColor: '#7C3AED', borderWidth: 2, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}
              onPress={() => router.push({ pathname: '/(app)/youth-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'nameday', ...(age !== null ? { contactAge: String(age) } : {}) } } as never)}
            >
              <Text style={{ fontSize: 28 }}>😎</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: '#7C3AED' }}>{t('create.youthMode')}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 1 }}>{t('create.youthModeTeenAdult')}</Text>
              </View>
              <Text style={{ fontSize: 18, color: '#7C3AED' }}>›</Text>
            </TouchableOpacity>
          )}

          {/* Je déteste les messages */}
          <TouchableOpacity
            activeOpacity={0.82}
            style={{ backgroundColor: '#37415112', borderColor: '#374151', borderWidth: 2, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}
            onPress={() => router.push({ pathname: '/(app)/deteste-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'nameday' } } as never)}
          >
            <Text style={{ fontSize: 28 }}>🙄</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: '#374151' }}>{t('create.hateMessages')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 1 }}>{t('create.hateMessagesSub')}</Text>
            </View>
            <Text style={{ fontSize: 18, color: '#374151' }}>›</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Fête : liste des messages ────────────────────────────────────────────────
  if (step === 'template-fete-messages' && feteSubGroupId) {
    const group = FETE_GROUPS.find((g) => g.id === feteSubGroupId);
    if (!group) return null;
    const firstName = firstNameInput.trim() || 'Prénom';
    return (
      <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => setStep('template-fete-subgroup')} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1}>{group.title.replace(/\s+\S*$/, '').trim()}</Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 100, gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
            {(['tu', 'vous'] as const).map((ton) => (
              <TouchableOpacity
                key={ton}
                onPress={() => setTemplateTon(ton)}
                activeOpacity={0.75}
                style={[styles.filterBtn, templateTon === ton && styles.filterBtnActive, { flex: 1 }]}
              >
                <Text style={[styles.filterBtnText, templateTon === ton && styles.filterBtnTextActive]}>
                  {ton === 'tu' ? `✦ ${t('create.filterTu')}` : `✦ ${t('create.filterVous')}`}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
            {(['moyen', 'long'] as const).map((l) => (
              <TouchableOpacity
                key={l}
                onPress={() => setTemplateFeteLongueur(l)}
                activeOpacity={0.75}
                style={[styles.filterBtn, templateFeteLongueur === l && styles.filterBtnActive, { flex: 1 }]}
              >
                <Text style={[styles.filterBtnText, templateFeteLongueur === l && styles.filterBtnTextActive]}>
                  {l === 'moyen' ? `✦ ${t('create.filterMedium')}` : `✦ ${t('create.filterLong')}`}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {group.messages.filter((m) => m.longueur === templateFeteLongueur && (m.ton ?? 'tu') === templateTon).map((msg) => {
            const filled = msg.text.replace(/\{prenom\}/gi, firstName);
            return (
              <View key={msg.id} style={styles.templateCard}>
                <Text style={styles.templateCardPreview} numberOfLines={6}>{filled}</Text>
                <View style={styles.templateCardFooter}>
                  <TouchableOpacity onPress={() => setTemplatePreview({ display: filled, raw: msg.text })} activeOpacity={0.75}>
                    <Text style={[styles.templateCardSeeMore, { color: '#e88fa3' }]}>👁️ {t('create.seeFullMessage')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleTemplateSelect(msg.text)} disabled={creatingTemplateContent !== null} activeOpacity={0.8}>
                    <Text style={styles.templateCardCta}>{creatingTemplateContent === msg.text ? t('create.loading') : t('create.useThisMessage')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
        <Modal visible={!!templatePreview} transparent animationType="slide" onRequestClose={() => setTemplatePreview(null)}>
          <TouchableOpacity style={styles.templateModalOverlay} activeOpacity={1} onPress={() => setTemplatePreview(null)}>
            <TouchableOpacity activeOpacity={1} style={[styles.templateModalCard, { paddingBottom: Spacing[5] + insets.bottom }]}>
              <Text style={styles.templateModalTitle}>{t('create.messagePreviewTitle')}</Text>
              <ScrollView style={styles.templateModalScroll} showsVerticalScrollIndicator={false}>
                <Text style={styles.templateModalText}>{templatePreview?.display ?? ''}</Text>
              </ScrollView>
              <View style={styles.templateModalActions}>
                <TouchableOpacity style={styles.templateModalCancelBtn} onPress={() => setTemplatePreview(null)}>
                  <Text style={styles.templateModalCancelText}>{t('create.closeModal')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.templateModalUseBtn, { backgroundColor: '#e88fa3' }]}
                  onPress={() => { if (!templatePreview) return; setTemplatePreview(null); handleTemplateSelect(templatePreview.raw); }}
                  disabled={creatingTemplateContent !== null}
                >
                  <Text style={styles.templateModalUseBtnText}>{creatingTemplateContent === templatePreview?.raw ? t('create.loading') : t('create.useThisMessage')}</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>
    );
  }

  if (step === 'template-support-subtype') {
    const SUPPORT_PAGES: { value: string; emoji: string; labelKey: string; descKey: string }[] = [
      { value: 'bereavement',  emoji: '🕊️', labelKey: 'create.supportBereavement',    descKey: 'create.supportBereavementDesc' },
      { value: 'illness',      emoji: '🌿', labelKey: 'create.supportIllness',         descKey: 'create.supportIllnessDesc' },
      { value: 'hardtime',     emoji: '🧠', labelKey: 'create.supportHardtime',        descKey: 'create.supportHardtimeDesc' },
      { value: 'encouragement',emoji: '💪', labelKey: 'create.supportEncouragement',   descKey: 'create.supportEncouragementDesc' },
    ];
    return (
      <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => setStep('template-occasion')} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>Soutien 🤍</Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing[4], paddingBottom: 120, gap: 10 }} showsVerticalScrollIndicator={false}>
          {templateOccasion && OCCASION_IMAGES[templateOccasion] ? <View style={{ marginBottom: 4 }}><FullImage source={OCCASION_IMAGES[templateOccasion]} /></View> : null}
          <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface, marginBottom: 4 }}>
            {t('create.supportPageTitle')}
          </Text>
          <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19, marginBottom: 8 }}>
            {t('create.supportPageBody')}
          </Text>
          {SUPPORT_PAGES.map((sp) => (
            <TouchableOpacity
              key={sp.value}
              style={{ backgroundColor: '#5C8FA812', borderColor: '#5C8FA8', borderWidth: 2, borderRadius: 16, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }}
              onPress={() => { setTemplateSupportType(sp.value); setStep('template-list'); }}
              activeOpacity={0.82}
            >
              <Text style={{ fontSize: 28 }}>{sp.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 16, color: '#5C8FA8' }}>{t(sp.labelKey)}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 3, lineHeight: 17 }}>{t(sp.descKey)}</Text>
              </View>
              <Text style={{ color: '#5C8FA8', fontSize: 18 }}>›</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (step === 'template-list') {
    const selectedOccasionData = OCCASIONS.find((o) => o.value === templateOccasion);
    return (
      <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
        <View style={styles.topbar}>
          <TouchableOpacity onPress={() => setStep(templateOccasion === 'support' ? 'template-support-subtype' : 'template-occasion')} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
          </TouchableOpacity>
          <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {selectedOccasionData ? t(`create.occasions.${selectedOccasionData.value}`, selectedOccasionData.label) : ''} {selectedOccasionData?.emoji}
          </Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}>
          {templateOccasion && OCCASION_IMAGES[templateOccasion] ? <View style={{ marginTop: 12, marginBottom: 4 }}><FullImage source={OCCASION_IMAGES[templateOccasion]} /></View> : null}

        {/* ── Intro spécifique par sous-type soutien ── */}
        {templateOccasion === 'support' && !!templateSupportType && (() => {
          const SUPPORT_INTROS: Record<string, { title: string; body: string; tone: string; size: string }> = {
            bereavement: {
              title: t('create.supportIntro_bereavement_title'),
              body:  t('create.supportIntro_bereavement_body'),
              tone:  t('create.supportIntro_bereavement_tone'),
              size:  t('create.supportIntro_bereavement_size'),
            },
            illness: {
              title: t('create.supportIntro_illness_title'),
              body:  t('create.supportIntro_illness_body'),
              tone:  t('create.supportIntro_illness_tone'),
              size:  t('create.supportIntro_illness_size'),
            },
            hardtime: {
              title: t('create.supportIntro_hardtime_title'),
              body:  t('create.supportIntro_hardtime_body'),
              tone:  t('create.supportIntro_hardtime_tone'),
              size:  t('create.supportIntro_hardtime_size'),
            },
            encouragement: {
              title: t('create.supportIntro_encouragement_title'),
              body:  t('create.supportIntro_encouragement_body'),
              tone:  t('create.supportIntro_encouragement_tone'),
              size:  t('create.supportIntro_encouragement_size'),
            },
          };
          const intro = SUPPORT_INTROS[templateSupportType];
          if (!intro) return null;
          return (
            <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>{intro.title}</Text>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>{intro.body}</Text>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>{t('create.theTone')} {intro.tone}</Text>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>{t('create.theSize')} {intro.size}</Text>
            </View>
          );
        })()}

        {/* ── Intro personnalisation ── */}
        {templateOccasion === 'thanks' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {t('create.intro_thanks_title')}
            </Text>
            <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                {t('create.intro_thanks_body')}
              </Text>
            </View>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {t('create.intro_thanks_tone')}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {t('create.intro_thanks_size')}
            </Text>
          </View>
        )}
        {templateOccasion === 'promotion' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {t('create.intro_promotion_title')}
            </Text>
            <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                {t('create.intro_promotion_body')}
              </Text>
            </View>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {t('create.intro_promotion_tone')}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {t('create.intro_promotion_size')}
            </Text>
            {/* Mode Jeune pour premier job 18-25 */}
            {(age === null || (age >= 18 && age <= 25)) && (
              <TouchableOpacity
                activeOpacity={0.85}
                style={{ backgroundColor: '#F3EFFF', borderWidth: 2, borderColor: '#7C3AED', borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}
                onPress={() => router.push({ pathname: '/(app)/youth-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'first_job', ...(age !== null ? { contactAge: String(age) } : {}) } } as never)}
              >
                <Text style={{ fontSize: 22 }}>💼</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#7C3AED' }}>😎 Mode Jeune — Premier job/stage (18-25 ans)</Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 11, color: '#6D28D9', marginTop: 1 }}>100 messages dans le style jeune adulte</Text>
                </View>
                <Text style={{ fontSize: 16, color: '#7C3AED' }}>›</Text>
              </TouchableOpacity>
            )}
            {/* Je déteste les messages — premier job */}
            <TouchableOpacity
              activeOpacity={0.85}
              style={{ backgroundColor: '#37415110', borderWidth: 1.5, borderColor: '#374151', borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}
              onPress={() => router.push({ pathname: '/(app)/deteste-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'first_job' } } as never)}
            >
              <Text style={{ fontSize: 22 }}>🙄</Text>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#374151' }}>{t('create.bonusHateWriting')}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 11, color: Colors.onSurfaceVariant, lineHeight: 16 }}>
                  {'20 modèles adaptés, si tu ne sais pas trop quoi mettre, si tu bloques devant ton écran, ou si tu le fais parce qu\'il le faut.'}
                </Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 11, color: Colors.onSurfaceVariant, lineHeight: 16 }}>
                  {'Cette collection est faite pour toi — des formules courtes et vraies, qui vont droit au but.'}
                </Text>
              </View>
              <Text style={{ fontSize: 16, color: '#374151' }}>›</Text>
            </TouchableOpacity>
          </View>
        )}
        {templateOccasion === 'graduation' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {'Parce que les efforts méritent d\'être célébrés'}
            </Text>
            <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                {'Des années de travail, de doutes et de persévérance qui aboutissent à ce moment. Un diplôme, c\'est bien plus qu\'un bout de papier — c\'est une victoire personnelle qui mérite d\'être reconnue.'}
              </Text>
            </View>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour quelqu\'un de proche, "Vous" pour un message plus formel ou respectueux.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'La taille — Court pour des félicitations spontanées, Moyen pour quelque chose de plus sincère, Long pour exprimer toute ta fierté et ton admiration.'}
            </Text>
            {/* Mode Jeune pour diplôme ados */}
            {(age === null || (age >= 13 && age <= 17)) && (
              <TouchableOpacity
                activeOpacity={0.85}
                style={{ backgroundColor: '#F3EFFF', borderWidth: 2, borderColor: '#7C3AED', borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}
                onPress={() => router.push({ pathname: '/(app)/youth-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'graduation', ...(age !== null ? { contactAge: String(age) } : {}) } } as never)}
              >
                <Text style={{ fontSize: 22 }}>😎</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#7C3AED' }}>😎 Mode Jeune — Diplôme ados (13-17 ans)</Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 11, color: '#6D28D9', marginTop: 1 }}>100 messages dans le style ado</Text>
                </View>
                <Text style={{ fontSize: 16, color: '#7C3AED' }}>›</Text>
              </TouchableOpacity>
            )}
            {/* Je déteste les messages — diplôme */}
            <TouchableOpacity
              activeOpacity={0.85}
              style={{ backgroundColor: '#37415110', borderWidth: 1.5, borderColor: '#374151', borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}
              onPress={() => router.push({ pathname: '/(app)/deteste-message-library', params: { contactId: contactId ?? '', contactName: firstNameInput.trim() || contactName, occasion: 'graduation' } } as never)}
            >
              <Text style={{ fontSize: 22 }}>🙄</Text>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#374151' }}>{t('create.bonusHateWriting')}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 11, color: Colors.onSurfaceVariant, lineHeight: 16 }}>
                  {'20 modèles adaptés, si tu ne sais pas trop quoi mettre, si tu bloques devant ton écran, ou si tu le fais parce qu\'il le faut.'}
                </Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 11, color: Colors.onSurfaceVariant, lineHeight: 16 }}>
                  {'Cette collection est faite pour toi — des formules courtes et vraies, qui vont droit au but.'}
                </Text>
              </View>
              <Text style={{ fontSize: 16, color: '#374151' }}>›</Text>
            </TouchableOpacity>
          </View>
        )}
        {templateOccasion === 'communion' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {'Un grand jour dans un jeune cœur'}
            </Text>
            <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                {'La communion, c\'est un moment de foi et de partage qui restera gravé longtemps dans la mémoire de l\'enfant et de sa famille. Ton message fait partie de ce souvenir.'}
              </Text>
            </View>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour l\'enfant ou la famille proche, "Vous" pour un message adressé aux parents ou plus formel.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'La taille — Court pour un message joyeux et léger, Moyen pour quelque chose de plus chaleureux, Long pour un texte qui accompagnera durablement ce jour.'}
            </Text>
          </View>
        )}
        {templateOccasion === 'baptism' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {'Un prénom, une lumière, un jour béni'}
            </Text>
            <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                {'Le baptême, c\'est l\'un des premiers grands moments de la vie d\'un enfant. Ton message accompagne cette célébration avec toute la tendresse qu\'elle mérite.'}
              </Text>
            </View>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour la famille proche ou les parents que tu connais bien, "Vous" pour un message plus solennel ou respectueux.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'La taille — Court pour un vœu simple et sincère, Moyen pour quelque chose de plus personnel, Long pour un message qui marquera ce jour mémorable.'}
            </Text>
          </View>
        )}
        {templateOccasion === 'birth' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {'Bienvenue au monde, petit·e nouveau·elle !'}
            </Text>
            <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                {'Un bébé qui arrive, c\'est une émotion à part entière. Ton message va accueillir cette nouvelle vie et entourer les parents dans ce moment inoubliable.'}
              </Text>
            </View>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour des parents proches de toi, "Vous" pour un message plus formel ou si vous ne vous connaissez pas très bien.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'La taille — Court pour un message doux et spontané, Moyen pour quelque chose de plus chaleureux, Long pour exprimer toute la joie que tu ressens.'}
            </Text>
          </View>
        )}
        {templateOccasion === 'engagement' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {'Le début de la plus belle des aventures'}
            </Text>
            <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                {'Les fiançailles, c\'est le moment où tout commence officiellement. Ton message peut être le premier à célébrer ce "oui" qui précède tous les autres.'}
              </Text>
            </View>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" si tu les connais intimement, "Vous" pour un message plus élégant ou si vous n\'êtes pas si proches.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'La taille — Court pour un message pétillant et spontané, Moyen pour quelque chose de plus touchant, Long pour leur dire vraiment ce que tu ressens.'}
            </Text>
          </View>
        )}
        {templateOccasion === 'wedding' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {'Pour les mots qui durent toute une vie'}
            </Text>
            <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                {'Un mariage, c\'est bien plus qu\'une fête — c\'est deux personnes qui choisissent de construire quelque chose ensemble. Ton message mérite d\'être à la hauteur de ce moment.'}
              </Text>
            </View>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" si tu les connais bien, "Vous" pour un message plus solennel ou si tu ne les connais que d\'un côté.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'La taille — Court pour une attention sincère, Moyen pour quelque chose de plus personnel, Long pour un message qui restera dans les mémoires.'}
            </Text>
          </View>
        )}
        {templateOccasion === 'greetings' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {'Parce que donner des nouvelles, ça compte'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Pas besoin d\'attendre un anniversaire ou une grande occasion pour penser à quelqu\'un. Un simple "coucou" peut faire toute la différence dans la journée de l\'autre.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour quelqu\'un de proche, "Vous" pour une relation plus formelle.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'La taille — Court pour un petit signe de vie, Moyen pour un message plus chaleureux, Long pour une vraie prise de nouvelles.'}
            </Text>
          </View>
        )}
        {templateOccasion === 'nameday' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {'Personnalise ton message de fête'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Deux réglages pour que le message soit vraiment le tien :'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — tu tutoies cette personne ? Choisis "Tu". Tu la vouvoies ? Choisis "Vous".'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'La taille — Court pour un message rapide, Moyen pour quelque chose de chaleureux, Long pour une attention particulièrement soignée.'}
            </Text>
          </View>
        )}

        {templateOccasion === 'birthday' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {'6 ambiances pour un anniversaire parfait'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Choisis l\'ambiance qui correspond le mieux à ta relation et à la personne. Chaque style existe en version Moyen ou Long.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour quelqu\'un de proche, "Vous" pour une relation plus formelle ou distante.'}
            </Text>
          </View>
        )}
        {templateOccasion === 'retirement' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {"Des années de boulot — et maintenant c'est enfin son heure !"}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour un collègue devenu ami, "Vous" pour marquer le respect et la reconnaissance.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'La taille — Court pour un message qui va droit au but, Moyen pour une pensée chaleureuse, Long pour lui rendre hommage comme il le mérite.'}
            </Text>
          </View>
        )}
        {templateOccasion === 'halloween' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {"La nuit la plus effrayante de l'année — autant l'assumer jusqu'au bout"}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour les proches avec qui tu vas frissonner, "Vous" pour une ambiance plus mystérieuse et théâtrale.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {"La taille — Court pour un message qui fait son effet, Moyen pour mettre dans l'ambiance, Long pour une histoire qui fait vraiment peur."}
            </Text>
          </View>
        )}
        {templateOccasion === 'fathersday' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {'Pour celui qui est là depuis le début — trouve les mots à la hauteur'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour ton papa, "Vous" pour un beau-père ou une relation plus respectueuse.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {"La taille — Court pour un message percutant qui dit l'essentiel, Moyen pour lui montrer à quel point il compte, Long pour lui écrire ce qu'on ne dit jamais à voix haute."}
            </Text>
          </View>
        )}
        {templateOccasion === 'mothersday' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {'Pour la femme qui a tout donné — trouve les mots à la hauteur'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour ta maman, "Vous" pour une belle-mère ou une relation plus respectueuse.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {"La taille — Court pour un mot du cœur simple et sincère, Moyen pour lui dire tout ce qu'elle représente, Long pour une déclaration qui restera."}
            </Text>
          </View>
        )}
        {templateOccasion === 'valentines' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {"Parce que l'amour mérite les bons mots"}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour la personne qui partage ta vie, "Vous" pour une déclaration plus romanesque et intemporelle.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {"La taille — Court pour un mot tendre et percutant, Moyen pour exprimer ce que tu ressens vraiment, Long pour une lettre d'amour qui marque."}
            </Text>
          </View>
        )}
        {templateOccasion === 'easter' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {"Pâques — des œufs, du chocolat, et l'occasion rêvée de penser à quelqu'un"}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Pâques, c\'est la fête qui sent bon le printemps, les retrouvailles en famille et les kilos de chocolat qu\'on assume complètement. C\'est aussi une occasion souvent sous-estimée pour envoyer un message chaleureux — parce que tout le monde aime recevoir une pensée inattendue au milieu des lapins en folie.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour tes proches, "Vous" pour les relations plus formelles.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'La taille — Court pour un petit mot festif et spontané, Moyen pour une pensée douce, Long pour un message qui va droit au cœur.'}
            </Text>
          </View>
        )}
        {templateOccasion === 'christmas' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {"Noël — parce que certains mots méritent d'être dits, et pas seulement en décembre"}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Noël, c\'est la fête qui réchauffe même les cœurs les plus froids. C\'est le moment de l\'année où l\'on se dit les choses qu\'on reporte depuis trop longtemps. Un message sincère peut faire plus qu\'un cadeau emballé — il reste, lui.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour tes proches, "Vous" pour les collègues ou les relations plus formelles.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'La taille — Court pour un vœu chaleureux et spontané, Moyen pour une pensée sincère et bien tournée, Long pour un message qui vient vraiment du cœur et restera.'}
            </Text>
          </View>
        )}
        {templateOccasion === 'newyear' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, gap: 6 }}>
            <Text style={{ textAlign: 'center', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: Colors.onSurface }}>
              {'Une nouvelle année commence — à toi de choisir comment la commencer'}
            </Text>
            <View style={{ backgroundColor: '#EDE9FE', borderRadius: 16, padding: 18 }}>
              <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_500Medium', fontSize: 16, color: Colors.onSurface, lineHeight: 25 }}>
                {t('create.newyearIntro')}
              </Text>
            </View>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'Le ton — "Tu" pour tes proches, "Vous" pour les collègues ou les relations plus formelles.'}
            </Text>
            <Text style={{ textAlign: 'center', fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, lineHeight: 19 }}>
              {'La taille — Court pour un vœu rapide, Moyen pour une pensée équilibrée, Long pour un message vraiment personnel.'}
            </Text>
          </View>
        )}

        {/* ── Sélecteur style anniversaire ── */}
        {templateOccasion === 'birthday' && (
          <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, paddingBottom: 4, gap: 8 }}>
            <Text style={styles.filterLabel}>{t('create.filterAmbiance')}</Text>
            <View style={{ gap: 8 }}>
              {[
                [
                  { key: 'chaleureux' as const, label: '🌸', sub: 'Chaleureux' },
                  { key: 'elegant'    as const, label: '✨', sub: 'Élégant' },
                  { key: 'drole'      as const, label: '😄', sub: 'Drôle' },
                ],
                [
                  { key: 'poetique'   as const, label: '🌿', sub: 'Poétique' },
                  { key: 'famille'    as const, label: '👨‍👩‍👧', sub: 'Famille' },
                  { key: 'collegue'   as const, label: '🤝', sub: 'Collègue' },
                ],
              ].map((row, ri) => (
                <View key={ri} style={{ flexDirection: 'row', gap: 8 }}>
                  {row.map(({ key, label, sub }) => (
                    <TouchableOpacity
                      key={key}
                      style={[styles.filterBtn, styles.styleAmbBtn, templateBirthdayStyle === key && styles.filterBtnActive]}
                      onPress={() => setTemplateBirthdayStyle(key)}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.styleAmbEmoji}>{label}</Text>
                      <Text style={[styles.styleAmbText, templateBirthdayStyle === key && styles.filterBtnTextActive]} numberOfLines={1}>
                        {t(`create.ambianceStyles.${key}`, sub)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ))}
            </View>
            <View style={{ backgroundColor: Colors.surfaceContainerLow, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14, borderLeftWidth: 3, borderLeftColor: C.primary }}>
              <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: Colors.onSurface, lineHeight: 20 }}>
                {t(`create.ambianceDesc.${templateBirthdayStyle}`, ({
                  chaleureux: 'Des mots sincères et pleins d\'élan — pour quelqu\'un qui compte vraiment.',
                  elegant:    'Sobre, raffiné, et qui touche sans en faire trop — pour les personnes qui apprécient les belles choses.',
                  drole:      'Un peu de légèreté, une bonne dose d\'humour — pour célébrer sans se prendre au sérieux.',
                  poetique:   'Des images, de la douceur, un texte qui reste — pour les âmes un peu sensibles.',
                  famille:    'L\'amour qu\'on ne dit pas assez — enfin dit, clairement et du fond du cœur.',
                  collegue:   'Sincère sans être trop intime — parfait pour un collègue ou une connaissance.',
                } as Record<string, string>)[templateBirthdayStyle])}
              </Text>
            </View>
          </View>
        )}

        {/* ── Filtres ton + longueur ── */}
        {(templateOccasion !== 'support' || !!templateSupportType) && (
        <View style={{ paddingHorizontal: Spacing[4], paddingTop: 12, paddingBottom: 4, gap: 8 }}>
          {/* Tu / Vous */}
          <Text style={styles.filterLabel}>{t('create.filterTone')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['tu', 'vous'] as const).map((pronoun) => (
              <TouchableOpacity
                key={pronoun}
                style={[styles.filterBtn, templateTon === pronoun && styles.filterBtnActive]}
                onPress={() => setTemplateTon(pronoun)}
                activeOpacity={0.75}
              >
                <Text style={[styles.filterBtnText, templateTon === pronoun && styles.filterBtnTextActive]}>
                  {pronoun === 'tu' ? t('create.tuForm') : t('create.vousForm')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {/* Moyen / Long (Court supprimé pour anniversaire) */}
          <Text style={styles.filterLabel}>{t('create.filterSize')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {([
              { key: 'court', label: 'Court' },
              { key: 'moyen', label: 'Moyen' },
              { key: 'long',  label: 'Long'  },
            ] as const).filter(({ key }) => templateOccasion !== 'birthday' || key !== 'court').map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[styles.filterBtn, templateLongueur === key && styles.filterBtnActive]}
                onPress={() => setTemplateLongueur(key)}
                activeOpacity={0.75}
              >
                <Text style={[styles.filterBtnText, templateLongueur === key && styles.filterBtnTextActive]}>
                  {t(`create.sizeOptions.${key}`, label)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        )}

        {(templateOccasion !== 'support' || !!templateSupportType) && (
        <View style={{ padding: Spacing[4], gap: 12 }}>
          {templatesLoading ? (
            <ActivityIndicator style={{ marginTop: 40 }} color={Colors.primary} />
          ) : templates.length === 0 ? (
            <Text style={styles.templateEmpty}>
              Aucun modèle disponible.{'\n'}D'autres arrivent bientôt !
            </Text>
          ) : (
            templates.map((tpl) => {
              const filled = tpl.content
                .replace(/\{prenom\}/gi, firstNameInput.trim() || 'Prénom')
                .replace(/\{annee\}/gi, new Date().getFullYear().toString());
              return (
                <View key={tpl.id} style={styles.templateCard}>
                  <Text style={styles.templateCardPreview} numberOfLines={6}>{filled}</Text>
                  <View style={styles.templateCardFooter}>
                    <TouchableOpacity
                      onPress={() => setTemplatePreview({ display: filled, raw: tpl.content })}
                      activeOpacity={0.75}
                    >
                      <Text style={[styles.templateCardSeeMore, { color: C.primary }]}>👁️ {t('create.seeFullMessage')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleTemplateSelect(tpl.content)}
                      disabled={creatingTemplateContent !== null}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.templateCardCta}>
                        {creatingTemplateContent === tpl.content ? t('create.loading') : t('create.useThisTemplate')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
        )}

        </ScrollView>

        {/* ── Modale aperçu texte complet ── */}
        <Modal
          visible={!!templatePreview}
          transparent
          animationType="slide"
          onRequestClose={() => setTemplatePreview(null)}
        >
          <TouchableOpacity
            style={styles.templateModalOverlay}
            activeOpacity={1}
            onPress={() => setTemplatePreview(null)}
          >
            <TouchableOpacity activeOpacity={1} style={[styles.templateModalCard, { paddingBottom: Spacing[5] + insets.bottom }]}>
              <Text style={styles.templateModalTitle}>{t('create.templatePreviewTitle')}</Text>
              <ScrollView style={styles.templateModalScroll} showsVerticalScrollIndicator={false}>
                <Text style={styles.templateModalText}>{templatePreview?.display ?? ''}</Text>
              </ScrollView>
              <View style={styles.templateModalActions}>
                <TouchableOpacity
                  style={styles.templateModalCancelBtn}
                  onPress={() => setTemplatePreview(null)}
                >
                  <Text style={styles.templateModalCancelText}>{t('create.closeModal')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.templateModalUseBtn, { backgroundColor: C.primary }]}
                  onPress={() => {
                    if (!templatePreview) return;
                    setTemplatePreview(null);
                    handleTemplateSelect(templatePreview.raw);
                  }}
                  disabled={creatingTemplateContent !== null}
                >
                  <Text style={styles.templateModalUseBtnText}>
                    {creatingTemplateContent === templatePreview?.raw ? t('create.loading') : t('create.useThisTemplate')}
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView key={`step-${step}`} style={styles.container} edges={['top']}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.topbarTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t('create.topbarTitle')}</Text>
        <HelpModal
          title={t('create.helpModalTitle')}
          content={t('create.helpModalContent')}
        />
      </View>

      <ScrollView contentContainerStyle={[styles.content, isTablet && styles.contentTablet]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* ── Intro générique (pas de contact) ──────────── */}
        {!contactId && (
          <View style={{ backgroundColor: Colors.white, borderRadius: 20, padding: 20, gap: 14, borderWidth: 1.5, borderColor: C.primary + '30', marginBottom: 4 }}>
            {/* Titre */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.primaryContainer, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 26 }}>✨</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: Colors.onSurface, lineHeight: 26 }}>
                  {t('create.introTitle')}
                </Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, marginTop: 2 }}>
                  {t('create.introSubtitle')}
                </Text>
              </View>
            </View>

            <View style={{ height: 1, backgroundColor: Colors.outlineVariant + '50' }} />

            {/* Pitch */}
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 21 }}>
              {t('create.introPitch')}
            </Text>

            <View style={{ height: 1, backgroundColor: Colors.outlineVariant + '50' }} />

            {/* 3 modes */}
            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurface, marginBottom: 2 }}>
              {t('create.introThreeWays')}
            </Text>
            {[
              { emoji: '✨', key: 'ai', label: 'Avec l\'IA', sub: 'Un message unique et personnalisé en quelques secondes' },
              { emoji: '📚', key: 'template', label: 'Depuis un modèle', sub: 'Des centaines de textes prêts à retoucher selon l\'occasion' },
              { emoji: '✏️', key: 'manual', label: 'À ta façon', sub: 'Tu écris librement, l\'assistant t\'aide si tu en as besoin' },
            ].map((item) => (
              <View key={item.emoji} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.primaryContainer, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 16 }}>{item.emoji}</Text>
                </View>
                <View style={{ flex: 1, paddingTop: 2 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurface }}>{t(`create.introModes.${item.key}.label`, item.label)}</Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant, lineHeight: 18, marginTop: 1 }}>{t(`create.introModes.${item.key}.sub`, item.sub)}</Text>
                </View>
              </View>
            ))}

            <View style={{ height: 1, backgroundColor: Colors.outlineVariant + '50' }} />

            {/* Conseil */}
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: C.primaryContainer, borderRadius: 12, padding: 12 }}>
              <Text style={{ fontSize: 18, marginTop: 1 }}>💡</Text>
              <Text style={{ flex: 1, fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurface, lineHeight: 20 }}>
                {t('create.introTip')}
              </Text>
            </View>
          </View>
        )}

        {/* ── Carte contact enrichie ─────────────────────── */}
        {contactId && firstNameInput && (() => {
          const bday = contactFromParam?.birthday ?? null;
          const nday = contactFromParam?.name_day ?? null;
          const displayAge = bday && !bday.startsWith('0000-') ? getAge(bday) : (age ?? null);
          const MONTHS = ['jan.', 'fév.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sep.', 'oct.', 'nov.', 'déc.'];

          const fmtMmDd = (mmdd: string) => {
            const [mm, dd] = mmdd.split('-');
            return `${parseInt(dd)} ${MONTHS[parseInt(mm) - 1]}`;
          };

          const daysUntilMmDd = (mmdd: string): number => {
            const today = new Date();
            const [mm, dd] = mmdd.split('-').map(Number);
            let next = new Date(today.getFullYear(), mm - 1, dd);
            if (next < today) next = new Date(today.getFullYear() + 1, mm - 1, dd);
            return Math.round((next.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86400000);
          };

          const bdayMmDd = bday && !bday.startsWith('0000-') ? bday.slice(5) : bday?.startsWith('0000-') ? bday.slice(6) : null;
          const ndayMmDd = nday ?? null;
          const bdayDays = bdayMmDd ? daysUntilMmDd(bdayMmDd) : null;
          const ndayDays = ndayMmDd ? daysUntilMmDd(ndayMmDd) : null;
          const isUrgentEvent = (bdayDays !== null && bdayDays <= 7) || (ndayDays !== null && ndayDays <= 7);

          const initials = [firstNameInput, lastNameInput]
            .filter(Boolean)
            .map((w) => w[0]?.toUpperCase() ?? '')
            .join('');

          const relLabel = RELATION_LABELS[relation] ?? relation;

          return (
            <View style={{ backgroundColor: C.primaryContainer, borderRadius: 16, borderWidth: 1.5, borderColor: C.primary + '30', padding: 14, gap: 10 }}>
              {/* Ligne principale */}
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                {/* Avatar initiales */}
                <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 18, color: '#fff' }}>{initials}</Text>
                </View>
                {/* Infos */}
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: Colors.onSurface }}>
                    {[firstNameInput, lastNameInput].filter(Boolean).join(' ')}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {relLabel ? (
                      <View style={{ backgroundColor: C.primary + '20', borderRadius: Radii.full, paddingHorizontal: 8, paddingVertical: 2 }}>
                        <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, color: C.primary }}>{relLabel}</Text>
                      </View>
                    ) : null}
                    {displayAge !== null && displayAge >= 0 ? (
                      <View style={{ backgroundColor: '#FEF3C7', borderRadius: Radii.full, paddingHorizontal: 8, paddingVertical: 2 }}>
                        <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, color: '#92400E' }}>{displayAge} ans</Text>
                      </View>
                    ) : null}
                  </View>
                  {bdayMmDd ? (
                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant }}>
                      🎂 {bday && !bday.startsWith('0000-')
                        ? `Né·e le ${fmtMmDd(bday.slice(5))}${bday.length >= 4 ? ` ${bday.slice(0, 4)}` : ''}`
                        : `Né·e le ${fmtMmDd(bdayMmDd)}`}
                    </Text>
                  ) : null}
                  {ndayMmDd ? (
                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant }}>
                      🌸 Fête le {fmtMmDd(ndayMmDd)}
                      {ndayDays !== null ? (ndayDays === 0 ? ' · aujourd\'hui !' : ndayDays === 1 ? ' · demain !' : ndayDays <= 7 ? ` · dans ${ndayDays}j 🔥` : '') : ''}
                    </Text>
                  ) : null}
                </View>
              </View>

              {/* Alerte événement urgent */}
              {isUrgentEvent && (
                <View style={{ backgroundColor: C.primary, borderRadius: 10, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 18 }}>{bdayDays !== null && bdayDays <= 7 ? '🎂' : '🌸'}</Text>
                  <Text style={{ flex: 1, fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#fff' }}>
                    {bdayDays !== null && bdayDays <= 7
                      ? bdayDays === 0 ? `Anniversaire de ${firstNameInput} aujourd'hui ! 🎉`
                        : bdayDays === 1 ? `Anniversaire de ${firstNameInput} demain ! 🔥`
                        : `Anniversaire de ${firstNameInput} dans ${bdayDays} jours 🔥`
                      : ndayDays === 0 ? `Fête de ${firstNameInput} aujourd'hui ! 🌸`
                        : ndayDays === 1 ? `Fête de ${firstNameInput} demain ! 🌸`
                        : `Fête de ${firstNameInput} dans ${ndayDays} jours 🌸`}
                  </Text>
                </View>
              )}

              {/* Animaux de compagnie */}
              {contactPets.length > 0 && (
                <View style={{ gap: 4 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, color: Colors.onSurfaceVariant }}>
                    {contactPets.length === 1 ? 'Son animal :' : 'Ses animaux :'}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {contactPets.map((pet) => {
                      const PET_EMOJIS: Record<string, string> = { chien: '🐶', chat: '🐱', lapin: '🐰', oiseau: '🐦', cheval: '🐴', hamster: '🐹', perroquet: '🦜', cochon_d_inde: '🐾', souris: '🐭', poisson: '🐠', tortue: '🐢', autre: '🐾' };
                      const pEmoji = PET_EMOJIS[(pet as any).pet_type ?? ''] ?? '🐾';
                      return (
                        <TouchableOpacity
                          key={pet.id}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.primary + '15', borderRadius: Radii.full, paddingHorizontal: 10, paddingVertical: 4 }}
                          onPress={() => router.push({ pathname: '/(app)/contact/[id]', params: { id: pet.id } } as never)}
                          activeOpacity={0.75}
                        >
                          <Text style={{ fontSize: 14 }}>{pEmoji}</Text>
                          <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, color: C.primary }}>{pet.name}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Lien fiche */}
              <TouchableOpacity
                onPress={() => router.push({ pathname: '/(app)/contact/[id]', params: { id: contactId } } as never)}
                activeOpacity={0.7}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}
              >
                <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.xs, color: C.primary }}>👤 Voir la fiche complète</Text>
                <Text style={{ fontSize: 14, color: C.primary }}>›</Text>
              </TouchableOpacity>
            </View>
          );
        })()}


        {/* ── Destinataire — masqué si contact déjà sélectionné ── */}
        {!contactId && <SectionLabel text={t('create.sectionRecipient')} large />}
        {!contactId && relation !== 'pet' && (
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.sm, color: Colors.onSurfaceVariant, alignSelf: 'center', marginRight: 4 }}>{t('create.civiliteLabel')}</Text>
            {(['M.', 'Mme'] as const).map((civ) => (
              <TouchableOpacity
                key={civ}
                onPress={() => setManualCivilite(civ === manualCivilite ? null : civ)}
                activeOpacity={0.8}
                style={{ paddingVertical: 6, paddingHorizontal: 16, borderRadius: Radii.full, borderWidth: 1.5, borderColor: manualCivilite === civ ? C.primary : Colors.outlineVariant, backgroundColor: manualCivilite === civ ? C.primaryContainer : Colors.white }}
              >
                <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: manualCivilite === civ ? C.primary : Colors.onSurfaceVariant }}>{civ}</Text>
              </TouchableOpacity>
            ))}
            {!manualCivilite && (
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: '#F59E0B', alignSelf: 'center' }}>{t('create.civiliteWarning')}</Text>
            )}
          </View>
        )}
        <View style={contactId ? { display: 'none' } : styles.nameRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.nameFieldLabel}>{t('create.firstNameLabel')}</Text>
            <TextInput
              style={styles.input}
              value={firstNameInput}
              onChangeText={handleFirstNameChange}
              placeholder={firstNamePlaceholder[occasion]}
              placeholderTextColor={Colors.outlineVariant}
              autoCapitalize="words"
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.nameFieldLabel}>{t('create.lastNameLabel')}</Text>
            <TextInput
              style={styles.input}
              value={lastNameInput}
              onChangeText={(v) => handleLastNameChange(v.toUpperCase())}
              placeholder={t('create.lastNamePlaceholder')}
              placeholderTextColor={Colors.outlineVariant}
              autoCapitalize="characters"
            />
          </View>
          <View style={{ paddingTop: 22 }}>
            <TouchableOpacity style={styles.contactPickerBtn} onPress={() => setShowContactPicker(!showContactPicker)}>
              <Text style={styles.contactPickerIcon}>👥</Text>
            </TouchableOpacity>
          </View>
        </View>
        {showContactPicker && contacts.length > 0 && (
          <View style={styles.contactDropdown}>
            <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
              {contacts.map((c) => (
                <TouchableOpacity key={c.id} style={styles.contactRow} onPress={() => handleContactSelect(c.id, c.name, c.relation)}>
                  <Text style={styles.contactRowName}>{c.name}</Text>
                  <Text style={styles.contactRowRelation}>{getRelationLabel(c as any, contacts as any[])}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}


        {/* ── Hint animaux ─────────────────────────────── */}
        {relation === 'pet' && (
          <View style={styles.petHintBanner}>
            <Text style={styles.petHintTitle}>🐾 Mode animal activé !</Text>
            <Text style={styles.petHintText}>
              {'L\'IA va créer un message célébrant ton animal.\n💌 Tu veux que ce soit lui qui "écrive" à son humain ? Précise-le dans le champ mémoires ci-dessous.'}
            </Text>
          </View>
        )}
        {!relation && !contactId && (
          <View style={styles.petHintBanner}>
            <Text style={styles.petHintTitle}>🐾 Pour ton animal ?</Text>
            <Text style={styles.petHintText}>
              {'Sélectionne-le via 👥 ou va dans l\'onglet Animaux — l\'IA s\'adapte à sa personnalité et peut même écrire de sa part !'}
            </Text>
          </View>
        )}

        {/* ── Bannière : un enfant écrit à ce contact ── */}
        {childFromName && (
          <View style={{ backgroundColor: '#FDF4FF', borderRadius: 12, borderWidth: 1.5, borderColor: '#9333EA40', padding: 12, gap: 2, marginBottom: 4 }}>
            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: '#7C3AED' }}>
              {t('create.childFromBannerTitle', { child: childFromName })}{childFromAge !== null ? ` (${childFromAge})` : ''}
            </Text>
            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: '#6D28D9' }}>
              {t('create.childFromBannerBody', { child: childFromName, name: firstNameInput || t('create.thisContact') })}
            </Text>
          </View>
        )}

        {/* ── Bannière enfant → parent ─────────────────── */}
        {childFromName && (
          <View style={{ marginTop: Spacing[5], backgroundColor: '#F3E8FF', borderRadius: 18, borderWidth: 3, borderColor: '#7C3AED', padding: 16, gap: 12, shadowColor: '#7C3AED', shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={{ fontSize: 34 }}>💌</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 19, color: '#5B21B6', lineHeight: 24 }}>
                  De la part de {childFromName}{childFromAge !== null ? ` (${childFromAge} an${childFromAge > 1 ? 's' : ''})` : ''}
                </Text>
                <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 14, color: '#6D28D9', marginTop: 3, lineHeight: 20 }}>
                  {childFromName} écrit à {firstNameInput || 'ce contact'} — pour quelle occasion ?
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {([
                { value: 'birthday', emoji: '🎂', label: 'Anniversaire' },
                { value: 'nameday',  emoji: '🎉', label: 'Fête' },
                ...(!childToOther && contacts.find((c) => c.id === effectiveContactId)?.civilite !== 'M.' ? [{ value: 'mothersday', emoji: '👩', label: 'Fête des Mères' }] : []),
                ...(!childToOther && contacts.find((c) => c.id === effectiveContactId)?.civilite !== 'Mme' ? [{ value: 'fathersday', emoji: '👨', label: 'Fête des Pères' }] : []),
              ] as { value: Occasion; emoji: string; label: string }[]).map((o) => (
                <TouchableOpacity
                  key={o.value}
                  style={{ flexGrow: 1, flexBasis: '45%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 10, borderRadius: 10, borderWidth: 1.5, borderColor: occasion === o.value ? '#7C3AED' : '#9333EA30', backgroundColor: occasion === o.value ? '#7C3AED' : '#F5F3FF' }}
                  onPress={() => { setOccasion(o.value); setExtras({ childFromName: childFromName ?? undefined, childFromAge: childFromAge ?? undefined, childParentName: childParentNameParam || undefined, childGender: childGenderParam || undefined }); }}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: 16 }}>{o.emoji}</Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: occasion === o.value ? '#fff' : '#7C3AED' }}>{t(`create.occasions.${o.value}`, o.label)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* ── Sélection du mode ──────────────────────────────────────────── */}
        <SectionLabel text={firstNameInput ? `Comment veux-tu écrire à ${firstNameInput} ?` : 'Comment veux-tu envoyer ton message ?'} large />

        {/* Tous les modes d'écriture dans un seul ensemble (les modes complets portent un badge) */}
        <View style={{ marginTop: 12, backgroundColor: '#FFFFFF', borderRadius: Radii.xl, borderWidth: 3, borderColor: '#7C3AED', padding: Spacing[3] }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
            {([
              { emoji: '✏️', label: t('home.tileManual'), image: MODE_IMAGES.tileManual, full: false, disabled: isCreatingManual, go: handleWriteManually },
              { emoji: '📋', label: t('home.tileTemplate'), image: MODE_IMAGES.tileTemplate, full: false, disabled: false, go: () => { setBirthdayCategory(null); setBirthdaySubGroupId(null); setStep(childFromName ? 'template-from-child' : 'template-occasion'); } },
              { emoji: '😎', image: MODE_IMAGES.tileYouth, label: t('home.tileYouth'), full: false, disabled: false, go: () => router.push({ pathname: '/(app)/mode-jeune', params: { preselectedContactId: effectiveContactId ?? '' } } as never) },
              { emoji: '✨', label: t('home.tileAi'), image: MODE_IMAGES.tileAi, full: false, disabled: false, go: () => { setTtsMode(false); setWriteMode('ai'); setStep('ai-guide'); } },
              { emoji: '🎙️', label: t('home.tileVoice'), image: MODE_IMAGES.tileVoice, full: true, disabled: false, go: () => { setTtsMode(true); setWriteMode('ai'); setStep('ai-guide'); } },
              { emoji: '🎊', label: t('home.tileFestive'), image: MODE_IMAGES.tileFestive, full: false, disabled: false, go: () => router.push({ pathname: '/(app)/cards', params: { ...(contactId ? { contactId, contactName } : {}) } } as never) },
              { emoji: '📸', label: t('home.tilePhoto'), image: MODE_IMAGES.tilePhoto, full: true, disabled: false, go: () => router.push({ pathname: '/(app)/photo-card', params: { ...(effectiveContactId ? { contactId: effectiveContactId } : {}) } } as never) },
              { emoji: '🔐', label: t('home.tileMorse'), image: MODE_IMAGES.tileMorse, full: false, disabled: false, go: () => router.push({ pathname: '/(app)/cards', params: { morse: '1', ...(contactId ? { contactId, contactName } : {}) } } as never) },
              { emoji: '🎈', label: t('home.tileUnbirthday'), image: MODE_IMAGES.tileUnbirthday, full: false, disabled: false, go: () => router.push({ pathname: '/(app)/unbirthday', params: { contactId: effectiveContactId ?? '' } } as never) },
              { emoji: '🎨', label: t('home.tileAiCard'), image: MODE_IMAGES.tileAiCard, full: true, disabled: false, go: () => router.push('/(app)/cards/ai-create' as never) },
            ]).map((tile) => (
              <TouchableOpacity key={tile.label} onPress={tile.go} disabled={tile.disabled} activeOpacity={0.85}
                style={{ width: '48%', minHeight: 84, backgroundColor: tile.full ? '#7C3AED18' : '#05966918', borderRadius: Radii.lg, borderWidth: 2, borderColor: tile.full ? '#7C3AED' : '#059669', padding: 10, alignItems: 'center', justifyContent: 'center', gap: 4, opacity: tile.disabled ? 0.5 : 1 }}>
                {(tile as any).image
                  ? <Image source={(tile as any).image} style={{ width: '100%', height: 84, borderRadius: Radii.md }} resizeMode="cover" />
                  : <Text style={{ fontSize: 26 }}>{tile.emoji}</Text>}
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#1F1147', textAlign: 'center' }}>{tile.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Option animaux — après les modes, séparée clairement ── */}
        {myPets.length > 0 && contactId && relation !== 'pet' && !childFromName && (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 8 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: Colors.surfaceContainerHighest }} />
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant }}>{t('create.orSeparatorCaps')}</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: Colors.surfaceContainerHighest }} />
            </View>
            <View style={{ borderRadius: Radii.xl, overflow: 'hidden', marginBottom: Spacing[3], backgroundColor: '#064E3B' }}>
              {/* Hero */}
              <View style={{ padding: 20, alignItems: 'center' as const, gap: 8 }}>
                <Text style={{ fontSize: 52 }}>
                  {myPets.length === 1 ? (({ chien: '🐶', chat: '🐱', lapin: '🐰', oiseau: '🐦', cheval: '🐴', hamster: '🐹', perroquet: '🦜', cochon_d_inde: '🐾', souris: '🐭', poisson: '🐠', tortue: '🐢', autre: '🐾' } as Record<string,string>)[myPets[0].pet_type ?? ''] ?? '🐾') : '🐾'}
                </Text>
                <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#fff', textAlign: 'center' as const, lineHeight: 24 }}>
                  {myPets.length === 1
                    ? t('create.petTileTitleOne', { name: myPets[0].name, who: ((pt: string, f: boolean) => (f ? t(`create.petOwn_${pt}F`, { defaultValue: t(`create.petOwn_${pt}`, { defaultValue: t('create.petOwn_autre') }) }) : t(`create.petOwn_${pt}`, { defaultValue: t('create.petOwn_autre') })))(((myPets[0] as any).pet_type ?? 'autre') as string, (myPets[0] as any).pet_gender === 'female') })
                    : t('create.petTileTitleMany')}
                </Text>
                <View style={{ width: 40, height: 2, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2 }} />
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.80)', textAlign: 'center' as const, lineHeight: 20 }}>
                  {'Jalousie, tendresse, réclamation de croquettes… L\'IA rédige un message comme si c\'était vraiment lui. Hilarant et attendrissant ! 💛'}
                </Text>
              </View>

              {/* Boutons */}
              <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 8 }}>
                <TouchableOpacity
                  style={{ borderRadius: Radii.full, backgroundColor: '#34D399', paddingVertical: 12, alignItems: 'center' as const }}
                  activeOpacity={0.85}
                  onPress={() => {
                    const pet = myPets[0];
                    if (myPets.length === 1) {
                      router.push({ pathname: '/(app)/animal-message', params: { petId: pet.id, petName: pet.name, petType: pet.pet_type ?? 'autre', breed: (pet as any).breed ?? '', petGender: pet.pet_gender ?? '', direction: 'from_to_third', ownerName: useAuthStore.getState().profile?.full_name ?? '', ownerId: '', thirdName: contactName, thirdId: contactId, personalityTags: JSON.stringify(pet.personality_tags ?? []) } } as never);
                    } else {
                      setPetPickerFreeThird(false);
                      setPetPickerDirection('from_to_third' as any);
                    }
                  }}
                >
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#064E3B' }}>
                    {t('create.petWritesTo', { name: firstNameInput || t('create.thisContact') })}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{ borderRadius: Radii.full, backgroundColor: 'rgba(255,255,255,0.15)', paddingVertical: 12, alignItems: 'center' as const, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' }}
                  activeOpacity={0.85}
                  onPress={() => {
                    const pet = myPets[0];
                    if (myPets.length === 1) {
                      router.push({ pathname: '/(app)/animal-message', params: { petId: pet.id, petName: pet.name, petType: pet.pet_type ?? 'autre', breed: (pet as any).breed ?? '', petGender: pet.pet_gender ?? '', direction: 'from_to_third', ownerName: useAuthStore.getState().profile?.full_name ?? '', ownerId: '', thirdName: '', thirdId: '', personalityTags: JSON.stringify(pet.personality_tags ?? []) } } as never);
                    } else {
                      setPetPickerFreeThird(true);
                      setPetPickerDirection('from_to_third' as any);
                    }
                  }}
                >
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#fff' }}>
                    {t('create.petWritesToSomeoneElse')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        {/* ── Carte animal de Sophie ── */}
        {effectiveContactId && relation !== 'pet' && contactPets.length > 0 && !childFromName && (
          <View style={{ borderRadius: Radii.xl, overflow: 'hidden', marginTop: Spacing[3], marginBottom: Spacing[3], backgroundColor: '#064E3B' }}>
            {/* Hero */}
            <View style={{ padding: 20, alignItems: 'center' as const, gap: 8 }}>
              <Text style={{ fontSize: 52 }}>
                {contactPets.length === 1 ? (({ chien: '🐶', chat: '🐱', lapin: '🐰', oiseau: '🐦', cheval: '🐴', hamster: '🐹', perroquet: '🦜', cochon_d_inde: '🐾', souris: '🐭', poisson: '🐠', tortue: '🐢', autre: '🐾' } as Record<string,string>)[(contactPets[0] as any).pet_type ?? ''] ?? '🐾') : '🐾'}
              </Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#fff', textAlign: 'center' as const, lineHeight: 24 }}>
                {contactPets.length === 1
                  ? `Et si ${contactPets[0].name}, un animal de ${firstNameInput || 'ce contact'}, lui écrivait ?`
                  : `Et si un animal de ${firstNameInput || 'ce contact'} lui écrivait ?`}
              </Text>
              <View style={{ width: 40, height: 2, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2 }} />
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.80)', textAlign: 'center' as const, lineHeight: 20 }}>
                {'Jalousie, tendresse, réclamation de croquettes… L\'IA rédige un message comme si c\'était vraiment lui. Hilarant et attendrissant ! 💛'}
              </Text>
            </View>

            {/* Bouton */}
            <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 8 }}>
              <TouchableOpacity
                style={{ borderRadius: Radii.full, backgroundColor: '#34D399', paddingVertical: 12, alignItems: 'center' as const }}
                activeOpacity={0.85}
                onPress={() => {
                  if (contactPets.length === 1) {
                    const p = contactPets[0];
                    router.push({ pathname: '/(app)/animal-message', params: { petId: p.id, petName: p.name, petType: (p as any).pet_type ?? 'autre', breed: (p as any).breed ?? '', petGender: (p as any).pet_gender ?? '', direction: 'from', ownerName: firstNameInput.trim() || contactName, ownerId: contactId ?? '', personalityTags: JSON.stringify((p as any).personality_tags ?? []) } } as never);
                  } else {
                    setPetPickerDirection('from');
                  }
                }}
              >
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#064E3B' }}>
                  {contactPets.length === 1 ? `🐾 ${contactPets[0].name} écrit à ${firstNameInput || 'ce contact'}` : `🐾 Un animal de ${firstNameInput || 'ce contact'} lui écrit`}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ── Carte enfants de Sophie ── */}
        {effectiveContactId && relation !== 'pet' && relation !== 'child_of' && !childFromName && hereChildren.length > 0 && (
          <View style={{ borderRadius: Radii.xl, overflow: 'hidden', marginTop: Spacing[3], marginBottom: Spacing[3], backgroundColor: '#7C2D12' }}>
            <View style={{ padding: 20, alignItems: 'center' as const, gap: 8 }}>
              <Text style={{ fontSize: 52 }}>🧒</Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#fff', textAlign: 'center' as const, lineHeight: 24 }}>
                {hereChildren.length === 1
                  ? t('create.childTileTitleOne', { name: extractFirstName(hereChildren[0].name ?? ''), who: t((hereChildren[0] as any).child_gender === 'male' ? 'create.childOwnMale' : (hereChildren[0] as any).child_gender === 'female' ? 'create.childOwnFemale' : 'create.childOwnNeutral') })
                  : t('create.childTileTitle')}
              </Text>
              <View style={{ width: 40, height: 2, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2 }} />
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md, color: 'rgba(255,255,255,0.80)', textAlign: 'center' as const, lineHeight: 22 }}>
                {t('create.childTileBody')}
              </Text>
            </View>
            <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
              <TouchableOpacity
                style={{ borderRadius: Radii.full, backgroundColor: '#FDBA74', paddingVertical: 12, paddingHorizontal: 12, alignItems: 'center' as const }}
                activeOpacity={0.85}
                onPress={startChildToHere}
              >
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#7C2D12', textAlign: 'center' as const }}>
                  {hereChildren.length === 1
                    ? ((txt: string) => txt.charAt(0).toUpperCase() + txt.slice(1))(t('create.childTileBtnOne', { who: t((hereChildren[0] as any).child_gender === 'male' ? 'create.childOwnMale' : (hereChildren[0] as any).child_gender === 'female' ? 'create.childOwnFemale' : 'create.childOwnNeutral'), name: extractFirstName(hereChildren[0].name ?? ''), to: firstNameInput || '…' }))
                    : t('create.childTileBtn', { name: firstNameInput || '…' })}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ── Champs IA uniquement ──────────────────────── */}
        {writeMode === 'ai' && <>

        {/* ── Bannière contexte enfant ─────────────────── */}
        {childName && (
          <View style={{ backgroundColor: C.primaryContainer, borderRadius: 12, borderWidth: 1.5, borderColor: C.primary + '40', padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ fontSize: 22 }}>{occasionParam === 'nameday' ? '🎉' : '🎂'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 14, color: C.primary }}>
                {occasionParam === 'nameday' ? `Fête de ${childName}` : `Anniversaire de ${childName}`}
                {childAge !== null ? ` (${childAge} an${childAge > 1 ? 's' : ''})` : ''}
              </Text>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: '#0369A1', marginTop: 2 }}>
                Le message sera envoyé à {firstNameInput || 'ce contact'} pour l'occasion 💛
              </Text>
            </View>
          </View>
        )}

        {/* ── Occasion ─────────────────────────────────── */}
        {!childName && !childFromName && <SectionLabel text={firstNameInput ? t('create.forWhatOccasionNamed', { name: firstNameInput }) : t('create.sectionOccasion')} large />}
        {/* Grille 2 colonnes — ExtraFields s'insère inline après la rangée sélectionnée */}
        {!childName && !childFromName && (() => {
          const NON_ANNIVERSAIRE_TILE = { value: '__non_anniversaire__' as const, label: 'Non-Anniversaire', emoji: '🎉', color: '#DB2777' };
          const tiles: (typeof OCCASIONS[number] | typeof NON_ANNIVERSAIRE_TILE)[] = [...OCCASIONS];
          tiles.splice(1, 0, NON_ANNIVERSAIRE_TILE);
          const rows: (typeof tiles)[] = [];
          for (let i = 0; i < tiles.length; i += 2) rows.push(tiles.slice(i, i + 2));
          return rows.map((row, rowIdx) => {
            const rowSelected = row.some((o) => o.value === occasion);
            return (
              <React.Fragment key={rowIdx}>
                <View style={styles.occasionRow}>
                  {row.map((o) => (
                    <TouchableOpacity
                      key={o.value}
                      style={[styles.occasionBtn, occasion === o.value && { backgroundColor: o.color + '20', borderColor: o.color }]}
                      onPress={() => o.value === '__non_anniversaire__' ? router.push({ pathname: '/(app)/unbirthday', params: { contactId: effectiveContactId ?? '' } } as never) : setOccasion(o.value)}
                    >
                      <Text style={styles.occasionEmoji}>{o.emoji}</Text>
                      <Text style={[styles.occasionLabel, occasion === o.value && { color: o.color, fontFamily: 'BeVietnamPro_700Bold' }]} numberOfLines={1}>
                        {t(`create.occasions.${o.value}`, o.label)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                  {row.length === 1 && <View style={styles.occasionBtn} />}
                </View>
                {rowSelected && isSupportOccasion(occasion) && (
                  <View style={styles.supportBanner}>
                    <Text style={styles.supportBannerText}>
                      {t('create.supportBannerText')}
                    </Text>
                  </View>
                )}
                {rowSelected && OCCASIONS_WITH_EXTRAS.has(occasion) && (
                  <ExtraFields color={selectedOccasion?.color ?? '#607D8B'} />
                )}
              </React.Fragment>
            );
          });
        })()}

        {/* ── Relation ─────────────────────────────────── */}
        <SectionLabel text={t('create.sectionRelation')} large />
        <View style={styles.chipRow}>
          {RELATIONS.map((r) => (
            <TouchableOpacity
              key={r.value}
              style={[styles.chip, relation === r.value && styles.chipActive]}
              onPress={() => setContact(contactId, combinedName(firstNameInput, lastNameInput), r.value)}
            >
              <Text style={styles.chipEmoji}>{r.emoji}</Text>
              <Text style={[styles.chipLabel, relation === r.value && styles.chipLabelActive]}>{t(`create.relations.${r.value}`, r.label)}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Sous-relation famille ─────────────────────── */}
        {relation === 'family' && (
          <View style={styles.familySubBox}>
            <Text style={styles.familySubTitle}>{t('create.familySubTitle')}</Text>
            <View style={styles.chipRow}>
              {['Frère', 'Sœur', 'Père', 'Mère', 'Grand-père', 'Grand-mère', 'Oncle', 'Tante', 'Cousin', 'Cousine', 'Fils', 'Fille', 'Belle-fille', 'Gendre'].map((sub) => (
                <TouchableOpacity
                  key={sub}
                  style={[styles.chip, familySubRelation === sub.toLowerCase() && styles.chipActive]}
                  onPress={() => setFamilySubRelation(familySubRelation === sub.toLowerCase() ? '' : sub.toLowerCase())}
                >
                  <Text style={[styles.chipLabel, familySubRelation === sub.toLowerCase() && styles.chipLabelActive]}>{sub}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={[styles.input, { marginTop: 8 }]}
              value={familySubRelation}
              onChangeText={setFamilySubRelation}
              placeholder={t('create.familySubPlaceholder')}
              placeholderTextColor={Colors.outlineVariant}
              autoCapitalize="none"
            />
          </View>
        )}

        {/* ── Animal domestique ────────────────────────── */}
        <View style={styles.familySubBox}>
          <Text style={styles.familySubTitle}>{t('create.hasPetTitle')}</Text>
          <View style={styles.chipRow}>
            <TouchableOpacity
              style={[styles.chip, hasPet && styles.chipActive]}
              onPress={() => { setHasPet(!hasPet); if (hasPet) setPetSubRelation(''); }}
            >
              <Text style={[styles.chipLabel, hasPet && styles.chipLabelActive]}>{t('create.hasPetYes')}</Text>
            </TouchableOpacity>
          </View>
          {hasPet && (
            <View style={[styles.chipRow, { marginTop: 8 }]}>
              {[{ label: '🐶 Chien', value: 'chien' }, { label: '🐱 Chat', value: 'chat' }, { label: '🐾 Autre', value: 'autre' }].map((sub) => (
                <TouchableOpacity
                  key={sub.value}
                  style={[styles.chip, petSubRelation === sub.value && styles.chipActive]}
                  onPress={() => setPetSubRelation(petSubRelation === sub.value ? '' : sub.value)}
                >
                  <Text style={[styles.chipLabel, petSubRelation === sub.value && styles.chipLabelActive]}>{t(`create.petSubTypes.${sub.value}`, sub.label)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* ── Âge (si pertinent) ───────────────────────── */}
        {hasAge(occasion) && (
          <>
            <SectionLabel text={t('create.sectionAge')} />
            <TextInput
              style={styles.input}
              value={ageInput}
              onChangeText={handleAgeChange}
              placeholder={t('create.agePlaceholder')}
              placeholderTextColor={Colors.outlineVariant}
              keyboardType="number-pad"
            />
          </>
        )}

        {/* ── Personnalité (si pertinent) ───────────────── */}
        {hasPersonality(occasion) && relation !== 'pet' && (
          <>
            <SectionLabel text={t('create.sectionPersonality')} large />
            <View style={styles.chipRow}>
              {PERSONALITY_TAGS.map((tag) => (
                <TouchableOpacity
                  key={tag.value}
                  style={[styles.chip, personalityTags.includes(tag.value) && styles.chipActive]}
                  onPress={() => togglePersonalityTag(tag.value)}
                >
                  <Text style={[styles.chipLabel, personalityTags.includes(tag.value) && styles.chipLabelActive]}>{t(`create.personality_tags.${tag.value}`, tag.label)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* ── Personnalité animal ───────────────────────── */}
        {hasPersonality(occasion) && relation === 'pet' && petSubRelation === 'chien' && (
          <>
            <SectionLabel text={t('create.dogTypeTitle')} large />
            <View style={styles.chipRow}>
              {DOG_TAGS.map((tag) => (
                <TouchableOpacity
                  key={tag.value}
                  style={[styles.chip, petPersonalityTags.includes(tag.value) && styles.chipActive]}
                  onPress={() => togglePetPersonalityTag(tag.value)}
                >
                  <Text style={styles.chipEmoji}>{tag.emoji}</Text>
                  <Text style={[styles.chipLabel, petPersonalityTags.includes(tag.value) && styles.chipLabelActive]}>{t(`create.dog_tags.${tag.value}`, tag.label)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {hasPersonality(occasion) && relation === 'pet' && petSubRelation === 'chat' && (
          <>
            <SectionLabel text={t('create.catTypeTitle')} large />
            <View style={styles.chipRow}>
              {CAT_TAGS.map((tag) => (
                <TouchableOpacity
                  key={tag.value}
                  style={[styles.chip, petPersonalityTags.includes(tag.value) && styles.chipActive]}
                  onPress={() => togglePetPersonalityTag(tag.value)}
                >
                  <Text style={styles.chipEmoji}>{tag.emoji}</Text>
                  <Text style={[styles.chipLabel, petPersonalityTags.includes(tag.value) && styles.chipLabelActive]}>{t(`create.cat_tags.${tag.value}`, tag.label)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* ── Souvenirs / contexte ──────────────────────── */}
        <SectionLabel text={t('create.sectionMemory')} large />
        <TextInput
          style={[styles.input, styles.textArea]}
          value={memories}
          onChangeText={setMemories}
          placeholder={t('create.memoryPlaceholder')}
          placeholderTextColor={Colors.outlineVariant}
          multiline
          numberOfLines={3}
        />

        {/* ── Tonalité ─────────────────────────────────── */}
        <SectionLabel text={t('create.sectionTone')} large />
        <View style={styles.toneGrid}>
          {availableTones.map((ton) => (
            <TouchableOpacity
              key={ton.value}
              style={[styles.toneBtn, tone === ton.value && styles.toneBtnActive]}
              onPress={() => setTone(ton.value)}
            >
              <Text style={styles.toneEmoji}>{ton.emoji}</Text>
              <Text style={[styles.toneLabel, tone === ton.value && styles.toneLabelActive]}>{t(`create.tones.${ton.value}`, ton.label)}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Tutoiement / vouvoiement ─────────────────── */}
        {relation !== 'pet' && (
          <>
            <SectionLabel text={t('create.sectionFormality')} large />
            <View style={styles.toneGrid}>
              {([
                { value: 'tu' as const, emoji: '🤝', tKey: 'create.formalityTu' },
                { value: 'vous' as const, emoji: '🎩', tKey: 'create.formalityVous' },
              ]).map((f) => (
                <TouchableOpacity
                  key={f.value}
                  style={[styles.toneBtn, formality === f.value && styles.toneBtnActive]}
                  onPress={() => setFormality(f.value)}
                >
                  <Text style={styles.toneEmoji}>{f.emoji}</Text>
                  <Text style={[styles.toneLabel, formality === f.value && styles.toneLabelActive]}>{t(f.tKey)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* ── Format ───────────────────────────────────── */}
        <SectionLabel text={t('create.sectionFormat')} large />
        <View style={styles.toneGrid}>
          {availableFormats.map((f) => (
            <TouchableOpacity
              key={f.value}
              style={[styles.toneBtn, format === f.value && styles.toneBtnActive]}
              onPress={() => setFormat(f.value)}
            >
              <Text style={styles.toneEmoji}>{f.emoji}</Text>
              <Text style={[styles.toneLabel, format === f.value && styles.toneLabelActive]}>{t(`create.formats.${f.value}`, f.label)}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Voix (chanson uniquement) ────────────────── */}
        {format === 'song' && (
          <>
            <SectionLabel text={t('create.sectionSongVoice')} large />
            <View style={styles.toneGrid}>
              {([
                { value: 'female', tKey: 'create.voiceFemale', emoji: '👩' },
                { value: 'male',   tKey: 'create.voiceMale', emoji: '👨' },
                { value: 'mixed',  tKey: 'create.voiceMixed', emoji: '🎤' },
              ] as const).map((v) => (
                <TouchableOpacity
                  key={v.value}
                  style={[styles.toneBtn, musicVoice === v.value && styles.toneBtnActive]}
                  onPress={() => setMusicVoice(v.value)}
                >
                  <Text style={styles.toneEmoji}>{v.emoji}</Text>
                  <Text style={[styles.toneLabel, musicVoice === v.value && styles.toneLabelActive]}>{t(v.tKey)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* ── Mode "J'ai oublié" (si pertinent) ───────── */}
        {hasLateMode(occasion) && (
          <View style={{ gap: 10 }}>
            <View style={styles.lateRow}>
              <View>
                <Text style={styles.lateTitle}>{t('create.lateTitle')}</Text>
                <Text style={styles.lateSub}>{t('create.lateSub')}</Text>
              </View>
              <Switch
                value={lateMode}
                onValueChange={setLateMode}
                trackColor={{ false: Colors.surfaceContainerHighest, true: Colors.primaryContainer }}
                thumbColor={lateMode ? Colors.primary : Colors.outlineVariant}
              />
            </View>
            {lateMode && (
              <View style={{ backgroundColor: '#FFFBEB', borderRadius: Radii.lg, padding: 14, borderWidth: 1, borderColor: '#FDE68A', gap: 6 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.xs, color: '#92400E' }}>
                  {t('create.lateExampleLabel')}
                </Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#78350F', lineHeight: 20, fontStyle: 'italic' }}>
                  {occasion === 'birthday' ? t('create.lateExampleBirthday') : t('create.lateExampleOther')}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ── Langue du message ────────────────────────── */}
        <SectionLabel text={t('create.sectionLanguage')} />

        {/* Bulle explicative */}
        <View style={styles.langBubble}>
          <Text style={styles.langBubbleEmoji}>🌍</Text>
          <Text style={styles.langBubbleText}>
            {'Envoyer un message dans la langue de ton proche, c\'est une petite attention qui fait souvent toute la différence 💛 L\'IA le rédige directement dans la langue choisie.'}
          </Text>
        </View>

        {/* Suggestion dynamique si le contact a une langue préférée non sélectionnée */}
        {contactFromParam?.preferred_language && contactFromParam.preferred_language !== messageLanguage && (() => {
          const lang = MESSAGE_LANGUAGES.find((l) => l.code === contactFromParam.preferred_language);
          if (!lang) return null;
          return (
            <TouchableOpacity
              style={styles.langSuggestBubble}
              onPress={() => setMessageLanguage(contactFromParam.preferred_language as import('../../../src/types/models').AppLanguage)}
              activeOpacity={0.85}
            >
              <Text style={styles.langSuggestText}>
                {'💡 '}
                <Text style={styles.langSuggestName}>{firstNameInput || 'Ton contact'}</Text>
                {` parle ${lang.label.toLowerCase()} — lui écrire dans sa langue lui ferait sûrement plaisir !`}
              </Text>
              <View style={styles.langSuggestBtn}>
                <Text style={styles.langSuggestBtnText}>{lang.flag} Passer en {lang.label} →</Text>
              </View>
            </TouchableOpacity>
          );
        })()}

        <View style={styles.langRow}>
          {MESSAGE_LANGUAGES.map((l) => (
            <TouchableOpacity
              key={l.code}
              style={[styles.langBtn, messageLanguage === l.code && styles.langBtnActive]}
              onPress={() => setMessageLanguage(l.code as import('../../../src/types/models').AppLanguage)}
              activeOpacity={0.8}
            >
              <Text style={styles.langBtnFlag}>{l.flag}</Text>
              <Text style={[styles.langBtnLabel, messageLanguage === l.code && styles.langBtnLabelActive]}>
                {t(`create.messageLanguages.${l.code}`, l.label)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Erreur ───────────────────────────────────── */}
        {generationError && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{generationError}</Text>
          </View>
        )}

        {/* ── Tag sans faute ───────────────────────────── */}
        <View style={styles.noFautesTag}>
          <Text style={styles.noFautesPrefix}>Messages envoyés sans </Text>
          <Text style={styles.noFautesWrong}>fôte</Text>
          <Text style={styles.noFautesSpace}>  </Text>
          <Text style={styles.noFautesRight}>faute ✓</Text>
        </View>

        {/* ── CTA IA ───────────────────────────────────── */}
        <TouchableOpacity
          style={[styles.ctaBtn, isPending && { opacity: 0.5 }]}
          onPress={handleGenerate}
          disabled={isPending}
          activeOpacity={0.85}
        >
          <Text style={styles.ctaBtnText}>
            {isPending ? t('create.generating') : `${selectedOccasion.emoji} ${t('create.launchAiMagic')}`}
          </Text>
        </TouchableOpacity>

        </> /* fin bloc IA */}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Modal choix de l'enfant ── */}
      <Modal visible={childPickerMode !== null} transparent animationType="slide" onRequestClose={() => setChildPickerMode(null)}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }} activeOpacity={1} onPress={() => setChildPickerMode(null)}>
          <TouchableOpacity activeOpacity={1} style={{ backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 36, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: C.onSurface }}>{t('create.childPickTitle')}</Text>
              <TouchableOpacity onPress={() => setChildPickerMode(null)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ fontSize: 22, color: C.onSurfaceVariant }}>✕</Text>
              </TouchableOpacity>
            </View>
            {(childPickerMode === 'to_here' ? hereChildren : contactChildren).map((ch) => (
              <TouchableOpacity
                key={ch.id}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.primaryContainer, borderRadius: 16, padding: 16 }}
                activeOpacity={0.8}
                onPress={() => { const m = childPickerMode; setChildPickerMode(null); if (m === 'to_here') goChildToHere(ch); else if (m) goChildMessage(m, ch); }}
              >
                <Text style={{ fontSize: 28 }}>🧒</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: C.onSurface, flex: 1 }}>{extractFirstName(ch.name)}</Text>
                <Text style={{ fontSize: 18, color: C.primary }}>›</Text>
              </TouchableOpacity>
            ))}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ── Modal destinataire (enfant écrit à quelqu'un d'autre) ── */}
      <Modal visible={childOtherSender !== null} transparent animationType="slide" onRequestClose={() => setChildOtherSender(null)}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }} activeOpacity={1} onPress={() => setChildOtherSender(null)}>
          <TouchableOpacity activeOpacity={1} style={{ backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 36, gap: 12, maxHeight: '80%' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: C.onSurface, flex: 1 }}>
                {`À qui ${childOtherSender?.name ?? ''} écrit ?`}
              </Text>
              <TouchableOpacity onPress={() => setChildOtherSender(null)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ fontSize: 22, color: C.onSurfaceVariant }}>✕</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              value={childOtherSearch}
              onChangeText={setChildOtherSearch}
              placeholder="Rechercher un contact…"
              placeholderTextColor={C.onSurfaceVariant}
              style={{ backgroundColor: C.surfaceContainerHighest, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: C.onSurface }}
            />
            <ScrollView keyboardShouldPersistTaps="handled">
              {contacts
                .filter((c) => c.relation !== 'pet' && c.relation !== 'child_of' && c.id !== effectiveContactId && (!childOtherSearch.trim() || c.name.toLowerCase().includes(childOtherSearch.trim().toLowerCase())))
                .map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: C.outlineVariant }}
                    activeOpacity={0.8}
                    onPress={() => {
                      const sender = childOtherSender;
                      setChildOtherSender(null);
                      setChildOtherSearch('');
                      if (sender) router.push({ pathname: '/(app)/create', params: { contactId: c.id, childFromName: sender.name, childToOther: '1', childParentName: sender.parentName, childGender: sender.gender, ...(sender.age !== null ? { childFromAge: String(sender.age) } : {}) } } as never);
                    }}
                  >
                    <Text style={{ fontSize: 20 }}>👤</Text>
                    <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.base, color: C.onSurface, flex: 1 }}>{c.name}</Text>
                    <Text style={{ fontSize: 18, color: C.primary }}>›</Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ── Modal sélection animal ─────────────────────────────────────── */}
      <Modal
        visible={petPickerDirection !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setPetPickerDirection(null)}
      >
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}
          activeOpacity={1}
          onPress={() => setPetPickerDirection(null)}
        >
          <TouchableOpacity activeOpacity={1} style={{ backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 36, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: C.onSurface }}>
                {petPickerDirection === 'to' ? t('create.petPickerTo') : petPickerDirection === 'from_to_third' ? t('create.petPickerFromThird') : t('create.petPickerFrom')}
              </Text>
              <TouchableOpacity onPress={() => setPetPickerDirection(null)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ fontSize: 22, color: C.onSurfaceVariant }}>✕</Text>
              </TouchableOpacity>
            </View>
            {(petPickerDirection === 'from_to_third' ? myPets : contactPets).map((p) => {
              const PET_EMOJIS: Record<string, string> = { chien: '🐶', chat: '🐱', lapin: '🐰', oiseau: '🐦', cheval: '🐴', hamster: '🐹', perroquet: '🦜', cochon_d_inde: '🐾', souris: '🐭', poisson: '🐠', tortue: '🐢', autre: '🐾' };
              const pEmoji = PET_EMOJIS[(p as any).pet_type ?? ''] ?? '🐾';
              return (
                <TouchableOpacity
                  key={p.id}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.primaryContainer, borderRadius: 16, padding: 16 }}
                  activeOpacity={0.8}
                  onPress={() => {
                    const dir = petPickerDirection;
                    setPetPickerDirection(null);
                    if (dir === 'from_to_third') {
                      const extraParams = petPickerFreeThird ? { thirdName: '', thirdId: '' } : { thirdName: contactName, thirdId: contactId };
                      router.push({ pathname: '/(app)/animal-message', params: { petId: p.id, petName: p.name, petType: (p as any).pet_type ?? 'autre', breed: (p as any).breed ?? '', petGender: (p as any).pet_gender ?? '', direction: 'from_to_third', ownerName: useAuthStore.getState().profile?.full_name ?? '', ownerId: '', ...extraParams, personalityTags: JSON.stringify((p as any).personality_tags ?? []) } } as never);
                    } else {
                      router.push({ pathname: '/(app)/animal-message', params: { petId: p.id, petName: p.name, petType: (p as any).pet_type ?? 'autre', breed: (p as any).breed ?? '', petGender: (p as any).pet_gender ?? '', direction: dir ?? 'to', ownerName: firstNameInput.trim() || contactName, ownerId: contactId ?? '' } } as never);
                    }
                  }}
                >
                  {(p as any).avatar_url
                    ? <Image source={{ uri: (p as any).avatar_url }} style={{ width: 44, height: 44, borderRadius: 22 }} />
                    : <Text style={{ fontSize: 28 }}>{pEmoji}</Text>
                  }
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: C.onSurface, flex: 1 }}>{p.name}</Text>
                  <Text style={{ fontSize: 18, color: C.primary }}>›</Text>
                </TouchableOpacity>
              );
            })}
          </TouchableOpacity>
        </TouchableOpacity>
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
    borderBottomWidth: 0.5, borderBottomColor: C.primaryContainer,
    backgroundColor: Colors.surfaceContainerLow,
  },
  backBtn: { justifyContent: 'center', minWidth: 70 },
  backBtnText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.onSurface },
  topbarTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography['2xl'], color: Colors.onSurface, flex: 1, textAlign: 'center' },

  content: { padding: Spacing[4], paddingBottom: 80 },
  contentTablet: { maxWidth: 720, width: '100%', alignSelf: 'center' },
  introBanner: {
    backgroundColor: C.primaryContainer,
    borderRadius: Radii.xl,
    borderWidth: 2,
    borderColor: C.primary,
    paddingVertical: Spacing[4],
    paddingHorizontal: Spacing[5],
    marginBottom: Spacing[4],
  },
  introText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.lg,
    color: C.primary,
    textAlign: 'center',
    lineHeight: 26,
  },
  introTextSub: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: C.primary,
    textAlign: 'center',
    opacity: 0.75,
    marginBottom: 2,
  },
  introTextName: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['3xl'],
    color: C.primary,
    textAlign: 'center',
    lineHeight: 42,
  },
  sectionLabel: {
    borderLeftWidth: 3,
    borderLeftColor: C.primary,
    paddingLeft: 10,
    paddingVertical: 6,
    backgroundColor: Colors.surfaceContainerLow,
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
    color: Colors.onSurface,
    marginTop: Spacing[4],
    marginBottom: Spacing[2],
  },
  sectionLabelLarge: {
    fontSize: Typography.xl,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    letterSpacing: 0.2,
    textTransform: 'none',
    color: Colors.onSurface,
    marginTop: Spacing[5],
    marginBottom: Spacing[3],
    borderLeftWidth: 3,
    borderLeftColor: C.primary,
    paddingLeft: Spacing[3],
  },

  // Occasions (2-column grid)
  occasionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  occasionRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  occasionBtn: {
    width: (SCREEN_WIDTH - Spacing[4] * 2 - 8) / 2,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 10, paddingHorizontal: 12,
    borderRadius: Radii.full, borderWidth: 1.5,
    borderColor: Colors.surfaceContainerHighest, backgroundColor: Colors.white,
  },
  occasionEmoji: { fontSize: 18 },
  occasionLabel: {
    fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: Colors.onSurfaceVariant,
    flex: 1,
  },

  // Chips
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingVertical: 8, paddingHorizontal: 12, borderRadius: Radii.full,
    borderWidth: 1, borderColor: Colors.surfaceContainerHighest, backgroundColor: Colors.white,
  },
  chipActive: { backgroundColor: C.primary, borderColor: C.primary },
  chipEmoji: { fontSize: 14 },
  chipLabel: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.base, color: Colors.onSurfaceVariant },
  chipLabelActive: { color: Colors.white },

  // Family sub-relation
  familySubBox: {
    backgroundColor: C.primaryContainer,
    borderWidth: 1.5,
    borderColor: C.primary,
    borderRadius: Radii.lg,
    padding: Spacing[3],
    marginTop: Spacing[3],
    gap: 8,
  },
  familySubTitle: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: C.primary,
    marginBottom: 4,
  },

  // Name row
  nameRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-end' },
  nameFieldLabel: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: Colors.onSurfaceVariant,
  },
  andSep: { fontSize: 18 },
  contactPickerBtn: {
    width: 48, height: 48, borderRadius: Radii.md, backgroundColor: Colors.white,
    borderWidth: 0.5, borderColor: C.primaryContainer, alignItems: 'center', justifyContent: 'center',
  },
  contactPickerIcon: { fontSize: 22 },
  contactDropdown: {
    backgroundColor: Colors.white, borderRadius: Radii.md,
    borderWidth: 0.5, borderColor: C.primaryContainer, marginTop: 4, ...Shadows.sm,
  },
  contactRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    gap: 12,
    paddingVertical: 10, paddingHorizontal: 14,
    borderBottomWidth: 0.5, borderBottomColor: Colors.surfaceContainer,
  },
  contactRowName: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.md, color: Colors.onSurface },
  contactRowRelation: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant },

  input: {
    backgroundColor: Colors.white, borderWidth: 0.5, borderColor: C.primaryContainer,
    borderRadius: Radii.md, paddingVertical: 12, paddingHorizontal: Spacing[3],
    fontSize: Typography.md, fontFamily: 'BeVietnamPro_400Regular', color: Colors.onSurface,
  },
  textArea: { height: 88, textAlignVertical: 'top', paddingTop: 10 },

  // Tone / Format 2x2 grid
  toneGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  toneBtn: {
    width: (SCREEN_WIDTH - Spacing[4] * 2 - 10) / 2,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 14, paddingHorizontal: 14, borderRadius: Radii.xl,
    borderWidth: 1.5, borderColor: Colors.surfaceContainerHighest, backgroundColor: Colors.white,
  },
  toneBtnActive: { backgroundColor: C.primaryContainer, borderColor: C.primary },
  toneEmoji: { fontSize: 22 },
  toneLabel: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.base, color: Colors.onSurface },
  toneLabelActive: { color: Colors.onPrimaryContainer },

  // Late mode
  lateRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: Spacing[5], padding: Spacing[4],
    backgroundColor: Colors.white, borderRadius: Radii.xl,
    borderWidth: 0.5, borderColor: C.primaryContainer, ...Shadows.sm,
  },
  lateTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.md, color: Colors.onSurface },
  lateSub: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.onSurface, marginTop: 2 },

  customOccasionBox: {
    marginTop: Spacing[3],
    backgroundColor: C.primaryContainer,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: C.primary,
    padding: Spacing[4],
    gap: 8,
  },
  customOccasionLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.md,
    color: C.primary,
  },
  customOccasionValidate: {
    backgroundColor: C.primary,
    borderRadius: Radii.full,
    paddingVertical: 10,
    alignItems: 'center',
  },
  customOccasionValidateText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: Colors.white,
  },
  customOccasionInput: {
    backgroundColor: Colors.white,
    borderRadius: Radii.md,
    borderWidth: 0.5,
    borderColor: C.primaryContainer,
    paddingVertical: 12,
    paddingHorizontal: Spacing[3],
    fontSize: Typography.md,
    fontFamily: 'BeVietnamPro_400Regular',
    color: Colors.onSurface,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  errorBox: { marginTop: Spacing[4], padding: Spacing[3], backgroundColor: Colors.errorContainer, borderRadius: Radii.md },
  errorText: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: Colors.onError },

  ctaBtn: {
    marginTop: Spacing[6], paddingVertical: 17, borderRadius: Radii.full,
    backgroundColor: C.primary, alignItems: 'center', ...Shadows.lg,
  },
  ctaBtnText: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: Colors.white },

  // Sélecteur langue message
  langHint: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    lineHeight: 19,
    marginBottom: Spacing[3],
  },
  langBubble: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  langBubbleEmoji: { fontSize: 20, marginTop: 1 },
  langBubbleText: {
    flex: 1,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: '#1E3A5F',
    lineHeight: 20,
  },
  langSuggestBubble: {
    backgroundColor: '#FFF7ED',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FED7AA',
    gap: 10,
  },
  langSuggestText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: '#7C2D12',
    lineHeight: 20,
  },
  langSuggestName: {
    fontFamily: 'BeVietnamPro_700Bold',
    color: '#7C2D12',
  },
  langSuggestBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#EA580C',
    borderRadius: Radii.full,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  langSuggestBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.xs,
    color: '#fff',
  },
  langRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Spacing[3],
  },
  langBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: Radii.full,
    borderWidth: 1.5,
    borderColor: Colors.surfaceContainerHighest,
    backgroundColor: Colors.white,
  },
  langBtnActive: {
    borderColor: C.primary,
    backgroundColor: C.primaryContainer,
  },
  langBtnFlag: { fontSize: 16 },
  langBtnLabel: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
  },
  langBtnLabelActive: { color: C.primary },

  manualBtn: {
    marginTop: Spacing[3], paddingVertical: 17, borderRadius: Radii.full,
    borderWidth: 2, borderColor: C.primary,
    backgroundColor: Colors.white, alignItems: 'center',
  },
  manualBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: C.primary,
  },
  petHintBanner: {
    backgroundColor: '#FFFBF0',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: Radii.xl,
    padding: Spacing[3],
    marginBottom: Spacing[3],
    gap: 4,
  },
  petHintTitle: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: '#92400E',
  },
  petHintText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: '#78350F',
    lineHeight: 18,
  },
  modeRow: {
    flexDirection: 'row', gap: 12,
    marginTop: Spacing[5], marginBottom: Spacing[2],
  },
  modeCard: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 14, paddingHorizontal: 12,
    borderRadius: Radii.xl,
    borderWidth: 2, borderColor: Colors.outline,
    backgroundColor: Colors.surfaceContainer,
  },
  modeCardActive: {
    borderColor: Colors.onSurface,
    borderWidth: 3,
    backgroundColor: C.primary,
    ...Shadows.md,
  },
  modeCardEmoji: { fontSize: 28 },
  modeCardTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.lg,
    color: Colors.onSurface,
    textAlign: 'center',
  },
  modeCardTitleActive: { color: C.onPrimary },
  modeCardSub: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
  },
  modeCardSubActive: { color: C.onPrimary },
  modeChevron: {
    fontSize: 11,
    color: Colors.onSurfaceVariant,
    marginLeft: 4,
    alignSelf: 'center',
  },
  modeChevronActive: { color: C.onPrimary },

  // Beaux modes (style landing page message-guide)
  guideModeCard: { borderRadius: Radii.xl, padding: Spacing[4], borderWidth: 1.5, gap: 10 },
  orSeparator: {
    textAlign: 'center',
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    marginVertical: Spacing[2],
  },
  softDivider: {
    height: 1,
    backgroundColor: Colors.surfaceContainerHighest,
    marginVertical: Spacing[3],
    marginHorizontal: Spacing[8],
  },
  guideModeHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  guideModeEmoji: { fontSize: 28 },
  guideModeLabel: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl },
  guideModeSub: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md, color: Colors.onSurfaceVariant, lineHeight: 22 },
  guideModeBtn: { borderRadius: Radii.full, paddingVertical: 11, paddingHorizontal: 24, alignItems: 'center' as const, alignSelf: 'flex-start' as const },
  guideModeBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: Colors.white },

  // Template mode (full-width card below the row)
  modeCardFull: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 14, paddingHorizontal: 12,
    borderRadius: Radii.xl,
    borderWidth: 2, borderColor: Colors.outline,
    backgroundColor: Colors.surfaceContainer,
    marginTop: 10,
  },
  modeCardFullActive: {
    borderColor: Colors.onSurface,
    borderWidth: 3,
    backgroundColor: C.primary,
    ...Shadows.md,
  },

  // Template list
  templateSection: {
    marginTop: Spacing[4],
    gap: 10,
  },
  templateHint: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    lineHeight: 20,
    marginBottom: 4,
  },
  templateCard: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: C.primaryContainer,
    padding: Spacing[4],
    gap: 8,
    ...Shadows.sm,
  },
  templateCardTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.md,
    color: C.primary,
  },
  templateCardPreview: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurface,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  templateCardSeeMore: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
  },
  templateCardFooter: {
    borderTopWidth: 0.5,
    borderTopColor: C.primaryContainer,
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  templateCardCta: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: C.primary,
  },

  // Modale aperçu texte complet
  templateModalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  templateModalCard: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: Spacing[5],
    maxHeight: '80%',
    gap: Spacing[4],
  },
  templateModalTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.lg,
    color: Colors.onSurface,
    textAlign: 'center',
  },
  templateModalScroll: {
    maxHeight: 380,
  },
  templateModalText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
    color: Colors.onSurface,
    lineHeight: 24,
    fontStyle: 'italic',
  },
  templateModalActions: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  templateModalCancelBtn: {
    flex: 1, paddingVertical: 13,
    borderRadius: Radii.full,
    borderWidth: 1.5, borderColor: Colors.surfaceContainerHighest,
    alignItems: 'center',
  },
  templateModalCancelText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.base,
    color: Colors.onSurfaceVariant,
  },
  templateModalUseBtn: {
    flex: 2, paddingVertical: 13,
    borderRadius: Radii.full,
    alignItems: 'center',
  },
  templateModalUseBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.base,
    color: Colors.white,
  },

  // Template — occasion picker
  templateOccasionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.base,
    color: Colors.onSurface,
    marginTop: 4,
    marginBottom: 8,
  },
  templateOccasionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  templateOccasionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: Radii.full,
    borderWidth: 1.5,
    borderColor: Colors.surfaceContainerHighest,
    backgroundColor: Colors.white,
  },
  templateOccasionEmoji: { fontSize: 13 },
  templateOccasionText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
  },
  templateEmpty: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    paddingVertical: 20,
    fontStyle: 'italic',
  },
  filterLabel: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: Colors.onSurface,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 6,
    marginBottom: 2,
  },
  filterBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.full,
    borderWidth: 1.5,
    borderColor: Colors.surfaceContainerHighest,
    backgroundColor: Colors.white,
    alignItems: 'center',
  },
  filterBtnActive: {
    borderColor: C.primary,
    backgroundColor: C.primaryContainer,
  },
  filterBtnText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
  },
  filterBtnTextActive: {
    color: C.primary,
    fontFamily: 'BeVietnamPro_700Bold',
  },
  styleAmbBtn: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    gap: 2,
  },
  styleAmbEmoji: {
    fontSize: 20,
    lineHeight: 26,
  },
  styleAmbText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: 12,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },

  // Contact chooser
  chooserContent: { flex: 1, padding: Spacing[5], justifyContent: 'flex-start', gap: 16, paddingTop: Spacing[4] },
  chooserContentTablet: { maxWidth: 600, width: '100%', alignSelf: 'center' },
  chooserHero: {
    borderRadius: Radii.xl,
    paddingVertical: Spacing[6],
    paddingHorizontal: Spacing[5],
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing[2],
  },
  chooserHeroEmoji: { fontSize: 48 },
  chooserHeroTagline: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['2xl'],
    color: '#fff',
    textAlign: 'center',
    lineHeight: 22,
  },
  chooserTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography['2xl'], color: Colors.onSurface, textAlign: 'center' },
  chooserSub: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.md, color: Colors.onSurfaceVariant, textAlign: 'center', marginBottom: 8 },
  chooserBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: C.primary, borderRadius: Radii.xl,
    padding: Spacing[4], ...Shadows.md,
  },
  chooserBtnSecondary: { backgroundColor: Colors.white, borderWidth: 1.5, borderColor: C.primaryContainer },
  chooserBtnEmoji: { fontSize: 28 },
  chooserBtnText: { flex: 1 },
  chooserBtnTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.lg, color: Colors.white },
  chooserBtnSub: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: C.primaryContainer, marginTop: 2 },
  chooserArrow: { fontSize: 24, color: C.primary },

  // Contact avatar
  contactAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center',
  },

  viewContactBtn: {
    alignSelf: 'center',
    marginTop: Spacing[2],
    marginBottom: Spacing[2],
    paddingVertical: 7,
    paddingHorizontal: 18,
    borderRadius: Radii.full,
    borderWidth: 1.5,
    borderColor: C.primary,
    backgroundColor: Colors.white,
  },
  viewContactBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: C.primary,
  },

  // Tag sans faute
  noFautesTag: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: Spacing[5],
    marginBottom: Spacing[2],
    backgroundColor: '#E8F5E9',
    borderWidth: 1.5,
    borderColor: '#A5D6A7',
    borderRadius: Radii.full,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  noFautesPrefix: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.base,
    color: '#2E7D32',
  },
  noFautesWrong: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.base,
    color: '#e53935',
    textDecorationLine: 'line-through',
  },
  noFautesSpace: { fontSize: Typography.base },
  noFautesRight: {
    fontFamily: 'BeVietnamPro_800ExtraBold',
    fontSize: Typography.base,
    color: '#2E7D32',
  },

  // Support banner
  supportBanner: {
    backgroundColor: '#5C8FA815',
    borderLeftWidth: 3,
    borderLeftColor: '#5C8FA8',
    borderRadius: Radii.md,
    padding: Spacing[3],
    marginBottom: Spacing[2],
  },
  supportBannerText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: '#5C8FA8',
    lineHeight: 20,
  },

  });

}
