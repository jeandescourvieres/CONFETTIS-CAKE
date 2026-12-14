import React, { useState, useMemo, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator, Alert, Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useContacts } from '../../../src/hooks/useContacts';
import { useAuthStore } from '../../../src/stores/authStore';
import { generateMessageContent } from '../../../src/services/messages.service';
import { fetchCardTemplates } from '../../../src/services/cards.service';
import type { CardMode } from '../../../src/services/cards.service';
import { useCreateStore } from '../../../src/stores/createStore';
import { Avatar } from '../../../src/components/ui/Avatar';
import { HelpModal } from '../../../src/components/ui/HelpModal';
import { Colors, Typography, Spacing, Radii, Shadows, TAB_BAR_CONTENT_HEIGHT } from '../../../src/constants/theme';
import { useColors } from '../../../src/hooks/useColors';
import { CardBackgroundPicker } from '../../../src/components/cards/CardBackgroundPicker';
import { CARD_BACKGROUNDS } from '../../../src/constants/cardBackgrounds';
import { useTranslation } from 'react-i18next';
import type { Contact } from '../../../src/types/models';
import { MODE_IMAGES } from '../../../src/constants/modeImages';
import type { Occasion } from '../../../src/stores/createStore';
import { extractFirstName } from '../../../src/utils/nameHelpers';

// ── Occasions ─────────────────────────────────────────────────────────────────
type CardOccasion = Occasion | 'birthday_late' | 'weekend' | 'courage';

const CARD_OCCASIONS: { value: CardOccasion; emoji: string }[] = [
  { value: 'birthday',      emoji: '🎂' },
  { value: 'birthday_late', emoji: '⏰' },
  { value: 'nameday',       emoji: '🌸' },
  { value: 'birth',         emoji: '👶' },
  { value: 'baptism',       emoji: '🕊️' },
  { value: 'communion',     emoji: '🙏' },
  { value: 'engagement',    emoji: '💍' },
  { value: 'wedding',       emoji: '💒' },
  { value: 'graduation',    emoji: '🎓' },
  { value: 'promotion',     emoji: '🎉' },
  { value: 'retirement',    emoji: '🌅' },
  { value: 'newyear',       emoji: '🎆' },
  { value: 'christmas',     emoji: '🎄' },
  { value: 'easter',        emoji: '🐣' },
  { value: 'valentines',    emoji: '💝' },
  { value: 'mothersday',    emoji: '👩' },
  { value: 'fathersday',    emoji: '👨' },
  { value: 'halloween',     emoji: '🎃' },
  { value: 'support',       emoji: '🤍' },
  { value: 'weekend',       emoji: '🌞' },
  { value: 'courage',       emoji: '💪' },
];

// ── Styles visuels par occasion (avec mood pour filtrer les templates) ─────────
type CardStyle = { emoji: string; label: string; mood: string };
const AI_CARD_STYLES: Partial<Record<CardOccasion, CardStyle[]>> = {
  birthday: [
    { emoji: '🎉', label: 'Festif & coloré',           mood: 'joyful'   },
    { emoji: '🌸', label: 'Floral & élégant',           mood: 'elegant'  },
    { emoji: '✨', label: 'Magique & féerique',          mood: 'elegant'  },
    { emoji: '😄', label: 'Humoristique & cartoon',     mood: 'funny'    },
    { emoji: '🎨', label: 'Aquarelle & doux',            mood: 'tender'   },
    { emoji: '🎂', label: 'Gourmand & sucré',            mood: 'joyful'   },
    { emoji: '🌿', label: 'Nature & bohème',             mood: 'tender'   },
    { emoji: '🌙', label: 'Nocturne & chic',             mood: 'elegant'  },
  ],
  nameday: [
    { emoji: '🌸', label: 'Floral & délicat',           mood: 'tender'   },
    { emoji: '✨', label: 'Doré & élégant',              mood: 'elegant'  },
    { emoji: '🎨', label: 'Aquarelle & poétique',        mood: 'tender'   },
    { emoji: '🌿', label: 'Nature & bohème',             mood: 'tender'   },
    { emoji: '💫', label: 'Étoilé & magique',            mood: 'elegant'  },
    { emoji: '🕯️', label: 'Chaleureux & intime',        mood: 'tender'   },
  ],
  birth: [
    { emoji: '👶', label: 'Doux & pastel',               mood: 'tender'   },
    { emoji: '🌸', label: 'Floral & délicat',            mood: 'tender'   },
    { emoji: '⭐', label: 'Étoilé & féerique',           mood: 'elegant'  },
    { emoji: '🐻', label: 'Animaux & mignon',            mood: 'joyful'   },
    { emoji: '🌈', label: 'Arc-en-ciel & coloré',        mood: 'joyful'   },
    { emoji: '🌿', label: 'Nature & bohème',             mood: 'tender'   },
  ],
  baptism: [
    { emoji: '🕊️', label: 'Doux & spirituel',           mood: 'tender'   },
    { emoji: '🌸', label: 'Floral & délicat',            mood: 'tender'   },
    { emoji: '✨', label: 'Doré & solennel',             mood: 'elegant'  },
    { emoji: '🌿', label: 'Nature & épuré',              mood: 'tender'   },
    { emoji: '💫', label: 'Céleste & lumineux',          mood: 'elegant'  },
    { emoji: '🎨', label: 'Aquarelle & poétique',        mood: 'tender'   },
  ],
  communion: [
    { emoji: '🕊️', label: 'Spirituel & solennel',       mood: 'elegant'  },
    { emoji: '✨', label: 'Doré & élégant',              mood: 'elegant'  },
    { emoji: '🌸', label: 'Floral & délicat',            mood: 'tender'   },
    { emoji: '🌿', label: 'Nature & épuré',              mood: 'tender'   },
    { emoji: '💫', label: 'Céleste & lumineux',          mood: 'elegant'  },
    { emoji: '🎨', label: 'Aquarelle & doux',            mood: 'tender'   },
  ],
  engagement: [
    { emoji: '💍', label: 'Romantique & élégant',        mood: 'romantic' },
    { emoji: '🌸', label: 'Floral & délicat',            mood: 'tender'   },
    { emoji: '✨', label: 'Doré & chic',                 mood: 'elegant'  },
    { emoji: '💫', label: 'Étoilé & magique',            mood: 'elegant'  },
    { emoji: '🎨', label: 'Aquarelle & poétique',        mood: 'tender'   },
    { emoji: '🌙', label: 'Nocturne & romantique',       mood: 'romantic' },
  ],
  wedding: [
    { emoji: '💍', label: 'Romantique & élégant',        mood: 'romantic' },
    { emoji: '🌸', label: 'Floral & bohème',             mood: 'tender'   },
    { emoji: '✨', label: 'Doré & luxueux',              mood: 'elegant'  },
    { emoji: '🕊️', label: 'Blanc & solennel',           mood: 'elegant'  },
    { emoji: '🎨', label: 'Aquarelle & poétique',        mood: 'tender'   },
    { emoji: '🌙', label: 'Nocturne & chic',             mood: 'elegant'  },
    { emoji: '🌿', label: 'Nature & champêtre',          mood: 'tender'   },
    { emoji: '💫', label: 'Étoilé & féerique',           mood: 'elegant'  },
  ],
  graduation: [
    { emoji: '🎓', label: 'Académique & solennel',       mood: 'elegant'  },
    { emoji: '✨', label: 'Doré & élégant',              mood: 'elegant'  },
    { emoji: '🌟', label: 'Étoilé & brillant',           mood: 'epic'     },
    { emoji: '🎉', label: 'Festif & coloré',             mood: 'joyful'   },
    { emoji: '🚀', label: 'Moderne & dynamique',         mood: 'epic'     },
    { emoji: '🌿', label: 'Nature & épuré',              mood: 'tender'   },
  ],
  promotion: [
    { emoji: '🚀', label: 'Moderne & dynamique',         mood: 'epic'     },
    { emoji: '✨', label: 'Doré & élégant',              mood: 'elegant'  },
    { emoji: '🌟', label: 'Étoilé & brillant',           mood: 'epic'     },
    { emoji: '🎉', label: 'Festif & coloré',             mood: 'joyful'   },
    { emoji: '💼', label: 'Professionnel & sobre',       mood: 'elegant'  },
    { emoji: '🏆', label: 'Trophée & victoire',          mood: 'epic'     },
  ],
  retirement: [
    { emoji: '🌅', label: 'Coucher de soleil & chaleureux', mood: 'tender' },
    { emoji: '🌿', label: 'Nature & sérénité',           mood: 'tender'   },
    { emoji: '✈️', label: 'Voyage & aventure',           mood: 'epic'     },
    { emoji: '🎉', label: 'Festif & coloré',             mood: 'joyful'   },
    { emoji: '🌸', label: 'Floral & doux',               mood: 'tender'   },
    { emoji: '🎨', label: 'Aquarelle & nostalgique',     mood: 'tender'   },
  ],
  newyear: [
    { emoji: '🎆', label: "Feux d'artifice & festif",    mood: 'epic'     },
    { emoji: '✨', label: 'Doré & pétillant',            mood: 'elegant'  },
    { emoji: '🌙', label: 'Nocturne & étoilé',           mood: 'elegant'  },
    { emoji: '🥂', label: 'Champagne & chic',            mood: 'elegant'  },
    { emoji: '🎉', label: 'Coloré & explosif',           mood: 'joyful'   },
    { emoji: '❄️', label: 'Hivernal & magique',          mood: 'tender'   },
  ],
  christmas: [
    { emoji: '🎄', label: 'Traditionnel & chaleureux',   mood: 'tender'   },
    { emoji: '❄️', label: 'Hivernal & féerique',         mood: 'tender'   },
    { emoji: '✨', label: 'Doré & élégant',              mood: 'elegant'  },
    { emoji: '🦌', label: 'Renne & cartoon',             mood: 'funny'    },
    { emoji: '🌿', label: 'Nature & rustique',           mood: 'tender'   },
    { emoji: '🕯️', label: 'Bougie & intime',            mood: 'tender'   },
    { emoji: '⛄', label: 'Bonhomme de neige & joyeux',  mood: 'joyful'   },
    { emoji: '🎁', label: 'Cadeaux & coloré',            mood: 'joyful'   },
  ],
  easter: [
    { emoji: '🐣', label: 'Poussin & mignon',            mood: 'joyful'   },
    { emoji: '🌸', label: 'Floral & printanier',         mood: 'tender'   },
    { emoji: '🎨', label: 'Aquarelle & pastel',          mood: 'tender'   },
    { emoji: '🐰', label: 'Lapin & cartoon',             mood: 'funny'    },
    { emoji: '🌿', label: 'Nature & champêtre',          mood: 'tender'   },
    { emoji: '🌈', label: 'Arc-en-ciel & coloré',        mood: 'joyful'   },
  ],
  valentines: [
    { emoji: '❤️', label: 'Romantique & passionné',      mood: 'romantic' },
    { emoji: '🌸', label: 'Floral & délicat',            mood: 'tender'   },
    { emoji: '✨', label: 'Doré & élégant',              mood: 'elegant'  },
    { emoji: '🎨', label: 'Aquarelle & poétique',        mood: 'tender'   },
    { emoji: '🌙', label: 'Nocturne & romantique',       mood: 'romantic' },
    { emoji: '😄', label: 'Humoristique & décalé',       mood: 'funny'    },
    { emoji: '💫', label: 'Étoilé & magique',            mood: 'elegant'  },
    { emoji: '🕯️', label: 'Bougie & intime',            mood: 'tender'   },
  ],
  mothersday: [
    { emoji: '🌸', label: 'Floral & délicat',            mood: 'tender'   },
    { emoji: '💛', label: 'Chaleureux & tendre',         mood: 'tender'   },
    { emoji: '🎨', label: 'Aquarelle & poétique',        mood: 'tender'   },
    { emoji: '🌿', label: 'Nature & bohème',             mood: 'tender'   },
    { emoji: '✨', label: 'Doré & élégant',              mood: 'elegant'  },
    { emoji: '👑', label: 'Royal & précieux',            mood: 'elegant'  },
    { emoji: '🦋', label: 'Papillon & féerique',         mood: 'elegant'  },
    { emoji: '🕯️', label: 'Bougie & intime',            mood: 'tender'   },
  ],
  fathersday: [
    { emoji: '💪', label: 'Moderne & dynamique',         mood: 'epic'     },
    { emoji: '🌿', label: 'Nature & aventure',           mood: 'tender'   },
    { emoji: '⚽', label: 'Sport & fun',                 mood: 'joyful'   },
    { emoji: '🎨', label: 'Graphique & sobre',           mood: 'elegant'  },
    { emoji: '🏆', label: 'Trophée & victoire',          mood: 'epic'     },
    { emoji: '🌊', label: 'Marine & élégant',            mood: 'elegant'  },
    { emoji: '🎸', label: 'Rock & décalé',               mood: 'funny'    },
    { emoji: '🌲', label: 'Forêt & rustique',            mood: 'tender'   },
  ],
  halloween: [
    { emoji: '🎃', label: 'Citrouille & classique',      mood: 'funny'    },
    { emoji: '👻', label: 'Fantôme & amusant',           mood: 'funny'    },
    { emoji: '🕷️', label: 'Sombre & mystérieux',        mood: 'epic'     },
    { emoji: '🧙', label: 'Sorcière & magique',          mood: 'funny'    },
    { emoji: '💀', label: 'Squelette & décalé',          mood: 'funny'    },
    { emoji: '🌙', label: 'Nocturne & effrayant',        mood: 'epic'     },
    { emoji: '🦇', label: 'Chauve-souris & gothique',    mood: 'epic'     },
    { emoji: '🍬', label: 'Bonbons & coloré',            mood: 'joyful'   },
  ],
  support: [
    { emoji: '🕊️', label: 'Doux & apaisant',            mood: 'tender'   },
    { emoji: '🌿', label: 'Nature & sérénité',           mood: 'tender'   },
    { emoji: '🌸', label: 'Floral & délicat',            mood: 'tender'   },
    { emoji: '☀️', label: 'Ensoleillé & positif',        mood: 'joyful'   },
    { emoji: '🌈', label: 'Arc-en-ciel & espoir',        mood: 'joyful'   },
    { emoji: '💫', label: 'Étoilé & réconfortant',       mood: 'elegant'  },
  ],
  birthday_late: [
    { emoji: '😅', label: 'Décalé & amusant',            mood: 'funny'    },
    { emoji: '🎉', label: 'Festif malgré tout',           mood: 'joyful'   },
    { emoji: '🌸', label: 'Sincère & tendre',            mood: 'tender'   },
  ],
  weekend: [
    { emoji: '☀️', label: 'Ensoleillé & joyeux',         mood: 'joyful'   },
    { emoji: '🌿', label: 'Zen & nature',                 mood: 'tender'   },
    { emoji: '✨', label: 'Lumineux & doux',              mood: 'elegant'  },
  ],
  courage: [
    { emoji: '💪', label: 'Motivant & épique',            mood: 'epic'     },
    { emoji: '🌸', label: 'Doux & bienveillant',          mood: 'tender'   },
    { emoji: '✨', label: 'Lumineux & positif',           mood: 'elegant'  },
  ],
};

// Fallback si une occasion n'a pas de styles définis
const DEFAULT_STYLES: CardStyle[] = [
  { emoji: '✨', label: 'Élégant & lumineux', mood: 'elegant' },
  { emoji: '🌸', label: 'Floral & délicat',   mood: 'tender'  },
  { emoji: '🎉', label: 'Festif & coloré',    mood: 'joyful'  },
  { emoji: '🌿', label: 'Nature & épuré',     mood: 'tender'  },
];

type BirthdayDisplayOption = 'name' | 'age' | 'both' | 'none';

// Écran déjà monté dans la navigation par onglets : on le reconstruit à neuf à chaque sortie,
// pour ne jamais retrouver les saisies d'un contact précédent.
export default function AICardCreateScreen() {
  const [session, setSession] = useState(0);
  useFocusEffect(useCallback(() => () => setSession((n) => n + 1), []));
  return <AICardCreateScreenContent key={session} />;
}

function AICardCreateScreenContent() {
  const { t } = useTranslation();
  const C = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const styles = useMemo(() => makeStyles(C), [C]);

  const { data: contacts = [] } = useContacts();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);

  // ── État wizard ──────────────────────────────────────────────────────────────
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [contactSearch, setContactSearch] = useState('');
  const [selectedOccasion, setSelectedOccasion] = useState<CardOccasion | null>(null);
  const [birthdayDisplay, setBirthdayDisplay] = useState<BirthdayDisplayOption>('name');
  const [selectedStyle, setSelectedStyle] = useState<CardStyle | null>(null);
  const [selectedBg, setSelectedBg] = useState<string>(''); // fond paysage / thème, 'photo' = ma photo ('' = aucun)
  const [selectedBgPhoto, setSelectedBgPhoto] = useState<string>(''); // URL de ma photo
  const [message, setMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);
  // ── Langue du message ────────────────────────────────────────────────────────
  const [language, setLanguage] = useState<'fr' | 'en' | 'es' | 'it' | 'de' | 'pt'>('fr');
  const [langModeEmploiOpen, setLangModeEmploiOpen] = useState(false);
  const [formality, setFormality] = useState<'tu' | 'vous'>('tu');
  const [langHelpVisible, setLangHelpVisible] = useState(false);

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const firstName = selectedContact
    ? (selectedContact.name.split(' ').slice(1).join(' ') || selectedContact.name.split(' ')[0])
    : '';

  const filteredContacts = useMemo(() => {
    if (!contactSearch.trim()) return contacts;
    const q = contactSearch.toLowerCase();
    return contacts.filter((c) => c.name.toLowerCase().includes(q));
  }, [contacts, contactSearch]);

  const occasionStyles = selectedOccasion
    ? (AI_CARD_STYLES[selectedOccasion] ?? DEFAULT_STYLES)
    : [];

  // ── Génération message IA ────────────────────────────────────────────────────
  const genSeq = useRef(0); // ignore les réponses périmées si l'utilisateur change plusieurs fois de suite
  const handleGenerateMessage = useCallback(async (override?: { formality?: 'tu' | 'vous'; language?: string }) => {
    if (!selectedContact || !selectedOccasion) return;
    const mySeq = ++genSeq.current;
    setIsGenerating(true);
    try {
      // Mapping card-only occasions → occasion IA la plus proche
      const occasionForAI: Occasion =
        selectedOccasion === 'birthday_late' ? 'birthday' :
        selectedOccasion === 'weekend'       ? 'greetings' :
        selectedOccasion === 'courage'       ? 'support' :
        selectedOccasion as Occasion;

      const content = await generateMessageContent({
        format: 'message',
        tone: 'touching',
        relation: selectedContact.relation,
        contact_name: firstName,
        age: selectedContact.birthday ? undefined : undefined,
        occasion: occasionForAI,
        style_hint: 'Court',
        language: (override?.language ?? language) as typeof language,
        formality: override?.formality ?? formality,
      });
      if (mySeq === genSeq.current) setMessage(content);
    } catch {
      if (mySeq === genSeq.current) Alert.alert(t('common.error'), t('aiCards.errGenerating'));
    } finally {
      if (mySeq === genSeq.current) setIsGenerating(false);
    }
  }, [selectedContact, selectedOccasion, firstName, language, formality]);

  // ── Génération carte — sélection intelligente de template ───────────────────
  const handleGenerateCard = useCallback(async () => {
    if (!selectedContact || !selectedOccasion) return;
    setIsGeneratingCard(true);
    try {
      // Déterminer le mode selon l'option anniversaire
      const targetMode: CardMode = selectedOccasion === 'birthday'
        ? (birthdayDisplay === 'age' ? 'age' : birthdayDisplay === 'both' ? 'age_name' : 'name')
        : 'name';

      // Chercher des templates correspondant à l'occasion + mood visuel + mode
      const mood = selectedStyle?.mood ?? null;
      let templates = await fetchCardTemplates(selectedOccasion, mood, targetMode);
      if (templates.length === 0) {
        // Fallback : même occasion sans filtre mood
        templates = await fetchCardTemplates(selectedOccasion, null, targetMode);
      }
      if (templates.length === 0) {
        // Fallback : même occasion sans aucun filtre
        templates = await fetchCardTemplates(selectedOccasion);
      }
      if (templates.length === 0) {
        // Dernier recours : template universel
        templates = await fetchCardTemplates('universal');
      }
      if (templates.length === 0) throw new Error('no-template');

      // Choisir aléatoirement parmi les templates correspondants
      const picked = templates[Math.floor(Math.random() * templates.length)];

      // Pré-remplir le store de création pour "Ajouter un message"
      const store = useCreateStore.getState();
      store.setCardTemplateId(picked.id);
      store.setContact(selectedContact.id, selectedContact.name, selectedContact.relation);
      const occasionForStore: Occasion =
        selectedOccasion === 'birthday_late' ? 'birthday' :
        selectedOccasion === 'weekend'       ? 'greetings' :
        selectedOccasion === 'courage'       ? 'support' :
        selectedOccasion as Occasion;
      store.setOccasion(occasionForStore);
      store.setMessageLanguage(language as Parameters<typeof store.setMessageLanguage>[0]);
      if (message.trim()) {
        store.setGeneratedContent(message.trim());
      }

      // Naviguer vers l'aperçu de la carte
      router.push({
        pathname: '/(app)/cards/[id]',
        params: {
          id: picked.id,
          contactName: firstName,
          contactId: selectedContact.id,
          // « Rien du tout » (anniversaire) : ni prénom ni âge sur la carte
          ...(selectedOccasion === 'birthday' && birthdayDisplay === 'none' ? { noName: '1' } : {}),
          ...(selectedBg === 'photo' && selectedBgPhoto ? { bgImg: 'photo', bgPhoto: selectedBgPhoto } : selectedBg && selectedBg !== 'photo' ? { bgImg: selectedBg } : {}),
        },
      } as never);
    } catch {
      Alert.alert(t('common.error'), t('aiCards.errCard'));
      setIsGeneratingCard(false);
    }
  }, [selectedContact, selectedOccasion, birthdayDisplay, firstName, message, language, router, selectedBg, selectedBgPhoto]);


  // ── Navigation ───────────────────────────────────────────────────────────────
  const goBack = () => {
    if (step === 1) { router.back(); return; }
    setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4 | 5);
  };

  const selectedOccasionInfo = CARD_OCCASIONS.find((o) => o.value === selectedOccasion);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.backLink}>
          <Text style={[styles.backLinkText, { color: C.primary }]}>‹ {t('common.back')}</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>{t('aiCards.title')}</Text>
          <Text style={styles.stepIndicator}>{t('aiCards.step', { step })}</Text>
        </View>
        <HelpModal
          title={t('aiCards.helpTitle')}
          content={"🎨 Clique sur Créer une carte IA depuis l'écran de composition du message\n\n👤 Étape 1 — Choisis le contact à qui tu veux envoyer la carte\n\n🎉 Étape 2 — Sélectionne l'occasion parmi la liste complète — chaque occasion propose ses propres styles visuels\n\n🖼️ Étape 3 — Parcours les vignettes d'aperçu et choisis le style qui te plaît\n\n✍️ Étape 4 — Claude AI génère automatiquement le message adapté à l'occasion et au contact — modifie-le si tu veux\n\n📲 Étape 5 — Choisis comment envoyer ta carte — WhatsApp, SMS, email ou autre — et c'est parti !\n\n🔄 Le résultat ne te convient pas ? Clique sur Regénérer pour une nouvelle carte unique 💛✨"}
        />
      </View>

      {/* Barre de progression */}
      <View style={styles.progressBar}>
        {([1, 2, 3, 4, 5] as const).map((s) => (
          <View
            key={s}
            style={[styles.progressDot, s <= step && { backgroundColor: C.primary }]}
          />
        ))}
        <View style={[styles.progressFill, { width: `${((step - 1) / 4) * 100}%`, backgroundColor: C.primary }]} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 80 + TAB_BAR_CONTENT_HEIGHT + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Intro (toujours visible) ─────────────────── */}
        {step === 1 && (
          <Image source={MODE_IMAGES.tileAiCard} style={{ height: 225, aspectRatio: 3 / 2, maxWidth: '100%', alignSelf: 'center', borderRadius: 18 }} resizeMode="cover" />
        )}
        {step === 1 && (
          <View style={{ backgroundColor: '#BE185D', borderRadius: 18, borderWidth: 3, borderColor: '#F9A8D4', paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14, shadowColor: '#BE185D', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}>
            <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 34 }}>🎨</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#FFFFFF', lineHeight: 26 }}>{t('aiCards.title')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.base, color: '#FFFFFF', lineHeight: 22, marginTop: 4 }}>{t('aiCards.heroSub')}</Text>
            </View>
          </View>
        )}
        {step === 1 && (
          <View style={[styles.introCard, { borderLeftColor: C.primary, backgroundColor: C.primaryContainer + '50' }]}>
            <Text style={[styles.introText, { color: Colors.onSurface }]}>
              {t('aiCards.step1Intro')}
            </Text>
          </View>
        )}

        {/* ── Étape 1 — Contact ────────────────────────── */}
        {step === 1 && (
          <>
            <Text style={styles.stepTitle}>{t('aiCards.step1Title')}</Text>
            <TextInput
              style={[styles.searchInput, { borderColor: C.primaryContainer }]}
              placeholder={t('aiCards.searchPlaceholder')}
              placeholderTextColor={Colors.onSurfaceVariant}
              value={contactSearch}
              onChangeText={setContactSearch}
            />
            <View style={styles.contactList}>
              {filteredContacts.map((c) => {
                const fn = c.name.split(' ').slice(1).join(' ') || c.name.split(' ')[0];
                const selected = selectedContact?.id === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.contactRow, selected && { borderColor: C.primary, backgroundColor: C.primaryContainer + '40' }]}
                    onPress={() => { setSelectedContact(c); setStep(2); }}
                    activeOpacity={0.8}
                  >
                    <Avatar uri={c.avatar_url} name={c.name} size="sm" />
                    <View style={styles.contactInfo}>
                      <Text style={styles.contactName}>{c.name}</Text>
                      <Text style={styles.contactSub}>{fn}</Text>
                    </View>
                    {selected && <Text style={[styles.checkmark, { color: C.primary }]}>✓</Text>}
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        {/* ── Étape 2 — Occasion ───────────────────────── */}
        {step === 2 && (
          <>
            <Text style={styles.stepTitle}>{selectedContact ? t('aiCards.step2TitleNamed', { name: extractFirstName(selectedContact.name) }) : t('aiCards.step2Title')}</Text>
            <View style={styles.occasionGrid}>
              {CARD_OCCASIONS.map((o) => {
                const active = selectedOccasion === o.value;
                return (
                  <TouchableOpacity
                    key={o.value}
                    style={[styles.occasionChip, active && { borderColor: C.primary, backgroundColor: C.primaryContainer }]}
                    onPress={() => { setSelectedOccasion(o.value); setSelectedStyle(null); }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.occasionEmoji}>{o.emoji}</Text>
                    <Text style={[styles.occasionLabel, active && { color: C.primary }]}>{t(`aiCards.occasions.${o.value}`)}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Option spéciale Anniversaire */}
            {selectedOccasion === 'birthday' && (
              <View style={[styles.birthdayBox, { borderColor: C.primaryContainer, backgroundColor: C.primaryContainer + '40' }]}>
                <Text style={styles.birthdayBoxTitle}>{t('aiCards.bdBoxTitle')}</Text>
                {([
                  ['name', t('aiCards.bdNameOnly')],
                  ['age',  t('aiCards.bdAgeOnly')],
                  ['both', t('aiCards.bdBoth')],
                  ['none', t('aiCards.bdNone')],
                ] as [BirthdayDisplayOption, string][]).map(([val, lbl]) => (
                  <TouchableOpacity
                    key={val}
                    style={[styles.birthdayOption, birthdayDisplay === val && { borderColor: C.primary, backgroundColor: C.primaryContainer }]}
                    onPress={() => setBirthdayDisplay(val)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.birthdayOptionText, birthdayDisplay === val && { color: C.primary }]}>{lbl}</Text>
                    {birthdayDisplay === val && <Text style={[styles.checkmark, { color: C.primary }]}>✓</Text>}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}

        {/* ── Étape 3 — Fond de la carte (paysage / thème) ── */}
        {step === 3 && (
          <>
            <Text style={styles.stepTitle}>{t('aiCards.bgTitle')}</Text>
            <Text style={styles.stepSub}>{t('aiCards.bgSub')}</Text>
            <CardBackgroundPicker value={selectedBg} onChange={setSelectedBg} photoUrl={selectedBgPhoto} onPhotoChange={setSelectedBgPhoto} />
          </>
        )}

        {/* ── Étape 4 — Message IA ─────────────────────── */}
        {step === 4 && (
          <>
            <Text style={styles.stepTitle}>{t('aiCards.step4Title')}</Text>
            <Text style={styles.stepSub}>
              {t('aiCards.step4Sub')}
            </Text>

            {/* Langue du message */}
            <View style={[styles.langSection, { borderColor: C.primaryContainer, backgroundColor: C.primaryContainer + '30' }]}>
              {/* Titre + ℹ️ */}
              <View style={styles.langHeader}>
                <Text style={styles.langTitle}>{t('aiCards.langTitle')}</Text>
                <TouchableOpacity onPress={() => setLangHelpVisible(true)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={styles.langInfoBtn}>ℹ️</Text>
                </TouchableOpacity>
              </View>

              {/* Intro */}
              <Text style={styles.langIntro}>
                {t('aiCards.langIntro')}
              </Text>

              {/* Mode d'emploi dépliable */}
              <TouchableOpacity onPress={() => setLangModeEmploiOpen((v) => !v)} activeOpacity={0.7} style={styles.langModeBtn}>
                <Text style={[styles.langModeBtnText, { color: C.primary }]}>
                  {langModeEmploiOpen ? t('aiCards.langModeBtnClose') : t('aiCards.langModeBtn')}
                </Text>
              </TouchableOpacity>
              {langModeEmploiOpen && (
                <View style={[styles.langModeContent, { borderColor: C.primaryContainer }]}>
                  {(t('aiCards.langModeLines', { returnObjects: true }) as string[]).map((line, i) => (
                    <Text key={i} style={styles.langModeLine}>• {line}</Text>
                  ))}
                </View>
              )}

              {/* Sélecteur de langue */}
              <View style={styles.langGrid}>
                {([
                  { code: 'fr', flag: '🇫🇷' },
                  { code: 'en', flag: '🇬🇧' },
                  { code: 'es', flag: '🇪🇸' },
                  { code: 'it', flag: '🇮🇹' },
                  { code: 'de', flag: '🇩🇪' },
                  { code: 'pt', flag: '🇵🇹' },
                ] as const).map((l) => (
                  <TouchableOpacity
                    key={l.code}
                    style={[styles.langBtn, language === l.code && { borderColor: C.primary, backgroundColor: C.primaryContainer }]}
                    onPress={() => { if (language === l.code) return; setLanguage(l.code); if (message.trim()) handleGenerateMessage({ language: l.code }); }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.langFlag}>{l.flag}</Text>
                    <Text style={[styles.langLabel, language === l.code && { color: C.primary }]}>{t(`aiCards.langLabels.${l.code}`)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Tutoiement / vouvoiement */}
            <View style={[styles.langSection, { borderColor: C.primaryContainer, backgroundColor: C.primaryContainer + '30' }]}>
              <Text style={styles.langTitle}>{t('create.sectionFormality')}</Text>
              <View style={styles.langGrid}>
                {([
                  { value: 'tu' as const, emoji: '🤝', tKey: 'create.formalityTu' },
                  { value: 'vous' as const, emoji: '🎩', tKey: 'create.formalityVous' },
                ]).map((f) => (
                  <TouchableOpacity
                    key={f.value}
                    style={[styles.langBtn, formality === f.value && { borderColor: C.primary, backgroundColor: C.primaryContainer }]}
                    onPress={() => { if (formality === f.value) return; setFormality(f.value); if (message.trim()) handleGenerateMessage({ formality: f.value }); }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.langFlag}>{f.emoji}</Text>
                    <Text style={[styles.langLabel, formality === f.value && { color: C.primary }]}>{t(f.tKey)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Popup ℹ️ langue */}
            {langHelpVisible && (
              <TouchableOpacity
                style={styles.helpOverlay}
                activeOpacity={1}
                onPress={() => setLangHelpVisible(false)}
              >
                <View style={styles.helpPopup}>
                  <Text style={styles.helpPopupTitle}>{t('aiCards.langHelpTitle')}</Text>
                  <Text style={styles.helpPopupBody}>{t('aiCards.langHelpBody')}</Text>
                  <TouchableOpacity onPress={() => setLangHelpVisible(false)} style={[styles.helpPopupClose, { backgroundColor: C.primary }]}>
                    <Text style={styles.helpPopupCloseText}>{t('aiCards.langClose')}</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            )}

            {isGenerating ? (
              <View style={styles.generatingBox}>
                <ActivityIndicator color={C.primary} />
                <Text style={[styles.generatingText, { color: C.primary }]}>{t('aiCards.generating')}</Text>
              </View>
            ) : message ? (
              <View style={[styles.messageBox, { borderColor: C.primaryContainer }]}>
                {isEditing ? (
                  <TextInput
                    style={[styles.messageInput, { borderColor: C.primary }]}
                    value={message}
                    onChangeText={setMessage}
                    multiline
                    autoFocus
                  />
                ) : (
                  <Text style={styles.messageText}>{message}</Text>
                )}
                <View style={styles.messageActions}>
                  <TouchableOpacity
                    style={[styles.msgActionBtn, { borderColor: C.primary }]}
                    onPress={() => setIsEditing((v) => !v)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.msgActionBtnText, { color: C.primary }]}>
                      {isEditing ? t('aiCards.validateBtn') : t('aiCards.editBtn')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.msgActionBtn, { borderColor: Colors.onSurfaceVariant }]}
                    onPress={() => handleGenerateMessage()}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.msgActionBtnText, { color: Colors.onSurfaceVariant }]}>{t('aiCards.regenBtn')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.generateMsgBtn, { backgroundColor: C.primary }]}
                onPress={() => handleGenerateMessage()}
                activeOpacity={0.85}
              >
                <Text style={styles.generateMsgBtnText}>{t('aiCards.generateMsgBtn')}</Text>
              </TouchableOpacity>
            )}
          </>
        )}

        {/* ── Étape 5 — Récapitulatif & envoi ─────────────── */}
        {step === 5 && (
          <>
            <Text style={styles.stepTitle}>{t('aiCards.step5Title')}</Text>
            <Text style={styles.stepSub}>{t('aiCards.step5Sub')}</Text>

            <View style={[styles.recapCard, { borderColor: C.primaryContainer, backgroundColor: C.primaryContainer + '30' }]}>
              <View style={styles.recapRow}>
                <Text style={styles.recapIcon}>👤</Text>
                <View style={styles.recapInfo}>
                  <Text style={styles.recapLabel}>{t('aiCards.recapRecipient')}</Text>
                  <Text style={styles.recapValue}>{selectedContact?.name ?? '—'}</Text>
                </View>
              </View>
              <View style={styles.recapDivider} />
              <View style={styles.recapRow}>
                <Text style={styles.recapIcon}>{selectedOccasionInfo?.emoji ?? '🎉'}</Text>
                <View style={styles.recapInfo}>
                  <Text style={styles.recapLabel}>{t('aiCards.recapOccasion')}</Text>
                  <Text style={styles.recapValue}>{selectedOccasion ? t(`aiCards.occasions.${selectedOccasion}`) : '—'}</Text>
                </View>
              </View>
              <View style={styles.recapDivider} />
              <View style={styles.recapRow}>
                <Text style={styles.recapIcon}>{selectedBg === 'photo' ? '📷' : (CARD_BACKGROUNDS.find((b) => b.slug === selectedBg)?.emoji ?? '🎨')}</Text>
                <View style={styles.recapInfo}>
                  <Text style={styles.recapLabel}>{t('aiCards.recapBg')}</Text>
                  <Text style={styles.recapValue}>{selectedBg === 'photo' ? t('cardBackgrounds.photo') : selectedBg ? t(`cardBackgrounds.${selectedBg}`) : t('cardBackgrounds.none')}</Text>
                </View>
              </View>
              <View style={styles.recapDivider} />
              <View style={styles.recapRow}>
                <Text style={styles.recapIcon}>✍️</Text>
                <View style={styles.recapInfo}>
                  <Text style={styles.recapLabel}>{t('aiCards.recapMessage')}</Text>
                  <Text style={styles.recapValue} numberOfLines={3}>{message.trim() || '—'}</Text>
                </View>
              </View>
            </View>

            <Text style={[styles.stepSub, { marginTop: 8, textAlign: 'center' }]}>
              {t('aiCards.step5Note')}
            </Text>
          </>
        )}


        {/* Bouton pour valider et passer à l'étape suivante — juste sous les choix */}
        <View style={styles.footer}>
        {step === 1 && (
          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: selectedContact ? '#7C3AED' : Colors.surfaceContainerHighest }]}
            onPress={() => selectedContact && setStep(2)}
            activeOpacity={0.85}
            disabled={!selectedContact}
          >
            <Text style={[styles.nextBtnText, !selectedContact && { color: Colors.onSurfaceVariant }]}>
              {t('aiCards.nextOccasion')}
            </Text>
          </TouchableOpacity>
        )}
        {step === 2 && (
          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: selectedOccasion ? '#7C3AED' : Colors.surfaceContainerHighest }]}
            onPress={() => selectedOccasion && setStep(3)}
            activeOpacity={0.85}
            disabled={!selectedOccasion}
          >
            <Text style={[styles.nextBtnText, !selectedOccasion && { color: Colors.onSurfaceVariant }]}>
              {t('aiCards.nextStyle')}
            </Text>
          </TouchableOpacity>
        )}
        {step === 3 && (
          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: '#7C3AED' }]}
            onPress={async () => { await handleGenerateMessage(); setStep(4); }}
            activeOpacity={0.85}
          >
            <Text style={styles.nextBtnText}>
              {t('aiCards.nextMessage')}
            </Text>
          </TouchableOpacity>
        )}
        {step === 4 && (
          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: message.trim() ? '#7C3AED' : Colors.surfaceContainerHighest }]}
            onPress={() => message.trim() && setStep(5)}
            activeOpacity={0.85}
            disabled={!message.trim()}
          >
            <Text style={[styles.nextBtnText, !message.trim() && { color: Colors.onSurfaceVariant }]}>
              {t('aiCards.nextRecap')}
            </Text>
          </TouchableOpacity>
        )}
        {step === 5 && (
          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: '#7C3AED' }, isGeneratingCard && { opacity: 0.6 }]}
            onPress={handleGenerateCard}
            activeOpacity={0.85}
            disabled={isGeneratingCard}
          >
            {isGeneratingCard
              ? <ActivityIndicator color={Colors.white} />
              : <Text style={styles.nextBtnText}>{t('aiCards.generateCardBtn')}</Text>
            }
          </TouchableOpacity>
        )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.surfaceContainerHighest,
  },
  backLink: { justifyContent: 'center', minWidth: 70 },
  backLinkText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },
  headerCenter: { flex: 1, alignItems: 'center' },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.xl,
    color: Colors.onSurface,
  },
  stepIndicator: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },

  // Barre de progression
  progressBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 8,
    position: 'relative',
  },
  progressDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.surfaceContainerHighest,
    zIndex: 1,
  },
  progressFill: {
    position: 'absolute',
    height: 3,
    top: '50%',
    left: '10%',
  },

  scroll: { flex: 1 },
  scrollContent: { padding: Spacing[5], paddingBottom: 120, gap: 16 },

  // Intro
  introCard: {
    borderLeftWidth: 4,
    borderRadius: Radii.lg,
    padding: Spacing[4],
  },
  introText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    lineHeight: 24,
    fontStyle: 'italic',
  },

  // Steps
  stepTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.xl,
    color: Colors.onSurface,
  },
  stepSub: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    lineHeight: 20,
    marginTop: -8,
  },

  // Step 1 — Contacts
  searchInput: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
    borderWidth: 1.5,
    borderRadius: Radii.lg,
    paddingVertical: 10,
    paddingHorizontal: 14,
    color: Colors.onSurface,
    backgroundColor: Colors.white,
  },
  contactList: { gap: 8 },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.white,
    borderRadius: Radii.lg,
    padding: Spacing[3],
    borderWidth: 1.5,
    borderColor: Colors.surfaceContainerHighest,
    ...Shadows.sm,
  },
  contactInfo: { flex: 1 },
  contactName: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.base,
    color: Colors.onSurface,
  },
  contactSub: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
  },
  checkmark: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: 18,
  },

  // Step 2 — Occasions
  occasionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  occasionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: Radii.full,
    borderWidth: 1.5,
    borderColor: Colors.surfaceContainerHighest,
    backgroundColor: Colors.white,
  },
  occasionEmoji: { fontSize: 16 },
  occasionLabel: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
  },
  birthdayBox: {
    borderWidth: 1.5,
    borderRadius: Radii.xl,
    padding: Spacing[4],
    gap: 8,
  },
  birthdayBoxTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.base,
    color: Colors.onSurface,
    marginBottom: 4,
  },
  birthdayOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: Colors.surfaceContainerHighest,
    borderRadius: Radii.lg,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: Colors.white,
  },
  birthdayOptionText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
    color: Colors.onSurface,
  },

  // Step 3 — Styles visuels
  styleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  styleCard: {
    width: '47%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderRadius: Radii.xl,
    borderWidth: 2,
    borderColor: Colors.surfaceContainerHighest,
    backgroundColor: Colors.white,
    gap: 4,
    ...Shadows.sm,
  },
  styleEmoji: { fontSize: 32 },
  styleLabel: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },

  // Step 4 — Message
  generatingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 20,
    justifyContent: 'center',
  },
  generatingText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
  },
  messageBox: {
    borderWidth: 1.5,
    borderRadius: Radii.xl,
    padding: Spacing[4],
    gap: 12,
    backgroundColor: Colors.white,
  },
  messageText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
    color: Colors.onSurface,
    lineHeight: 24,
  },
  messageInput: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
    color: Colors.onSurface,
    lineHeight: 24,
    minHeight: 100,
    borderWidth: 1.5,
    borderRadius: Radii.lg,
    padding: 10,
  },
  messageActions: {
    flexDirection: 'row',
    gap: 10,
  },
  msgActionBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: Radii.full,
    paddingVertical: 8,
    alignItems: 'center',
  },
  msgActionBtnText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
  },
  generateMsgBtn: {
    borderRadius: Radii.full,
    paddingVertical: 14,
    alignItems: 'center',
  },
  generateMsgBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.md,
    color: Colors.white,
  },

  // Step 5 — Envoi
  cardRecap: {
    borderWidth: 1.5,
    borderRadius: Radii.xl,
    padding: Spacing[4],
    gap: 6,
  },
  cardRecapRow: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.base,
    color: Colors.onSurface,
  },
  cardRecapLabel: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    color: Colors.onSurface,
  },
  cardRecapMessage: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    lineHeight: 20,
    paddingTop: 8,
    borderTopWidth: 1,
    marginTop: 4,
    fontStyle: 'italic',
  },
  shareBtn: {
    borderRadius: Radii.full,
    paddingVertical: 14,
    alignItems: 'center',
  },
  shareBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.md,
    color: Colors.white,
  },
  // Réseaux sociaux
  socialSection: { borderWidth: 1.5, borderRadius: Radii.xl, padding: Spacing[4], gap: 10 },
  socialInfo: {
    fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs,
    color: Colors.onSurfaceVariant, lineHeight: 18, fontStyle: 'italic',
  },
  socialRow: { flexDirection: 'row', gap: 10 },
  socialBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, borderWidth: 2, borderRadius: Radii.full,
    paddingVertical: 11, backgroundColor: Colors.white,
  },
  socialBtnEmoji: { fontSize: 18 },
  socialBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base },

  regenBtn: {
    borderWidth: 1.5,
    borderRadius: Radii.full,
    paddingVertical: 12,
    alignItems: 'center',
  },
  regenBtnText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.sm,
  },

  // Step 5 — Récapitulatif
  recapCard: {
    borderWidth: 1.5,
    borderRadius: Radii.xl,
    overflow: 'hidden',
  },
  recapRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: Spacing[4],
  },
  recapIcon: { fontSize: 22, marginTop: 2 },
  recapInfo: { flex: 1 },
  recapLabel: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  recapValue: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.base,
    color: Colors.onSurface,
    lineHeight: 22,
  },
  recapDivider: {
    height: 0.5,
    backgroundColor: Colors.surfaceContainerHighest,
    marginHorizontal: Spacing[4],
  },

  // Langue
  langSection: { borderWidth: 1.5, borderRadius: Radii.xl, padding: Spacing[4], gap: 10 },
  langHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  langTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.base, color: Colors.onSurface },
  langInfoBtn: { fontSize: 18 },
  langIntro: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 20, fontStyle: 'italic' },
  langModeBtn: { alignSelf: 'flex-start' },
  langModeBtnText: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm },
  langModeContent: { borderWidth: 1, borderRadius: Radii.lg, padding: Spacing[3], gap: 6 },
  langModeLine: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant, lineHeight: 18 },
  langGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  langBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingVertical: 8, paddingHorizontal: 12,
    borderRadius: Radii.full, borderWidth: 1.5,
    borderColor: Colors.surfaceContainerHighest, backgroundColor: Colors.white,
  },
  langFlag: { fontSize: 16 },
  langLabel: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: Colors.onSurfaceVariant },
  // Popup aide langue
  helpOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', zIndex: 999,
  },
  helpPopup: {
    backgroundColor: Colors.white, borderRadius: Radii.xl,
    padding: Spacing[5], marginHorizontal: Spacing[5], gap: 12,
    ...Shadows.sm,
  },
  helpPopupTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: Typography.lg, color: Colors.onSurface },
  helpPopupBody: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 20 },
  helpPopupClose: { borderRadius: Radii.full, paddingVertical: 10, alignItems: 'center' },
  helpPopupCloseText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: Colors.white },

  // Footer
  footer: {
    marginTop: Spacing[3],
  },
  nextBtn: {
    borderRadius: Radii.full,
    paddingVertical: 14,
    alignItems: 'center',
  },
  nextBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.md,
    color: Colors.white,
  },
  });
}
