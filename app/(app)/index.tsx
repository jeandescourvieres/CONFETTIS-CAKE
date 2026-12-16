import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
  Modal,
  Linking,
} from 'react-native';
import { MODE_IMAGES } from '../../src/constants/modeImages';
import * as SecureStore from '../../src/utils/storage';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTabScrollToTop } from '../../src/hooks/useTabScrollToTop';
import { homeReturn } from '../../src/utils/scrollRegistry';
import { Button3D } from '../../src/components/ui/Button3D';
import { PhotoCardPave } from '../../src/components/home/PhotoCardPave';
import { PremiumGateModal } from '../../src/components/ui/PremiumGateModal';
import { useRelationBarometer } from '../../src/hooks/useRelationBarometer';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../src/stores/authStore';
import { useUpcomingEvents } from '../../src/hooks/useContacts';
import { useMessages } from '../../src/hooks/useAIGenerate';
import { usePartnerUpcomingEvents, usePartnerName } from '../../src/hooks/useCouple';
import { useUpcomingCustomEvents } from '../../src/hooks/useCustomEvents';
import { useUpcomingReminders } from '../../src/hooks/useReminders';
import { useCreateStore } from '../../src/hooks/../stores/createStore';
import { humanDaysUntil, isUrgent, formatDate } from '../../src/utils/dateHelpers';
import { getUpcomingHolidays } from '../../src/utils/generalHolidays';
import { getCurrentZodiacSign, getContactsInZodiacSeason } from '../../src/utils/zodiac';
import { getNamesForDate } from '../../src/utils/namedays';
import { extractFirstName } from '../../src/utils/nameHelpers';
import { updateWidget } from '../../src/utils/widget';
import { useContacts } from '../../src/hooks/useContacts';
import { Colors, Typography, Spacing, Radii, Shadows, TAB_BAR_CONTENT_HEIGHT } from '../../src/constants/theme';
import { useThemeStore } from '../../src/stores/themeStore';
import { useModesBgStore, textOnBg } from '../../src/stores/modesBgStore';
import { useColors } from '../../src/hooks/useColors';
import { useTablet } from '../../src/hooks/useTablet';
import { SantaGreeting, SnowOverlay, useChristmasJingle } from '../../src/components/ui/ChristmasHero';
import { useWeather } from '../../src/hooks/useWeather';
import { useVoiceCommandStore } from '../../src/stores/voiceCommandStore';
import type { UpcomingEvent } from '../../src/types/models';
import { useTabBarOffset } from '../../src/hooks/useTabBarOffset';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const DICTONS = [
  "Après la pluie, le beau temps.",
  "Mieux vaut tard que jamais.",
  "Les absents ont toujours tort.",
  "Quand le chat n'est pas là, les souris dansent.",
  "L'habit ne fait pas le moine.",
  "Il ne faut pas vendre la peau de l'ours avant de l'avoir tué.",
  "Qui sème le vent récolte la tempête.",
  "Les chiens aboient, la caravane passe.",
  "Pierre qui roule n'amasse pas mousse.",
  "Mieux vaut prévenir que guérir.",
  "Qui va à la chasse perd sa place.",
  "Les bons comptes font les bons amis.",
  "On ne fait pas d'omelette sans casser des œufs.",
  "Il ne faut pas mettre tous ses œufs dans le même panier.",
  "La nuit porte conseil.",
  "Qui trop embrasse mal étreint.",
  "Vouloir, c'est pouvoir.",
  "À chaque jour suffit sa peine.",
  "Le temps, c'est de l'argent.",
  "Loin des yeux, loin du cœur.",
  "Il n'y a pas de fumée sans feu.",
  "Chat échaudé craint l'eau froide.",
  "Les petits ruisseaux font les grandes rivières.",
  "On a souvent besoin d'un plus petit que soi.",
  "L'union fait la force.",
  "Rien ne sert de courir, il faut partir à point.",
  "Aide-toi, le ciel t'aidera.",
  "Tel est pris qui croyait prendre.",
  "Une hirondelle ne fait pas le printemps.",
  "À bon entendeur, salut.",
  "Qui vivra verra.",
  "Rome ne s'est pas faite en un jour.",
  "Tous les chemins mènent à Rome.",
  "La fortune sourit aux audacieux.",
  "Là où il y a une volonté, il y a un chemin.",
];

function getWeatherTheme(emoji: string): { grad: [string, string]; txt: string; sub: string } {
  if (emoji.includes('☀'))  return { grad: ['#FCD34D', '#F97316'], txt: '#7C2D12', sub: 'rgba(124,45,18,0.7)' };
  if (emoji.includes('🌤'))  return { grad: ['#93C5FD', '#3B82F6'], txt: '#1E3A5F', sub: 'rgba(30,58,95,0.7)' };
  if (emoji.includes('⛅'))  return { grad: ['#BAE6FD', '#7DD3FC'], txt: '#0C4A6E', sub: 'rgba(12,74,110,0.7)' };
  if (emoji.includes('☁'))  return { grad: ['#9CA3AF', '#6B7280'], txt: '#fff',    sub: 'rgba(255,255,255,0.7)' };
  if (emoji.includes('🌦'))  return { grad: ['#60A5FA', '#2563EB'], txt: '#fff',    sub: 'rgba(255,255,255,0.7)' };
  if (emoji.includes('🌧'))  return { grad: ['#3B82F6', '#1E40AF'], txt: '#fff',    sub: 'rgba(255,255,255,0.7)' };
  if (emoji.includes('⛈'))  return { grad: ['#4B5563', '#1F2937'], txt: '#fff',    sub: 'rgba(255,255,255,0.7)' };
  if (emoji.includes('❄') || emoji.includes('🌨')) return { grad: ['#E0F2FE', '#BAE6FD'], txt: '#0C4A6E', sub: 'rgba(12,74,110,0.7)' };
  if (emoji.includes('🌫'))  return { grad: ['#D1D5DB', '#9CA3AF'], txt: '#374151', sub: 'rgba(55,65,81,0.7)' };
  if (emoji.includes('🌙'))  return { grad: ['#1E293B', '#0F172A'], txt: '#fff',    sub: 'rgba(255,255,255,0.7)' };
  return                             { grad: ['#6EE7B7', '#059669'], txt: '#064E3B', sub: 'rgba(6,78,59,0.7)' };
}

function getDictonDuJour(): string {
  const start = new Date(new Date().getFullYear(), 0, 0);
  const diff = new Date().getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / 86400000);
  return DICTONS[dayOfYear % DICTONS.length];
}

const HOROSCOPES_FESTIFS: Record<string, string[]> = {
  Bélier:     ["Les planètes annoncent une énergie débordante... et un risque élevé de tout vouloir faire en même temps. Choisissez une chose. Juste une.", "Mars vous pousse vers l'action. Résistez à l'envie d'envoyer un SMS impulsif. Ou pas. C'est votre horoscope après tout.", "Votre chance du jour : 7/10. Votre patience du jour : 2/10. L'équilibre est votre défi cosmique."],
  Taureau:    ["Vénus vous sourit mais votre canapé vous appelle encore plus fort. Écoutez Vénus... après la sieste.", "Les astres indiquent un appétit exceptionnel. Considérez ça comme une recommandation divine.", "Jour propice aux plaisirs terrestres. Gâteau, playlist, plaid. Les planètes approuvent."],
  Gémeaux:    ["Mercure vous donne deux idées géniales simultanément. Commencez par celle qui nécessite le moins de déplacement.", "Votre dualité naturelle est en pleine forme : vous voulez tout et son contraire. C'est charmant et légèrement épuisant.", "Journée idéale pour envoyer un message à quelqu'un que vous n'avez pas contacté depuis trop longtemps."],
  Cancer:     ["La Lune amplifie vos émotions. Une pub de chiot pourrait vous faire pleurer. Prévenez votre entourage.", "Votre intuition est au maximum. Si vous sentez que quelqu'un a besoin d'un message, c'est que c'est vrai.", "Journée cocooning recommandée par l'univers entier. Les astres ont rarement été aussi clairs."],
  Lion:       ["Le Soleil est dans votre signe et vous êtes prêt à briller. Le monde attend votre grand retour. Il l'a toujours attendu.", "Confiance maximale aujourd'hui. Attention : confiance ≠ certitude que votre coiffure est parfaite. Vérifiez quand même.", "Vos proches ont besoin de votre éclat. Envoyez un message pétillant. Vous excellez dans cet art."],
  Vierge:    ["Mercure vous pousse à tout analyser. Rappel : parfois, envoyer le message maintenant vaut mieux que le peaufiner 3 heures.", "Journée idéale pour faire une liste. Puis une autre liste. Puis classer les listes. L'univers vous soutient.", "Votre sens du détail est votre superpouvoir du jour. Mais votre perfectionnisme pourrait vous faire rater le couchant."],
  Balance:    ["Vénus vous rend irrésistible. Le problème : choisir entre deux bonnes options. Comme d'habitude.", "Jour parfait pour écrire à quelqu'un que vous voulez impressionner. L'équilibre cosmique est en votre faveur.", "Les astres recommandent l'harmonie. Peut-être commencer par répondre aux messages en attente depuis 3 semaines."],
  Scorpion:   ["Pluton renforce votre magnétisme. Les gens font exactement ce que vous voulez sans savoir pourquoi. Utilisez ce pouvoir avec sagesse.", "Journée propice aux révélations. Pas forcément des vôtres. Écoutez ce que les gens ne disent pas.", "Votre intensité est à son pic. Idéal pour un message qui marquera les esprits pour les dix prochaines années."],
  Sagittaire: ["Jupiter vous pousse à voir grand. Très grand. Peut-être trop grand. Pensez aussi aux détails, parfois.", "Votre optimisme est contagieux aujourd'hui. Partagez-le : envoyez un message qui fait sourire.", "Les astres annoncent une envie soudaine d'aventure. Une sortie imprévue suffit. Votre lit peut attendre."],
  Capricorne: ["Saturne récompense vos efforts. Si vous n'avez pas fait d'efforts, Saturne est déçu mais compréhensif.", "Journée productive selon les astres. 'Productive' peut inclure regarder des vidéos de chats. L'univers est flexible.", "Votre sérieux naturel est un atout. Mais aujourd'hui, permettez-vous un message complètement décalé à un proche."],
  Verseau:   ["Uranus vous pousse vers l'originalité. Vous étiez déjà original. Maintenant vous l'êtes encore plus. Félicitations.", "Journée idéale pour une idée folle. Gardez-en une pour demain. Votre entourage a besoin de s'adapter.", "Les astres vous conseillent de contacter quelqu'un de façon inattendue. Un message surprise, version cosmique."],
  Poissons:  ["Neptune amplifie votre créativité. Vous avez 47 idées. Notez-en au moins une avant de vous rendormir.", "Journée rêveuse garantie. L'avantage : les messages que vous écrivez aujourd'hui sont poétiques sans effort.", "Votre empathie est maximale. Vous sentez exactement ce dont vos proches ont besoin. Agissez sur cette intuition."],
};

function getHoroscopeFestif(signName: string): string {
  const predictions = HOROSCOPES_FESTIFS[signName] ?? HOROSCOPES_FESTIFS['Balance'];
  const start = new Date(new Date().getFullYear(), 0, 0);
  const dayOfYear = Math.floor((new Date().getTime() - start.getTime()) / 86400000);
  return predictions[dayOfYear % predictions.length];
}

const INTRO_DISMISSED_KEY = 'cc_home_intro_dismissed';
const HOME_MODE_KEY       = 'cc_home_mode';
const WELCOME_SIMPLE_KEY  = 'cc_welcome_simple';

// INTRO_ACCORDION est construit dans HomeScreen via useMemo (introAccordion) pour prendre en charge l'i18n
// [emoji, index de clé i18n introAcc{n}] — l'ordre d'affichage est celui du tableau
const INTRO_ACCORDION_ITEMS: [string, number][] = [['💌', 0], ['✨', 1], ['📨', 8], ['📅', 2], ['🐾', 3], ['🎁', 4], ['🎙️', 5], ['🎨', 6], ['⚙️', 7]];

const INTRO_FEATURES: { emoji: string; tKey?: string; rich?: 'no-fautes' }[] = [
  { emoji: '🎁', tKey: 'introFeat0' },
  { emoji: '✨', tKey: 'introFeat1' },
  { emoji: '✅', rich: 'no-fautes' },
  { emoji: '🎁', tKey: 'introFeat3' },
  { emoji: '🎴', tKey: 'introFeat4' },
  { emoji: '🤖', tKey: 'introFeat5' },
  { emoji: '⏰', tKey: 'introFeat6' },
  { emoji: '💑', tKey: 'introFeat7' },
  { emoji: '🌟', tKey: 'introFeat8' },
];

// ── Confetti décoratif ────────────────────────────────────────────────────────
const CONFETTI = ['💜', '🎉', '✨', '🎁', '💛', '🌸', '⭐', '🎁'];

function ConfettiBar() {
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  return (
    <View style={styles.confettiBar} pointerEvents="none">
      {CONFETTI.map((c, i) => (
        <Text
          key={i}
          style={[
            styles.confettiItem,
            { top: Math.sin(i * 1.3) * 18 + 10, left: (i / CONFETTI.length) * (SCREEN_WIDTH - 40) },
          ]}
        >
          {c}
        </Text>
      ))}
    </View>
  );
}

// ── Ligne événement (liste verticale) ─────────────────────────────────────────
function EventRow({ event, onPress, onCreate }: {
  event: UpcomingEvent;
  onPress: () => void;
  onCreate?: () => void;
}) {
  const { t } = useTranslation();
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const urgent = isUrgent(event.daysUntil);
  const initials = event.contact.name
    .split(' ')
    .slice(0, 2)
    .map((w: string) => w[0]?.toUpperCase() ?? '')
    .join('');
  const isBirthday = event.eventType === 'birthday';

  return (
    <TouchableOpacity
      style={[styles.eventRow, urgent && styles.eventRowUrgent]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.eventAvatar, urgent && styles.eventAvatarUrgent]}>
        <Text style={styles.eventAvatarText}>{initials}</Text>
        {urgent && (
          <View style={styles.eventBadge}>
            <Text style={styles.eventBadgeText}>🔥</Text>
          </View>
        )}
      </View>

      <View style={styles.eventInfo}>
        <Text style={styles.eventName} numberOfLines={1}>{event.contact.name}</Text>
        <Text style={[styles.eventDays, urgent && styles.eventDaysUrgent]}>
          {isBirthday && event.contact.birthday
            ? `Né·e le ${formatDate(event.contact.birthday, 'd MMMM yyyy')} · ${humanDaysUntil(event.daysUntil, t)}`
            : humanDaysUntil(event.daysUntil, t)}
        </Text>
      </View>

      {urgent && onCreate ? (
        <TouchableOpacity
          style={styles.createBtn}
          onPress={(e) => { e.stopPropagation(); onCreate(); }}
          activeOpacity={0.85}
        >
          <Text style={styles.createBtnText}>{t('home.createWithAI')}</Text>
        </TouchableOpacity>
      ) : (
        <Text style={styles.eventChevron}>›</Text>
      )}
    </TouchableOpacity>
  );
}

// ── Section header ─────────────────────────────────────────────────────────────
function SectionHeader({ title, action, onAction }: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && onAction && (
        <TouchableOpacity onPress={onAction}>
          <Text style={styles.seeAll}>{action}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ── Quick action button ────────────────────────────────────────────────────────
function QuickAction({ emoji, label, onPress, accent }: {
  emoji: string;
  label: string;
  onPress: () => void;
  accent?: boolean;
}) {
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const { width, gridColumns } = useTablet();
  const quickActionWidth = (width - Spacing[4] * 2 - 8 * (gridColumns - 1)) / gridColumns;
  return (
    <TouchableOpacity
      style={[styles.quickAction, { width: quickActionWidth }, accent && styles.quickActionAccent]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={styles.quickActionEmoji}>{emoji}</Text>
      <Text style={[styles.quickActionLabel, accent && styles.quickActionLabelAccent]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ── Boutons d'accès rapide triés par ordre alphabétique (hors « Créer un message », épinglé en tête) ──
type QuickItem = { emoji: string; label: string; onPress: () => void };

function SortedQuickActions({ items }: { items: QuickItem[] }) {
  const { i18n } = useTranslation();
  const sorted = useMemo(() => {
    // Clé de tri : sans retour à la ligne ni article d'introduction (« Le Non-Anniversaire » → N, « Mes contacts » → C)
    const sortKey = (label: string) =>
      label.replace(/\n/g, ' ').replace(/^(le|la|les|l'|ton|tes|mon|mes|un|une)\s+/i, '');
    return [...items].sort((a, b) => sortKey(a.label).localeCompare(sortKey(b.label), i18n.language, { sensitivity: 'base' }));
  }, [items, i18n.language]);
  return (
    <>
      {sorted.map((item) => (
        <QuickAction key={item.label + item.emoji} emoji={item.emoji} label={item.label} onPress={item.onPress} />
      ))}
    </>
  );
}
// ── Carte message récent ───────────────────────────────────────────────────────
function RecentMessageCard({ contactName, format, status, date, onPress }: {
  contactName: string;
  format: string;
  status: string;
  date: string;
  onPress: () => void;
}) {
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const formatEmoji: Record<string, string> = { song: '🎵', poem: '✍️', message: '💬', joke: '✨' };
  const d = new Date(date);
  const dateLabel = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
    + ' · '
    + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return (
    <TouchableOpacity style={styles.recentCard} onPress={onPress} activeOpacity={0.8}>
      <Text style={styles.recentEmoji}>{formatEmoji[format] ?? '💬'}</Text>
      <View style={styles.recentInfo}>
        <Text style={styles.recentName}>{contactName}</Text>
        <Text style={styles.recentDate}>{dateLabel}</Text>
      </View>
      <Text style={styles.recentArrow}>›</Text>
    </TouchableOpacity>
  );
}

// ── Empty section placeholder ──────────────────────────────────────────────────
function EmptySection({ emoji, text, btnLabel, onPress }: {
  emoji: string;
  text: string;
  btnLabel?: string;
  onPress?: () => void;
}) {
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  return (
    <View style={styles.emptySection}>
      <Text style={styles.emptySectionEmoji}>{emoji}</Text>
      <Text style={styles.emptySectionText}>{text}</Text>
      {btnLabel && onPress && (
        <TouchableOpacity style={styles.emptySectionBtn} onPress={onPress}>
          <Text style={styles.emptySectionBtnText}>{btnLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ── Carte d'intro (masquable) ─────────────────────────────────────────────────
function IntroCard({ onHelp, onDismiss }: { onHelp: () => void; onDismiss: () => void }) {
  const C = useColors();
  const { t } = useTranslation();
  const styles = useMemo(() => makeStyles(C), [C]);
  return (
    <View style={styles.introCard}>
      <View style={styles.introHeader}>
        <Text style={styles.introTitle}>{t('home.introCardTitle')}</Text>
        <TouchableOpacity onPress={onDismiss} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.introDismissBtn}>✕</Text>
        </TouchableOpacity>
      </View>
      {INTRO_FEATURES.map((f, i) => (
        <View key={i} style={styles.introRow}>
          <Text style={styles.introEmoji}>{f.emoji}</Text>
          {f.rich === 'no-fautes' ? (
            <Text style={styles.introText}>
              {t('home.introNoFautePre')}
              <Text style={{ textDecorationLine: 'line-through', color: '#e53935', fontFamily: 'BeVietnamPro_700Bold' }}>{t('home.introNoFauteWrong')}</Text>
              {'  '}
              <Text style={{ color: '#2E7D32', fontFamily: 'BeVietnamPro_700Bold' }}>{t('home.introNoFauteRight')}</Text>
              {t('home.introNoFautePost')}
            </Text>
          ) : (
            <Text style={styles.introText}>{f.tKey ? t(`home.${f.tKey}`) : ''}</Text>
          )}
        </View>
      ))}
      <TouchableOpacity style={styles.introHelpBtn} onPress={onHelp} activeOpacity={0.8}>
        <Text style={[styles.introHelpBtnText, { color: C.primary }]}>{t('home.introGuideBtn')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── Bouton de rappel (quand IntroCard masquée) ────────────────────────────────
function IntroCardHint({ onShow }: { onShow: () => void }) {
  const C = useColors();
  const { t } = useTranslation();
  const styles = useMemo(() => makeStyles(C), [C]);
  return (
    <TouchableOpacity style={styles.introHint} onPress={onShow} activeOpacity={0.75}>
      <Text style={[styles.introHintText, { color: C.primary }]}>{t('home.introCardTitle')}</Text>
      <Text style={[styles.introHintChevron, { color: C.primary }]}>›</Text>
    </TouchableOpacity>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function HomeScreen() {
  useChristmasJingle();
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const { isTablet } = useTablet();
  const rawRouter = useRouter();
  // Chaque navigation lancée depuis l'accueil mémorise la position de défilement :
  // au retour (bouton Retour), on retrouve le bouton sur lequel on a cliqué.
  const router = useMemo(() => {
    const remember = () => { homeReturn.keep = true; homeReturn.y = scrollYRef.current; };
    return {
      ...rawRouter,
      push: ((...args: any[]) => { remember(); return (rawRouter.push as any)(...args); }) as typeof rawRouter.push,
      navigate: ((...args: any[]) => { remember(); return (rawRouter.navigate as any)(...args); }) as typeof rawRouter.navigate,
    };
  }, [rawRouter]);
  const { t, i18n } = useTranslation();
  const profile = useAuthStore((s) => s.profile);
  const appTheme = useThemeStore((s) => s.theme);
  const modesBg = useModesBgStore((s) => s.color);
  const premiumBg = useModesBgStore((s) => s.premiumColor);
  const modesText = (() => { const h = modesBg.replace('#', ''); const n = parseInt(h, 16); const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)); return lum > 140 ? '#1F1147' : '#FFFFFF'; })();
  useEffect(() => { useModesBgStore.getState().load(); }, []);
  const events = useUpcomingEvents(15);
  const partnerEvents = usePartnerUpcomingEvents(15);
  const partnerName = usePartnerName();
  const { data: contacts = [] } = useContacts();
  const { data: messages = [] } = useMessages();
  const customEvents = useUpcomingCustomEvents(365);
  const upcomingHolidaysCount = useMemo(() => getUpcomingHolidays(365).length, []);
  const introAccordion = useMemo(
    () => INTRO_ACCORDION_ITEMS.map(([emoji, i]) => ({
      emoji,
      title: t(`home.introAcc${i}Title`),
      body: t(`home.introAcc${i}Body`),
    })),
    [t],
  );
  const { reset, setContact, setOccasion } = useCreateStore();
  const scrollRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);
  const startCardRef = useRef<View>(null);
  const pendingStartScroll = useRef(false);
  // Position à retrouver au retour d'un bouton : la page (surtout en mode complet) met un moment à se remettre en place,
  // on re-applique donc la position à chaque changement de taille du contenu, jusqu'à ce que Jean refasse défiler.
  const restoreYRef = useRef<number | null>(null);
  const restoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useTabScrollToTop('index', () => scrollRef.current?.scrollTo({ y: 0, animated: false }));
  useFocusEffect(useCallback(() => {
    const keepPosition = homeReturn.keep;
    homeReturn.keep = false;
    if (keepPosition) {
      const y = homeReturn.y;
      restoreYRef.current = y;
      if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current);
      restoreTimerRef.current = setTimeout(() => { restoreYRef.current = null; }, 2500);
      [0, 80, 250, 600].forEach((d) => setTimeout(() => {
        if (restoreYRef.current === null) return;
        try { scrollRef.current?.scrollTo({ y: restoreYRef.current, animated: false }); } catch { /* silent */ }
      }, d));
    } else {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
    if (pendingStartScroll.current) {
      pendingStartScroll.current = false;
      setTimeout(() => {
        try {
          startCardRef.current?.measureLayout(scrollRef.current as any, (_x: number, y: number) => {
            scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: false });
          }, () => {});
        } catch { /* silent */ }
      }, 150);
    }
    // Réinitialise tous les accordéons à chaque arrivée sur la home (sauf retour d'un bouton : on garde la mise en page)
    if (keepPosition) return;
    setBriefsOpen(false);
    setWeatherOpen(false);
    setWeatherCardOpen(false);
    setAnimalCardOpen(false);
    setMorseCardOpen(false);
    setBarometerCardOpenFull(false);
    setRecentMessagesOpen(false);
    setFeatAccordionOpen(null);
    setDictonOpen(false);
    setAdvancedWelcomeDismissed(false);
  }, []));

  const [introVisible, setIntroVisible] = useState(true);
  const [homeMode, setHomeMode] = useState<'simple' | 'advanced'>('simple');
  const [showSimpleWelcome, setShowSimpleWelcome] = useState(true);
  const [featAccordionOpen, setFeatAccordionOpen] = useState<number | null>(null);

  useEffect(() => {
    SecureStore.getItemAsync(INTRO_DISMISSED_KEY).then((val) => {
      if (val === 'true') setIntroVisible(false);
    });
    SecureStore.getItemAsync(HOME_MODE_KEY).then((val) => {
      if (val === 'advanced') setHomeMode('advanced');
    });
    SecureStore.getItemAsync(WELCOME_SIMPLE_KEY).then((val) => {
      if (val === 'closed') setShowSimpleWelcome(false);
    });
    SecureStore.getItemAsync('cc_quick_open').then((val) => { if (val === 'open') setQuickOpen(true); });
    SecureStore.getItemAsync('cc_quicknav_open').then((val) => { if (val === 'open') setQuickNavOpen(true); });
  }, []);

  const [premiumGateVisible, setPremiumGateVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const tabBarOffset = useTabBarOffset();
  // Aperçu Premium : un utilisateur gratuit peut VOIR l'accueil Premium, sans rien pouvoir toucher
  const premiumPreview = homeMode === 'advanced' && profile?.plan !== 'premium';

  const toggleHomeMode = useCallback(async () => {
    const next = homeMode === 'simple' ? 'advanced' : 'simple';
    setHomeMode(next);
    // L'aperçu (utilisateur gratuit) n'est jamais mémorisé : au prochain lancement, retour au mode Starter
    await SecureStore.setItemAsync(HOME_MODE_KEY, next === 'advanced' && profile?.plan !== 'premium' ? 'simple' : next);
    // Toujours remonter en haut pour voir la carte de bienvenue
    setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), 50);
  }, [homeMode, profile?.plan]);

  const [briefsOpen, setBriefsOpen] = useState(false);
  const [startSlide, setStartSlide] = useState(0);
  const [startCarouselW, setStartCarouselW] = useState(0);
  const startScrollRef = useRef<ScrollView>(null);
  const [horoscopeHelpVisible, setHoroscopeHelpVisible] = useState(false);
  const [animalInfoVisible, setAnimalInfoVisible] = useState(false);
  const [premiumInfo, setPremiumInfo] = useState<null | { title: string; body: string; image: any }>(null);
  const [morseInfoVisible, setMorseInfoVisible] = useState(false);
  const [reminderInfoVisible, setReminderInfoVisible] = useState(false);
  const [weatherOpen, setWeatherOpen] = useState(false);
  const [weatherCardOpen, setWeatherCardOpen] = useState(false);
  const [dictonOpen, setDictonOpen] = useState(false);
  const [animalCardOpen, setAnimalCardOpen] = useState(false);
  const [childCardOpen, setChildCardOpen] = useState(false);
  const [agendaOpen, setAgendaOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickNavOpen, setQuickNavOpen] = useState(false);
  const [voiceMoreOpen, setVoiceMoreOpen] = useState(false);
  const [modesFreeOpen, setModesFreeOpen] = useState(true);
  const [modesFullOpen, setModesFullOpen] = useState(false);
  const [premiumModesOpen, setPremiumModesOpen] = useState(true);
  const [morseCardOpen, setMorseCardOpen] = useState(false);
  const [barometerCardOpenFull, setBarometerCardOpenFull] = useState(false);
  const toggleBarometerCardFull = () => {
    const y = scrollYRef.current;
    setBarometerCardOpenFull(v => !v);
    setTimeout(() => {
      try { scrollRef.current?.scrollTo({ y, animated: false }); } catch { /* silent */ }
    }, 30);
  };
  const [recentMessagesOpen, setRecentMessagesOpen] = useState(false);
  const toggleRecentMessagesCard = () => {
    const y = scrollYRef.current;
    setRecentMessagesOpen(v => !v);
    setTimeout(() => {
      try { scrollRef.current?.scrollTo({ y, animated: false }); } catch { /* silent */ }
    }, 30);
  };
  const [advancedWelcomeDismissed, setAdvancedWelcomeDismissed] = useState(false);
  useEffect(() => {
    // Brèves toujours fermées au démarrage (pas de restauration SecureStore)
  }, []);

  // Fête du jour
  const todayMmdd = useMemo(() => {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${mm}-${dd}`;
  }, []);
  const todayNames = useMemo(() => getNamesForDate(todayMmdd), [todayMmdd]);
  const handleDismissIntro = useCallback(async () => {
    setIntroVisible(false);
    await SecureStore.setItemAsync(INTRO_DISMISSED_KEY, 'true');
  }, []);
  const handleShowIntro = useCallback(async () => {
    setIntroVisible(true);
    await SecureStore.deleteItemAsync(INTRO_DISMISSED_KEY);
  }, []);

  // Mise à jour du widget Android à chaque chargement des événements
  useEffect(() => {
    if (!events.length) return;
    const widgetEvents = events
      .filter((e) => e.daysUntil >= 0 && e.daysUntil <= 60)
      .slice(0, 10)
      .map((e) => ({
        type: e.eventType === 'birthday' ? 'birthday' as const : 'nameday' as const,
        name: e.contact.name.split(' ')[0],
        days: e.daysUntil,
      }));
    updateWidget(widgetEvents);
  }, [events]);

  // Tous les événements — pour le tagline hero (résumé global)
  const allBirthdayEvents = events.filter((e) => e.eventType === 'birthday');
  const allNameDayEvents  = events.filter((e) => e.eventType === 'name_day');
  const urgentBirthdayEvents = allBirthdayEvents.filter((e) => isUrgent(e.daysUntil));
  const urgentNameDayEvents  = allNameDayEvents.filter((e) => isUrgent(e.daysUntil));
  const urgentBirthdays = urgentBirthdayEvents.length;
  const urgentNameDays  = urgentNameDayEvents.length;
  // Événements à partir de J+2 — pour le bloc résumé "Dans les jours qui viennent"
  const birthdayEvents = events.filter((e) => e.eventType === 'birthday' && e.daysUntil > 1);
  const nameDayEvents  = events.filter((e) => e.eventType === 'name_day'  && e.daysUntil > 1);
  const recentSent   = messages.filter((m) => m.status === 'sent').slice(0, 3);
  const recentDrafts = messages.filter((m) => m.status === 'draft').slice(0, 3);

  // Événements aujourd'hui ou demain
  const imminentEvents = events.filter((e) => e.daysUntil <= 1);

  // Événements custom urgents (dans les 15 prochains jours)
  const urgentCustomEvents = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return customEvents.filter((e) => {
      const [y, mo, d] = e.event_date.split('-').map(Number);
      const diff = Math.round((new Date(y, mo - 1, d).getTime() - today.getTime()) / 86400000);
      return diff >= 0 && diff <= 15;
    });
  }, [customEvents]);

  // Rappels personnels à venir
  const upcomingReminders = useUpcomingReminders(15);
  const imminentReminders = upcomingReminders.filter((r) => r.daysUntil <= 1);
  const urgentReminders = upcomingReminders.filter((r) => isUrgent(r.daysUntil));

  const { weather, loading: weatherLoading, permissionDenied: weatherPermissionDenied } = useWeather();
  const barometerContacts = useRelationBarometer();

  const firstName = profile?.full_name?.split(' ')[0] ?? 'toi';
  const greeting = getGreeting(firstName, t);
  const greetingEmojis = getGreetingEmojis();
  // Symbole de part et d'autre du bouton « Voir » : météo réelle si disponible, sinon symbole de l'heure
  const greetingSymbol = weather?.emoji ?? getGreetingSymbol();

  const customEventsTodayCount = useMemo(() => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return urgentCustomEvents.filter((e) => e.event_date === todayStr).length;
  }, [urgentCustomEvents]);

  const countToday = (list: { daysUntil: number }[]) => list.filter((e) => e.daysUntil === 0).length;
  const tagline = buildTagline(
    { total: urgentBirthdays, today: countToday(urgentBirthdayEvents) },
    { total: urgentNameDays, today: countToday(urgentNameDayEvents) },
    {
      total: urgentCustomEvents.length + urgentReminders.length,
      today: customEventsTodayCount + countToday(urgentReminders),
    },
    t,
  );

  const handleEventPress = useCallback(
    (event: UpcomingEvent) => router.push(`/(app)/contact/${event.contact.id}` as never),
    [router],
  );

  const handleCreate = useCallback(
    (event: UpcomingEvent) => {
      router.push({
        pathname: '/(app)/create',
        params: { contactId: event.contact.id },
      } as never);
    },
    [router],
  );

  // Contacts en saison zodiacale
  const zodiacSeasonContacts = useMemo(() => getContactsInZodiacSeason(contacts), [contacts]);
  const currentZodiacSign = useMemo(() => getCurrentZodiacSign(), []);

  // Lance le générateur depuis l'accueil (choix du mode sur create/index)
  const handleQuickSend = useCallback(
    (event: UpcomingEvent) => {
      reset();
      setContact(event.contact.id, event.contact.name, event.contact.relation);
      setOccasion(event.eventType === 'birthday' ? 'birthday' : 'nameday');
      router.push({
        pathname: '/(app)/create',
        params: { contactId: event.contact.id },
      } as never);
    },
    [reset, setContact, setOccasion, router],
  );

  const handleReminder = useCallback(
    (event: UpcomingEvent) => {
      const isBirthday = event.eventType === 'birthday';
      const title = t(isBirthday ? 'agenda.reminderTitleBirthday' : 'agenda.reminderTitleNameday', {
        name: extractFirstName(event.contact.name),
      });
      router.push({
        pathname: '/(app)/reminders/new',
        params: {
          editTitle: title,
          editContactId: event.contact.id,
          editRecurrence: 'yearly',
          editMonth: String(event.date.getMonth() + 1),
          editDayOfMonth: String(event.date.getDate()),
        },
      } as never);
    },
    [router, t],
  );

  // Modes d'envoi : pavé Starter (vert) + pavé Premium (violet) — affichés sur les deux accueils
  const sendModesGroups = [
              { key: 'free', title: t('home.modesFreeTitle'), color: '#059669', open: modesFreeOpen, toggle: () => setModesFreeOpen(v => !v), hook: '', intro: t('home.modesFreeIntro'), full: false, tiles: [
                { emoji: '✏️', label: t('home.tileManual'),   image: MODE_IMAGES.tileManual, go: () => router.push({ pathname: '/(app)/create', params: { fromGuide: '1', startMode: 'manual' } } as never) },
                { emoji: '📋', label: t('home.tileTemplate'), image: MODE_IMAGES.tileTemplate, go: () => router.push({ pathname: '/(app)/create', params: { fromGuide: '1', startMode: 'template' } } as never) },
                { emoji: '😎', image: MODE_IMAGES.tileYouth, label: t('home.tileYouth'),    go: () => router.push({ pathname: '/(app)/create', params: { fromGuide: '1', startMode: 'youth' } } as never) },
                { emoji: '✨', label: t('home.tileAi'),       image: MODE_IMAGES.tileAi, go: () => router.push({ pathname: '/(app)/create', params: { fromGuide: '1', startMode: 'ai' } } as never) },
                { emoji: '🎊', label: t('home.tileFestive'),  image: MODE_IMAGES.tileFestive, go: () => router.push('/(app)/cards/' as never) },
                { emoji: '🔐', label: t('home.tileMorse'),    image: MODE_IMAGES.tileMorse, go: () => router.push({ pathname: '/(app)/cards', params: { morse: '1' } } as never) },
                { emoji: '🎈', label: t('home.tileUnbirthday'), image: MODE_IMAGES.tileUnbirthday, go: () => router.push('/(app)/unbirthday' as never) },
              ] },
              { key: 'full', title: t('home.modesFullTitle'), color: '#7C3AED', open: modesFullOpen, toggle: () => setModesFullOpen(v => !v), hook: t('home.modesFullHook'), intro: t('home.modesFullIntro'), full: true, tiles: [
                { emoji: '🎙️', label: t('home.tileVoice'),      image: MODE_IMAGES.tileVoice, go: () => router.push({ pathname: '/(app)/create', params: { fromGuide: '1', vocal: '1' } } as never) },
                { emoji: '🎨', label: t('home.tileAiCard'), image: MODE_IMAGES.tileAiCard, go: () => router.push('/(app)/cards/ai-create' as never) },
                { emoji: '📸', label: t('home.tilePhotoHome'),      image: MODE_IMAGES.tilePhoto, go: () => router.push('/(app)/photo-card' as never) },
                { emoji: '🧒', label: t('home.tileChild'),      image: MODE_IMAGES.tileChild, go: () => router.push({ pathname: '/(app)/create', params: { childMode: '1' } } as never) },
                { emoji: '🐾', label: t('home.tileAnimal'),     image: MODE_IMAGES.tileAnimal, go: () => setAnimalInfoVisible(true) },
              ] },
  ];
  // Starter : un clic sur une tuile du bloc Premium ouvre une fenêtre qui décrit la fonction (au lieu d'ouvrir le mode)
  const openPremiumInfo = (tile: any) => {
    if (tile.label === t('home.tileAnimal')) { setAnimalInfoVisible(true); return; }
    const map: Record<string, string> = { [t('home.tileVoice')]: 'Voice', [t('home.tileAiCard')]: 'AiCard', [t('home.tilePhotoHome')]: 'Photo', [t('home.tileChild')]: 'Child' };
    const k = map[tile.label];
    if (!k) { tile.go(); return; }
    setPremiumInfo({ title: t('home.premiumInfo' + k + 'Title'), body: t('home.premiumInfo' + k + 'Body'), image: tile.image });
  };
  const sendModesBlock = (
    <>
            {sendModesGroups.map((g) => (
              <View key={g.key} style={{ marginTop: 12, marginHorizontal: 16, backgroundColor: '#FFFFFF', borderRadius: Radii.xl, borderWidth: 3, borderColor: g.color, padding: Spacing[3], gap: 8 }}>
                <TouchableOpacity onPress={g.toggle} activeOpacity={0.85}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: g.color, flex: 1 }}>{g.title}</Text>
                    <View style={{ backgroundColor: g.color, borderRadius: Radii.full, paddingVertical: 2, paddingHorizontal: 10 }}>
                      <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 12, color: '#fff' }}>{g.full ? t('home.modesFullBadge') : t('home.modesFreeBadge')}</Text>
                    </View>
                    <Text style={{ color: g.color, fontSize: 18, fontWeight: '700' }}>{g.open ? '▲' : '▼'}</Text>
                  </View>
                  {!g.open && g.hook ? (
                    <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: '#374151', marginTop: 6, lineHeight: 20 }}>{g.hook}</Text>
                  ) : null}
                </TouchableOpacity>
                {g.full && !i18n.exists('home.modesFullL1') ? (
                  <View style={{ alignSelf: 'flex-start', backgroundColor: g.color + '22', borderRadius: Radii.full, paddingVertical: 4, paddingHorizontal: 12 }}>
                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: g.color }}>{t('home.modesFullPlus')}</Text>
                  </View>
                ) : null}
                {g.open && !g.full && i18n.exists('home.modesFreeNewTitle') ? (
                  <View style={{ gap: 8 }}>
                    <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.base, color: g.color, lineHeight: 23 }}>{t('home.modesFreeNewTitle')}</Text>
                    {[1, 2, 3].map((n) => (
                      <View key={n} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: g.color + '12', borderRadius: Radii.md, padding: 10 }}>
                        <Text style={{ fontSize: 22 }}>{t(`home.modesFreeNew${n}Emoji`)}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#1F1147', lineHeight: 19 }}>{t(`home.modesFreeNew${n}Title`)}</Text>
                          <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#374151', lineHeight: 19 }}>{t(`home.modesFreeNew${n}`)}</Text>
                        </View>
                      </View>
                    ))}
                    <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: g.color, lineHeight: 20 }}>{t('home.modesFreeNewHint')}</Text>
                  </View>
                ) : g.open && g.full && i18n.exists('home.modesFullNewTitle') ? (
                  <View style={{ gap: 4 }}>
                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#1F1147', lineHeight: 22 }}>{t('home.modesFullNewTitle')}</Text>
                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#374151', lineHeight: 20 }}>{t('home.modesFullNewList')}</Text>
                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#374151', lineHeight: 20 }}>{t('home.modesFullNewFun')}</Text>
                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#6B7280', lineHeight: 20, fontStyle: 'italic' }}>{t('home.modesFullNewHint')}</Text>
                  </View>
                ) : g.open && i18n.exists(`home.modes${g.full ? 'Full' : 'Free'}L1`) ? (
                  <View style={{ gap: 8 }}>
                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#1F1147' }}>{t(`home.modes${g.full ? 'Full' : 'Free'}Lead`)}</Text>
                    {(g.full ? [1, 2, 3, 4] : [1, 2, 3]).map((n) => {
                      const k = `home.modes${g.full ? 'Full' : 'Free'}L${n}`;
                      return (
                        <View key={n} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: g.color + '12', borderRadius: Radii.md, padding: 10 }}>
                          <Text style={{ fontSize: 22 }}>{t(`${k}Emoji`)}</Text>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: g.color }}>{t(`${k}Title`)}</Text>
                            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#374151', lineHeight: 19 }}>{t(k)}</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ) : g.open && g.intro ? (
                  <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#374151', lineHeight: 20 }}>{g.intro}</Text>
                ) : null}
                {g.open && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: g.key === 'free' ? 12 : 16, backgroundColor: g.key === 'free' ? modesBg : premiumBg, borderRadius: Radii.lg, padding: g.key === 'free' ? 10 : 16 }}>
                    {g.tiles.map((tile, idx) => (
                      <TouchableOpacity key={tile.label} onPress={g.key === 'full' ? () => openPremiumInfo(tile) : tile.go} activeOpacity={0.85}
                        style={[g.tiles.length % 2 === 1 && idx === g.tiles.length - 1 ? { marginLeft: 'auto', marginRight: 'auto' } : null, true ? { width: g.key === 'free' ? '49%' : '47%', minHeight: 84, backgroundColor: g.key === 'free' ? modesBg : premiumBg, borderRadius: Radii.lg, borderWidth: 0, padding: 0, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }
                          : { width: '48%', minHeight: 84, backgroundColor: g.color + '18', borderRadius: Radii.lg, borderWidth: 2, borderColor: g.color, padding: 10, alignItems: 'center', justifyContent: 'center', gap: 4 }]}>
                        {(tile as any).image
                          ? <Image source={(tile as any).image} style={{ width: '100%', height: 104, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 }} resizeMode="cover" />
                          : <Text style={{ fontSize: 26 }}>{tile.emoji}</Text>}
                        <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: textOnBg(g.key === 'free' ? modesBg : premiumBg), textAlign: 'center', paddingTop: 3, paddingBottom: 1, paddingHorizontal: 6 }}>{tile.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            ))}
    </>
  );

  // Accueil Premium : un seul pavé — modes Starter (vert) puis modes réservés au Premium (violet)
  const renderModeTiles = (tiles: any[]) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
      {tiles.map((tile) => (
        <TouchableOpacity key={tile.label} onPress={tile.go} activeOpacity={0.85}
          style={{ width: '49%', minHeight: 84, backgroundColor: premiumBg, borderRadius: Radii.lg, borderWidth: 0, padding: 0, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          {tile.image
            ? <Image source={tile.image} style={{ width: '100%', height: 104, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 }} resizeMode="cover" />
            : <Text style={{ fontSize: 26 }}>{tile.emoji}</Text>}
          <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: textOnBg(premiumBg), textAlign: 'center', paddingTop: 3, paddingBottom: 1, paddingHorizontal: 6 }}>{tile.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
  const premiumModesBlock = (
    <View style={{ marginTop: 12, marginHorizontal: 16, backgroundColor: '#FFFFFF', borderRadius: Radii.xl, borderWidth: 3, borderColor: '#7C3AED', padding: Spacing[3], gap: 12 }}>
      <TouchableOpacity onPress={() => setPremiumModesOpen((v) => !v)} activeOpacity={0.85}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#7C3AED', flex: 1 }}>{t('home.modesFullTitle')}</Text>
          <Text style={{ color: '#7C3AED', fontSize: 18, fontWeight: '700' }}>{premiumModesOpen ? '▲' : '▼'}</Text>
        </View>
      </TouchableOpacity>
      {premiumModesOpen && (
        <View style={{ backgroundColor: premiumBg, borderRadius: Radii.lg, padding: 10, gap: 12 }}>
          {(() => {
            const byLabel = (k: string) => sendModesGroups[1].tiles.find((x: any) => x.label === t(k));
            const aiCard = { emoji: '🎨', label: t('home.tileAiCard'), image: MODE_IMAGES.tileAiCard, go: () => router.push('/(app)/cards/ai-create' as never) };
            const ordered = [aiCard, byLabel('home.tileVoice'), byLabel('home.tilePhotoHome'), byLabel('home.tileChild'), byLabel('home.tileAnimal')].filter(Boolean);
            return renderModeTiles([...sendModesGroups[0].tiles, ...ordered] as any[]);
          })()}
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, isTablet && styles.scrollTablet]}
        onScroll={(e) => { scrollYRef.current = e.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => { restoreYRef.current = null; }}
        onContentSizeChange={() => {
          if (restoreYRef.current === null) return;
          try { scrollRef.current?.scrollTo({ y: restoreYRef.current, animated: false }); } catch { /* silent */ }
        }}
      >

        {/* ══════════════════════ MODE SIMPLE ═════════════════════════ */}
        {homeMode === 'simple' && (
          <>
            {/* ── Hero ── */}
            <LinearGradient colors={appTheme.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
              <SnowOverlay />
              <ConfettiBar />
              <View style={styles.heroBtnRow}>
                <TouchableOpacity style={styles.searchBtn} onPress={() => router.push('/welcome' as never)} activeOpacity={0.75} accessibilityLabel={t('home.backToWelcome')}>
                  <Text style={[styles.searchBtnText, { fontSize: 18, color: '#FF6B9D', fontWeight: '700' }]}>←</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.searchBtn} onPress={() => router.push('/(app)/search' as never)} activeOpacity={0.75}>
                  <Text style={styles.searchBtnText}>🔍</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.heroContent}>
                <SantaGreeting text={greeting} style={styles.heroGreeting} />
                <TouchableOpacity onPress={() => router.push('/(app)/upcoming-events' as never)} activeOpacity={0.75}>
                  <>
                    <Text style={styles.heroTagline} numberOfLines={3} adjustsFontSizeToFit>{tagline}</Text>
                    <View style={styles.heroSeeRow}>
                      <View style={[styles.heroSeeBtn, { marginTop: 0 }]}>
                        <Text style={styles.heroSeeBtnText}>{t('home.taglineSee')}</Text>
                      </View>
                    </View>
                  </>
                </TouchableOpacity>
              </View>
              <View style={{ alignSelf: 'stretch', marginTop: Spacing[3], flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                {(() => {
                  const th = weather ? getWeatherTheme(weather.emoji) : null;
                  return (
                    <TouchableOpacity onPress={() => setWeatherCardOpen(v => !v)} activeOpacity={0.85}>
                      <LinearGradient colors={th ? th.grad : ['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.25)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: Radii.full, paddingVertical: 8, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: th ? th.txt : '#fff' }}>Météo du jour {weatherCardOpen ? '▲' : '▼'}</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  );
                })()}
                <Text style={{ fontSize: 30 }}>{greetingSymbol}</Text>
                <TouchableOpacity onPress={() => { const next = !briefsOpen; setBriefsOpen(next); SecureStore.setItemAsync('cc_briefs_open', next ? 'open' : 'closed'); }} activeOpacity={0.85}>
                  <View style={{ borderRadius: Radii.full, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: '#F3EFFF', borderWidth: 1.5, borderColor: '#C4B5FD' }}>
                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#7C3AED' }}>🌸 Brèves du jour {briefsOpen ? '▲' : '▼'}</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </LinearGradient>

            {/* ── Météo du jour (déroulant via le bouton du hero) ── */}
            {weatherCardOpen && (
            <>
            {weatherLoading && !weather && (
              <View style={{ marginHorizontal: Spacing[4], marginTop: Spacing[3], borderRadius: Radii.xl, backgroundColor: Colors.surfaceContainerHighest, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={{ fontSize: 28 }}>🌡️</Text>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ height: 14, backgroundColor: Colors.outlineVariant, borderRadius: 4, width: '60%', opacity: 0.5 }} />
                  <View style={{ height: 10, backgroundColor: Colors.outlineVariant, borderRadius: 4, width: '40%', opacity: 0.3 }} />
                </View>
              </View>
            )}
            {!weatherLoading && !weather && weatherPermissionDenied && (
              <View style={{ marginHorizontal: Spacing[4], marginTop: Spacing[3], borderRadius: Radii.xl, backgroundColor: Colors.surfaceContainerHighest, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={{ fontSize: 28 }}>📍</Text>
                <Text style={{ flex: 1, fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant }}>{t('home.weatherPermissionInvite')}</Text>
                <TouchableOpacity onPress={() => Linking.openSettings()} style={{ backgroundColor: Colors.primary, borderRadius: Radii.full, paddingVertical: 6, paddingHorizontal: 12 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onPrimary }}>{t('home.weatherPermissionButton')}</Text>
                </TouchableOpacity>
              </View>
            )}
            {weather && (() => {
              const { grad, txt, sub } = getWeatherTheme(weather.emoji);
              const comment = weather.emoji.includes('☀') ? t('home.weatherSunny') : weather.emoji.includes('🌧') ? t('home.weatherRainy') : weather.emoji.includes('⛈') ? t('home.weatherStormy') : weather.emoji.includes('❄') || weather.emoji.includes('🌨') ? t('home.weatherSnowy') : weather.emoji.includes('🌦') ? t('home.weatherVariable') : weather.emoji.includes('🌫') ? t('home.weatherFoggy') : weather.emoji.includes('🌤') ? t('home.weatherCloudy') : t('home.weatherDefault');
              return (
                <View style={{ marginHorizontal: Spacing[4], marginTop: Spacing[3], borderRadius: Radii.xl, overflow: 'hidden' }}>
                  <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <TouchableOpacity onPress={() => setWeatherOpen(v => !v)} activeOpacity={0.85} style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={{ flex: 1, gap: 4 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 28, color: txt }}>{weather.temp}°</Text>
                            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 17, color: txt }}>{weather.description}</Text>
                          </View>
                          <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 14, color: sub }}>{t('home.weatherFeelsLike', { temp: weather.apparentTemp, city: weather.city ? ` · 📍 ${weather.city}` : '' })}</Text>
                          <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.15)', borderRadius: Radii.full, paddingVertical: 3, paddingHorizontal: 8, marginTop: 2 }}>
                            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#fff' }}>{comment}</Text>
                          </View>
                        </View>
                        <View style={{ alignItems: 'flex-end', gap: 4 }}>
                          <Text style={{ fontSize: 32, opacity: 0.9 }}>{weather.emoji}</Text>
                          <Text style={{ color: txt, fontSize: 18, fontWeight: '700' }}>{weatherOpen ? '▲' : '▼'}</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                    {weatherOpen && (
                      <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 10 }}>
                        {weather.hourly.length > 0 && (
                          <View style={{ gap: 6 }}>
                            <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, color: sub }}>{t('home.weatherToday48h')}</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                              <View style={{ flexDirection: 'row', gap: 6 }}>
                                {weather.hourly.map((h, i) => (
                                  <View key={i} style={{ alignItems: 'center', gap: 2, minWidth: 44, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radii.md, padding: 6 }}>
                                    <Text style={{ fontSize: 16 }}>{h.emoji}</Text>
                                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 11, color: txt }}>{h.temp}°</Text>
                                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 10, color: sub }}>{h.label}</Text>
                                  </View>
                                ))}
                              </View>
                            </ScrollView>
                          </View>
                        )}
                        {weather.daily.length > 0 && (
                          <View style={{ gap: 6 }}>
                            <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, color: sub }}>{t('home.weatherThisWeek')}</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                              <View style={{ flexDirection: 'row', gap: 6 }}>
                                {weather.daily.map((d, i) => (
                                  <View key={i} style={{ alignItems: 'center', gap: 2, minWidth: 48, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radii.md, padding: 6 }}>
                                    <Text style={{ fontSize: 16 }}>{d.emoji}</Text>
                                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 11, color: txt }}>{d.max}°</Text>
                                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 10, color: sub }}>{d.min}°</Text>
                                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 10, color: sub }}>{d.label}</Text>
                                  </View>
                                ))}
                              </View>
                            </ScrollView>
                          </View>
                        )}
                      </View>
                    )}
                  </LinearGradient>
                </View>
              );
            })()}
            </>
            )}

            {/* Brèves du jour — fête, dicton, zodiac */}
            <View style={{ display: briefsOpen ? 'flex' : 'none', marginHorizontal: Spacing[4], marginTop: Spacing[3], backgroundColor: '#F3EFFF', borderRadius: Radii.xl, borderWidth: 1.5, borderColor: '#C4B5FD', paddingHorizontal: 14, paddingTop: 8, paddingBottom: 12 }}>
              {briefsOpen && (
                <View style={{ marginTop: 12, gap: 10 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: '#9333EA', textAlign: 'center' }}>{t('home.briefsSub')}</Text>
                  {/* Fête du jour */}
                  {todayNames.length > 0 && (
                    <View style={{ backgroundColor: '#FDF4FF', borderRadius: Radii.lg, padding: 10, gap: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <Text style={{ fontSize: 24 }}>🌸</Text>
                        <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: '#7C3AED', flex: 1 }}>
                          {t('home.todayFete', { names: todayNames.join(' et ') })}
                        </Text>
                      </View>
                      {todayNames.map((name) => (
                        <TouchableOpacity
                          key={name}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}
                          onPress={() => router.push({ pathname: '/(app)/explore/prenoms', params: { initialPrenom: name } } as never)}
                          activeOpacity={0.8}
                        >
                          <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: '#9333EA' }}>
                            {t('home.learnMoreName', { name })}
                          </Text>
                          <Text style={{ color: '#C084FC' }}>›</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}

                  {/* Dicton du jour */}
                  <View style={{ backgroundColor: '#FFFBEB', borderRadius: Radii.lg, padding: 10, borderLeftWidth: 3, borderLeftColor: '#F59E0B' }}>
                    <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: '#92400E', marginBottom: 3 }}>{t('home.dictonTitle')}</Text>
                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 15, color: '#78350F', lineHeight: 22, fontStyle: 'italic' }}>
                      "{getDictonDuJour()}"
                    </Text>
                  </View>
                  {/* Zodiaque */}
                  <View style={{ backgroundColor: Colors.surface, borderRadius: Radii.lg, padding: 10, gap: 8 }}>
                    <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} onPress={() => router.push('/(app)/zodiac-season' as never)} activeOpacity={0.8}>
                      <Text style={{ fontSize: 24 }}>{currentZodiacSign.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: Colors.onSurface }}>{t('home.zodiacSignLabel', { name: currentZodiacSign.name })}</Text>
                        <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, fontStyle: 'italic' }}>{currentZodiacSign.trait}</Text>
                      </View>
                      <Text style={{ color: Colors.primary, fontSize: 20, fontWeight: '700' }}>›</Text>
                    </TouchableOpacity>
                    {/* Horoscope festif */}
                    <View style={{ backgroundColor: '#FDF4FF', borderRadius: Radii.md, padding: 10, borderLeftWidth: 3, borderLeftColor: '#A855F7' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: '#7C3AED' }}>{t('home.horoscopeFestifTitle')}</Text>
                          <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: '#A78BFA', marginTop: 1 }}>{t('home.horoscopeFestifSub')}</Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => setHoroscopeHelpVisible(true)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#EDE9FE', alignItems: 'center', justifyContent: 'center', marginLeft: 8 }}
                        >
                          <Text style={{ fontSize: 12, lineHeight: 15 }}>ℹ️</Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 15, color: '#4C1D95', lineHeight: 22, fontStyle: 'italic' }}>
                        {getHoroscopeFestif(currentZodiacSign.name)}
                      </Text>
                    </View>
                    {zodiacSeasonContacts.length > 0 && (
                      <View style={{ gap: 4 }}>
                        <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: Colors.onSurfaceVariant }}>
                          {t('home.zodiacContacts', { count: zodiacSeasonContacts.length })}
                        </Text>
                        {zodiacSeasonContacts.slice(0, 4).map((c) => {
                          const firstName = c.name.trim().split(/\s+/).find((w: string) => w !== w.toUpperCase()) ?? c.name.split(' ')[0];
                          return (
                            <TouchableOpacity key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} onPress={() => router.push(`/(app)/contact/${c.id}` as never)} activeOpacity={0.75}>
                              <Text style={{ fontSize: 14 }}>👤</Text>
                              <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: 13, color: Colors.primary, flex: 1 }}>{firstName}</Text>
                              <Text style={{ color: Colors.primary, fontSize: 18, fontWeight: '700' }}>›</Text>
                            </TouchableOpacity>
                          );
                        })}
                        {zodiacSeasonContacts.length > 4 && (
                          <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant }}>
                            {t('home.zodiacContactsMore', { count: zodiacSeasonContacts.length - 4 })}
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                </View>
              )}
            </View>

            {/* Carte Bienvenue */}
            <LinearGradient colors={['#7C3AED', '#9b6bb5', '#c084fc']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.welcomeCard}>
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: showSimpleWelcome ? 10 : 0 }} onPress={() => { const next = !showSimpleWelcome; setShowSimpleWelcome(next); SecureStore.setItemAsync(WELCOME_SIMPLE_KEY, next ? 'open' : 'closed'); }} activeOpacity={0.75}>
                <View style={{ width: 24 }} />
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 11, color: 'rgba(255,255,255,0.75)', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 4, textAlign: 'center' }}>🎂 Confettis & Cake</Text>
                  <Text style={[styles.welcomeCardTitle, { textAlign: 'center' }]}>{t('home.welcomeTitle')}</Text>
                </View>
                <Text style={{ fontSize: 20, color: 'rgba(255,255,255,0.9)' }}>{showSimpleWelcome ? '▲' : '▼'}</Text>
              </TouchableOpacity>
              {!showSimpleWelcome && (
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.8)', lineHeight: 18, textAlign: 'center' }}>{t('home.welcomeTaglineShort').split('💌')[0]}<Text style={{ fontSize: 15, lineHeight: 18 }}>❤️</Text>{t('home.welcomeTaglineShort').split('💌')[1] ?? ''}</Text>
              )}
              {showSimpleWelcome && (
                <>
                  <Text style={[styles.welcomeTagline, { textAlign: 'center' }]}>{t('home.welcomeTagline').replace('💌', '').trimEnd()} <Text style={{ fontSize: 16, lineHeight: 20 }}>❤️</Text></Text>
                  {introAccordion.map((item, i) => (
                    <TouchableOpacity key={i} style={styles.introAccItem} onPress={() => setFeatAccordionOpen(featAccordionOpen === i ? null : i)} activeOpacity={0.85}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <Text style={styles.introAccEmoji}>{item.emoji}</Text>
                        <Text style={[styles.introAccTitle, { flex: 1 }]}>{item.title}</Text>
                        <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.7)' }}>{featAccordionOpen === i ? '▲' : '▼'}</Text>
                      </View>
                      {featAccordionOpen === i && <Text style={styles.introAccBodyText}>{item.body}</Text>}
                    </TouchableOpacity>
                  ))}
                </>
              )}
            </LinearGradient>

            {/* Mini-introduction : à quoi sert l'appli */}
            <Text style={{ marginHorizontal: Spacing[5], marginTop: Spacing[4], fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.base, color: Colors.onSurface, lineHeight: 22, textAlign: 'center' }}>{t('home.miniIntro')}</Text>

            {/* Note onboarding */}
            <View style={styles.onboardingNote}>
              <Text style={styles.onboardingNoteText}>
                {t('home.onboardingNoteModesIntro')}{'\n'}
                <Text style={styles.onboardingNoteBold}>Starter</Text>{t('home.onboardingNoteStarterRest')}{'\n'}
                <Text style={styles.onboardingNoteBold}>Premium</Text>{t('home.onboardingNotePremiumRest')}{'\n'}
                {t('home.onboardingNotePre')}{' '}<Text style={styles.onboardingNoteBold}>{t('home.onboardingNoteMode1')}</Text>{'.'}
              </Text>
            </View>
            <View style={{ alignSelf: 'center', marginTop: Spacing[3] }}>
              <Button3D label={t('home.goToAdvancedMode')} onPress={toggleHomeMode} color="#7C3AED" shadowColor="#5B21B6" />
            </View>

            {/* Bouton "Tout ce que tu peux faire ici" */}
            <TouchableOpacity
              style={{ marginHorizontal: Spacing[4], marginTop: Spacing[5], backgroundColor: Colors.primary, borderRadius: Radii.lg, paddingVertical: 13, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}
              onPress={() => router.push('/(app)/starter-features' as never)}
              activeOpacity={0.8}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#fff' }}>{t('home.allFeaturesBtnStarter')}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.85)' }}>{t('home.allFeaturesSubline')}</Text>
              </View>
              <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 18, color: '#fff' }}>›</Text>
            </TouchableOpacity>

            {/* Transition vers les 3 étapes */}
            <Text style={{ marginHorizontal: Spacing[4], marginTop: Spacing[5], fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#7C3AED', textAlign: 'center' }}>{t('home.startTransition')}</Text>

            {/* Pavé démarrage — 3 étapes */}
            <View ref={startCardRef} collapsable={false} style={{ marginHorizontal: Spacing[4], marginTop: Spacing[4], backgroundColor: '#FFFFFF', borderRadius: Radii.xl, padding: Spacing[4], borderWidth: 3, borderColor: Colors.primary, gap: 4 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: Colors.primary, textAlign: 'center', marginBottom: 6 }}>{t('home.startCardTitle')}</Text>
              {(() => {
                const steps = [
                  { n: 1, color: '#7C3AED', img: require('../../assets/etape1.jpg'), title: t('home.step1Title'), intro: t('home.step1Intro'), onPress: () => { pendingStartScroll.current = true; router.push('/(app)/profile-intro' as never); } },
                  { n: 2, color: '#0891B2', img: require('../../assets/etape2.jpg'), title: t('home.step2Title'), intro: t('home.step2Intro'), onPress: () => { pendingStartScroll.current = true; router.push('/(app)/contacts' as never); } },
                  { n: 3, color: '#CC3377', img: require('../../assets/etape3.jpg'), title: t('home.step3Title'), intro: t('home.step3Intro'), onPress: () => { pendingStartScroll.current = true; router.push({ pathname: '/(app)/create', params: { fromGuide: '1' } } as never); } },
                ];
                const gap = 12;
                const cardW = startCarouselW > 0 ? (startCarouselW - gap) / 2 : 0;
                const stepW = cardW + gap;
                const lastIdx = steps.length - 2; // 2 cartes visibles
                const goTo = (i: number) => {
                  const idx = Math.max(0, Math.min(lastIdx, i));
                  startScrollRef.current?.scrollTo({ x: idx * stepW, animated: true });
                  setStartSlide(idx);
                };
                return (
                  <View onLayout={(e) => setStartCarouselW(e.nativeEvent.layout.width)}>
                    {startCarouselW > 0 && (
                      <ScrollView
                        ref={startScrollRef}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        snapToInterval={stepW}
                        decelerationRate="fast"
                        onMomentumScrollEnd={(e) => setStartSlide(Math.max(0, Math.min(lastIdx, Math.round(e.nativeEvent.contentOffset.x / stepW))))}
                        contentContainerStyle={{ gap }}
                      >
                        {steps.map((st) => (
                          <TouchableOpacity key={st.n} onPress={st.onPress} activeOpacity={0.85} style={{ width: cardW, gap: 6 }}>
                            <Image source={st.img} style={{ width: cardW, height: cardW * 0.68, borderRadius: 14 }} resizeMode="cover" />
                            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: st.color }}>{st.n}. {st.title}</Text>
                            <Text numberOfLines={3} style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#374151', lineHeight: 18 }}>{st.intro}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        {Array.from({ length: lastIdx + 1 }, (_, d) => (
                          <View key={d} style={{ width: d === startSlide ? 34 : 10, height: 10, borderRadius: 5, backgroundColor: d === startSlide ? Colors.primary : '#D1D5DB' }} />
                        ))}
                      </View>
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <TouchableOpacity onPress={() => goTo(startSlide - 1)} disabled={startSlide === 0} activeOpacity={0.7} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center', opacity: startSlide === 0 ? 0.4 : 1 }}>
                          <Text style={{ fontSize: 24, color: '#111827', marginTop: -2 }}>‹</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => goTo(startSlide + 1)} disabled={startSlide >= lastIdx} activeOpacity={0.7} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center', opacity: startSlide >= lastIdx ? 0.4 : 1 }}>
                          <Text style={{ fontSize: 24, color: '#111827', marginTop: -2 }}>›</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })()}
            </View>

            {/* Renvoi discret vers les couleurs de l'appli */}
            <TouchableOpacity onPress={() => router.push({ pathname: '/(app)/settings', params: { section: 'colors' } } as never)} activeOpacity={0.7} style={{ marginTop: Spacing[4], marginHorizontal: Spacing[4], alignItems: 'center', gap: 2 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: Colors.onSurface, textAlign: 'center' }}>{t('home.paintTip').split(':')[0]} :</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.base, color: Colors.onSurfaceVariant, textAlign: 'center', textDecorationLine: 'underline' }}>{t('home.paintTip').split(':').slice(1).join(':').trim()} ›</Text>
            </TouchableOpacity>

            {/* Transition */}
            <View style={{ marginTop: 20, marginBottom: 20, alignSelf: 'center', backgroundColor: '#FFD600', borderRadius: Radii.xl, paddingVertical: 5, paddingHorizontal: 20, borderWidth: 3, borderColor: '#F57F17' }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#064E3B', textAlign: 'center' }}>{t('home.andMore')}</Text>
            </View>

            {/* Carte pilotage vocal */}
            <View style={{ borderRadius: Radii.xl, backgroundColor: '#4C1D95', padding: Spacing[4], gap: 8, marginTop: 12, marginHorizontal: 16, borderWidth: 3, borderColor: '#FDE047' }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#fff' }}>🎙️ Tu peux piloter l'appli à la voix</Text>
              <TouchableOpacity
                onPress={() => setVoiceMoreOpen((v) => !v)}
                activeOpacity={0.85}
                style={{ alignSelf: 'flex-start', backgroundColor: '#FDE047', borderRadius: Radii.full, paddingVertical: 8, paddingHorizontal: 16 }}
              >
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#4C1D95' }}>En savoir plus {voiceMoreOpen ? '▲' : '▼'}</Text>
              </TouchableOpacity>
              {voiceMoreOpen && (
                <View style={{ gap: 8, marginTop: 4 }}>
                  <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.base, color: '#fff' }}>Dis-le, on s'occupe du reste</Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.88)', lineHeight: 20 }}>
                    Dis une phrase comme « Envoyer un message d'anniversaire à Sophie DURAND » : on identifie le contact et l'occasion, et on t'amène direct à l'écriture du message.
                  </Text>
                  <TouchableOpacity
                    onPress={() => useVoiceCommandStore.getState().open()}
                    activeOpacity={0.85}
                    style={{ alignSelf: 'flex-start', backgroundColor: '#FDE047', borderRadius: Radii.full, paddingVertical: 8, paddingHorizontal: 16, marginTop: 4 }}
                  >
                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#4C1D95' }}>Essayer maintenant</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {sendModesBlock}

            <PhotoCardPave />

            <View style={{ alignSelf: 'center', marginTop: Spacing[4] }}>
              <Button3D label={t('home.goToAdvancedMode')} onPress={toggleHomeMode} color="#7C3AED" shadowColor="#5B21B6" />
            </View>

            {/* Grille accès rapide */}
            <TouchableOpacity onPress={() => { const next = !quickOpen; setQuickOpen(next); SecureStore.setItemAsync('cc_quick_open', next ? 'open' : 'closed'); }} activeOpacity={0.8} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ECFEFF', borderWidth: 3, borderColor: '#0891B2', borderRadius: Radii.xl, paddingVertical: Spacing[3], paddingHorizontal: Spacing[4], marginHorizontal: Spacing[4], marginTop: Spacing[5], marginBottom: Spacing[2] }}>
              <Text style={[styles.quickSectionLabel, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0, color: '#164E63' }]}>{t('home.quickSectionLabel')}</Text>
              <Text style={{ color: '#0891B2', fontSize: 20, fontWeight: '700' }}>{quickOpen ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            {quickOpen && <Text style={styles.quickSectionSub}>{t('home.quickSectionSub')}</Text>}
            {quickOpen && <View style={styles.quickGrid}>
              <QuickAction emoji="💬✨" label={t('home.quickCreateMessage')}   onPress={() => router.push('/(app)/create' as never)} accent />
              <SortedQuickActions items={[
                { emoji: '😎',  label: t('home.quickModeJeune'),      onPress: () => router.push('/(app)/mode-jeune' as never) },
                { emoji: '📅',  label: t('home.quickAgenda'),         onPress: () => router.push('/(app)/agenda' as never) },
                { emoji: '🗓️', label: t('home.quickNewEvent'),       onPress: () => router.push('/(app)/calendar/new-event' as never) },
                { emoji: '🎊',  label: t('home.quickAnimatedMsg'),    onPress: () => router.push('/(app)/cards/' as never) },
                { emoji: '👥',  label: t('home.quickMyContacts'),     onPress: () => router.push('/(app)/contacts' as never) },
                { emoji: '🐷',  label: t('home.quickCagnotte'),       onPress: () => router.push('/(app)/cagnotte-guide' as never) },
                { emoji: '🔔',  label: t('home.quickShareReminder'),  onPress: () => setReminderInfoVisible(true) },
                { emoji: '🎉',  label: t('home.quickUnbirthday'),     onPress: () => router.push('/(app)/unbirthday' as never) },
                { emoji: '📡',  label: t('home.quickMorseSecret'),    onPress: () => setMorseInfoVisible(true) },
                { emoji: '⭐',  label: t('home.quickZodiaque'),       onPress: () => router.push('/(app)/zodiac-season' as never) },
                { emoji: '⬛',  label: t('home.quickQR'),             onPress: () => router.push('/(app)/qr/' as never) },
                { emoji: '🌟',  label: t('home.navReferral'),         onPress: () => router.push('/(app)/referral/' as never) },
              ]} />
            </View>}

            {/* Info strip */}
            <View style={styles.infoStrip}>
              <TouchableOpacity style={[styles.infoChip, { flex: 1 }]} onPress={() => router.push('/(app)/help' as never)} activeOpacity={0.75}>
                <Text style={styles.infoChipEmoji}>❓</Text>
                <Text style={styles.infoChipText}>{t('home.helpLabel')}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* ══════════════════════ MODE COMPLET ════════════════════════ */}
        {homeMode === 'advanced' && (
          <View pointerEvents={premiumPreview ? 'none' : 'auto'}>
            {/* ── Hero ── */}
            <LinearGradient colors={appTheme.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
              <SnowOverlay />
              <ConfettiBar />
              <View style={styles.heroBtnRow}>
                <TouchableOpacity style={styles.searchBtn} onPress={() => router.push('/welcome' as never)} activeOpacity={0.75} accessibilityLabel={t('home.backToWelcome')}>
                  <Text style={[styles.searchBtnText, { fontSize: 18, color: '#FF6B9D', fontWeight: '700' }]}>←</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.searchBtn} onPress={() => router.push('/(app)/search' as never)} activeOpacity={0.75}>
                  <Text style={styles.searchBtnText}>🔍</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.heroContent}>
                <SantaGreeting text={greeting} style={styles.heroGreeting} />
                <TouchableOpacity onPress={() => router.push('/(app)/upcoming-events' as never)} activeOpacity={0.75}>
                  <>
                    <Text style={styles.heroTagline} numberOfLines={3} adjustsFontSizeToFit>{tagline}</Text>
                    <View style={styles.heroSeeRow}>
                      <View style={[styles.heroSeeBtn, { marginTop: 0 }]}>
                        <Text style={styles.heroSeeBtnText}>{t('home.taglineSee')}</Text>
                      </View>
                    </View>
                  </>
                </TouchableOpacity>
              </View>
              <View style={{ alignSelf: 'stretch', marginTop: Spacing[3], flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                {(() => {
                  const th = weather ? getWeatherTheme(weather.emoji) : null;
                  return (
                    <TouchableOpacity onPress={() => setWeatherCardOpen(v => !v)} activeOpacity={0.85}>
                      <LinearGradient colors={th ? th.grad : ['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.25)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: Radii.full, paddingVertical: 8, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: th ? th.txt : '#fff' }}>Météo du jour {weatherCardOpen ? '▲' : '▼'}</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  );
                })()}
                <Text style={{ fontSize: 30 }}>{greetingSymbol}</Text>
                <TouchableOpacity onPress={() => { const next = !briefsOpen; setBriefsOpen(next); SecureStore.setItemAsync('cc_briefs_open', next ? 'open' : 'closed'); }} activeOpacity={0.85}>
                  <View style={{ borderRadius: Radii.full, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: '#F3EFFF', borderWidth: 1.5, borderColor: '#C4B5FD' }}>
                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#7C3AED' }}>🌸 Brèves du jour {briefsOpen ? '▲' : '▼'}</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </LinearGradient>

            {/* ── Météo du jour (déroulant via le bouton du hero) ── */}
            {weatherCardOpen && (
            <>
            {weatherLoading && !weather && (
              <View style={{ marginHorizontal: Spacing[4], marginTop: Spacing[3], borderRadius: Radii.xl, backgroundColor: Colors.surfaceContainerHighest, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={{ fontSize: 28 }}>🌡️</Text>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ height: 14, backgroundColor: Colors.outlineVariant, borderRadius: 4, width: '60%', opacity: 0.5 }} />
                  <View style={{ height: 10, backgroundColor: Colors.outlineVariant, borderRadius: 4, width: '40%', opacity: 0.3 }} />
                </View>
              </View>
            )}
            {!weatherLoading && !weather && weatherPermissionDenied && (
              <View style={{ marginHorizontal: Spacing[4], marginTop: Spacing[3], borderRadius: Radii.xl, backgroundColor: Colors.surfaceContainerHighest, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={{ fontSize: 28 }}>📍</Text>
                <Text style={{ flex: 1, fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant }}>{t('home.weatherPermissionInvite')}</Text>
                <TouchableOpacity onPress={() => Linking.openSettings()} style={{ backgroundColor: Colors.primary, borderRadius: Radii.full, paddingVertical: 6, paddingHorizontal: 12 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onPrimary }}>{t('home.weatherPermissionButton')}</Text>
                </TouchableOpacity>
              </View>
            )}
            {weather && (() => {
              const { grad, txt, sub } = getWeatherTheme(weather.emoji);
              const comment = weather.emoji.includes('☀') ? t('home.weatherSunny') : weather.emoji.includes('🌧') ? t('home.weatherRainy') : weather.emoji.includes('⛈') ? t('home.weatherStormy') : weather.emoji.includes('❄') || weather.emoji.includes('🌨') ? t('home.weatherSnowy') : weather.emoji.includes('🌦') ? t('home.weatherVariable') : weather.emoji.includes('🌫') ? t('home.weatherFoggy') : weather.emoji.includes('🌤') ? t('home.weatherCloudy') : t('home.weatherDefault');
              return (
                <View style={{ marginHorizontal: Spacing[4], marginTop: Spacing[3], borderRadius: Radii.xl, overflow: 'hidden' }}>
                  <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <TouchableOpacity onPress={() => setWeatherOpen(v => !v)} activeOpacity={0.85} style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={{ flex: 1, gap: 4 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 28, color: txt }}>{weather.temp}°</Text>
                            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 17, color: txt }}>{weather.description}</Text>
                          </View>
                          <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 14, color: sub }}>{t('home.weatherFeelsLike', { temp: weather.apparentTemp, city: weather.city ? ` · 📍 ${weather.city}` : '' })}</Text>
                          <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.15)', borderRadius: Radii.full, paddingVertical: 3, paddingHorizontal: 8, marginTop: 2 }}>
                            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#fff' }}>{comment}</Text>
                          </View>
                        </View>
                        <View style={{ alignItems: 'flex-end', gap: 4 }}>
                          <Text style={{ fontSize: 32, opacity: 0.9 }}>{weather.emoji}</Text>
                          <Text style={{ color: txt, fontSize: 18, fontWeight: '700' }}>{weatherOpen ? '▲' : '▼'}</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                    {weatherOpen && (
                      <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 10 }}>
                        {weather.hourly.length > 0 && (
                          <View style={{ gap: 6 }}>
                            <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, color: sub }}>{t('home.weatherToday48h')}</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                              <View style={{ flexDirection: 'row', gap: 6 }}>
                                {weather.hourly.map((h, i) => (
                                  <View key={i} style={{ alignItems: 'center', gap: 2, minWidth: 44, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radii.md, padding: 6 }}>
                                    <Text style={{ fontSize: 16 }}>{h.emoji}</Text>
                                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 11, color: txt }}>{h.temp}°</Text>
                                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 10, color: sub }}>{h.label}</Text>
                                  </View>
                                ))}
                              </View>
                            </ScrollView>
                          </View>
                        )}
                        {weather.daily.length > 0 && (
                          <View style={{ gap: 6 }}>
                            <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, color: sub }}>{t('home.weatherThisWeek')}</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                              <View style={{ flexDirection: 'row', gap: 6 }}>
                                {weather.daily.map((d, i) => (
                                  <View key={i} style={{ alignItems: 'center', gap: 2, minWidth: 48, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radii.md, padding: 6 }}>
                                    <Text style={{ fontSize: 16 }}>{d.emoji}</Text>
                                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 11, color: txt }}>{d.max}°</Text>
                                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 10, color: sub }}>{d.min}°</Text>
                                    <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 10, color: sub }}>{d.label}</Text>
                                  </View>
                                ))}
                              </View>
                            </ScrollView>
                          </View>
                        )}
                      </View>
                    )}
                  </LinearGradient>
                </View>
              );
            })()}
            </>
            )}

            {/* ── Brèves du jour (mode complet) — fête, dicton, zodiac ── */}
            <View style={{ display: briefsOpen ? 'flex' : 'none', marginHorizontal: Spacing[4], marginTop: Spacing[3], backgroundColor: '#F3EFFF', borderRadius: Radii.xl, borderWidth: 1.5, borderColor: '#C4B5FD', paddingHorizontal: 14, paddingTop: 8, paddingBottom: 12 }}>
              {briefsOpen && (
                <View style={{ marginTop: 12, gap: 10 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: '#9333EA', textAlign: 'center' }}>{t('home.briefsSub')}</Text>
                  {todayNames.length > 0 && (<View style={{ backgroundColor: '#FDF4FF', borderRadius: Radii.lg, padding: 10, gap: 8 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text style={{ fontSize: 24 }}>🌸</Text><Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: '#7C3AED', flex: 1 }}>{t('home.todayFete', { names: todayNames.join(' et ') })}</Text></View>{todayNames.map((name) => (<TouchableOpacity key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }} onPress={() => router.push({ pathname: '/(app)/explore/prenoms', params: { initialPrenom: name } } as never)} activeOpacity={0.8}><Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: '#9333EA' }}>{t('home.learnMoreName', { name })}</Text><Text style={{ color: '#C084FC' }}>›</Text></TouchableOpacity>))}</View>)}
                  <View style={{ backgroundColor: '#FFFBEB', borderRadius: Radii.lg, padding: 10, borderLeftWidth: 3, borderLeftColor: '#F59E0B' }}><Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: '#92400E', marginBottom: 3 }}>{t('home.dictonTitle')}</Text><Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 15, color: '#78350F', lineHeight: 22, fontStyle: 'italic' }}>"{getDictonDuJour()}"</Text></View>
                  <View style={{ backgroundColor: Colors.surface, borderRadius: Radii.lg, padding: 10, gap: 8 }}>
                    <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} onPress={() => router.push('/(app)/zodiac-season' as never)} activeOpacity={0.8}>
                      <Text style={{ fontSize: 24 }}>{currentZodiacSign.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 15, color: Colors.onSurface }}>{t('home.zodiacSignLabel', { name: currentZodiacSign.name })}</Text>
                        <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant, fontStyle: 'italic' }}>{currentZodiacSign.trait}</Text>
                      </View>
                      <Text style={{ color: Colors.primary, fontSize: 20, fontWeight: '700' }}>›</Text>
                    </TouchableOpacity>
                    {/* Horoscope festif */}
                    <View style={{ backgroundColor: '#FDF4FF', borderRadius: Radii.md, padding: 10, borderLeftWidth: 3, borderLeftColor: '#A855F7' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: '#7C3AED' }}>{t('home.horoscopeFestifTitle')}</Text>
                          <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 12, color: '#A78BFA', marginTop: 1 }}>{t('home.horoscopeFestifSub')}</Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => setHoroscopeHelpVisible(true)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#EDE9FE', alignItems: 'center', justifyContent: 'center', marginLeft: 8 }}
                        >
                          <Text style={{ fontSize: 12, lineHeight: 15 }}>ℹ️</Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 15, color: '#4C1D95', lineHeight: 22, fontStyle: 'italic' }}>
                        {getHoroscopeFestif(currentZodiacSign.name)}
                      </Text>
                    </View>
                    {zodiacSeasonContacts.length > 0 && (
                      <View style={{ gap: 4 }}>
                        <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: 13, color: Colors.onSurfaceVariant }}>
                          {t('home.zodiacContacts', { count: zodiacSeasonContacts.length })}
                        </Text>
                        {zodiacSeasonContacts.slice(0, 4).map((c) => {
                          const firstName = c.name.trim().split(/\s+/).find((w: string) => w !== w.toUpperCase()) ?? c.name.split(' ')[0];
                          return (
                            <TouchableOpacity key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} onPress={() => router.push(`/(app)/contact/${c.id}` as never)} activeOpacity={0.75}>
                              <Text style={{ fontSize: 14 }}>👤</Text>
                              <Text style={{ fontFamily: 'BeVietnamPro_500Medium', fontSize: 13, color: Colors.primary, flex: 1 }}>{firstName}</Text>
                              <Text style={{ color: Colors.primary, fontSize: 18, fontWeight: '700' }}>›</Text>
                            </TouchableOpacity>
                          );
                        })}
                        {zodiacSeasonContacts.length > 4 && (
                          <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: Colors.onSurfaceVariant }}>
                            {t('home.zodiacContactsMore', { count: zodiacSeasonContacts.length - 4 })}
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                </View>
              )}
            </View>

            {/* ── Bouton retour mode apprentissage ── */}
            <View style={{ alignSelf: 'center', marginTop: Spacing[3] }}>
              <Button3D label={t('home.backToLearningMode')} onPress={toggleHomeMode} color="#FFD600" shadowColor="#F57F17" textColor="#4A2000" />
            </View>

            {/* ── Carte bienvenue mode complet (masquable) ── */}
            {!advancedWelcomeDismissed && (
              <View style={{ marginHorizontal: Spacing[4], marginTop: Spacing[3], backgroundColor: '#1E1B4B', borderRadius: Radii.xl, borderWidth: 3, borderColor: '#818CF8', padding: 16, gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <View style={{ alignSelf: 'flex-start', backgroundColor: '#818CF8', borderRadius: Radii.full, paddingVertical: 3, paddingHorizontal: 10 }}>
                    <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.xs, color: '#fff' }}>{t('home.advancedModeBadge')}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setAdvancedWelcomeDismissed(true)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Text style={{ fontSize: 18, color: 'rgba(255,255,255,0.5)' }}>✕</Text>
                  </TouchableOpacity>
                </View>
                <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#fff' }}>{t('home.advancedWelcomeTitle')}</Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.85)', lineHeight: 20 }}>
                  {t('home.advancedWelcomeBody1')}
                </Text>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.85)', lineHeight: 20 }}>
                  {t('home.advancedWelcomeBody2Pre')}{' '}
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', color: '#A5B4FC' }}>{t('home.advancedWelcomeBody2Bold')}</Text>
                  {t('home.advancedWelcomeBody2Post')}
                </Text>
              </View>
            )}

            {/* ── Bouton "Tout ce que tu peux faire ici" ── */}
            <TouchableOpacity
              style={{ marginHorizontal: Spacing[4], marginTop: Spacing[3], backgroundColor: Colors.primary, borderRadius: Radii.lg, paddingVertical: 13, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}
              onPress={() => router.push('/(app)/help' as never)}
              activeOpacity={0.8}
            >
              <Text style={{ flex: 1, fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#fff' }}>{t('home.allFeaturesBtn')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 18, color: '#fff' }}>›</Text>
            </TouchableOpacity>

            {/* ── Pavé repliable « Ton agenda » ── */}
            <View style={{ marginHorizontal: Spacing[4], marginTop: Spacing[4], backgroundColor: '#FFFFFF', borderRadius: Radii.xl, borderWidth: 3, borderColor: '#2563EB', padding: Spacing[3] }}>
              <TouchableOpacity onPress={() => setAgendaOpen(v => !v)} activeOpacity={0.85}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 17, color: '#2563EB', flex: 1 }}>{t('home.agendaTitle')}</Text>
                  {(imminentEvents.length + imminentReminders.length) > 0 && (
                    <View style={{ backgroundColor: '#2563EB', borderRadius: Radii.full, minWidth: 24, paddingHorizontal: 8, paddingVertical: 2, alignItems: 'center' }}>
                      <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.xs, color: '#fff' }}>{imminentEvents.length + imminentReminders.length}</Text>
                    </View>
                  )}
                  <Text style={{ color: '#2563EB', fontSize: 18, fontWeight: '700' }}>{agendaOpen ? '▲' : '▼'}</Text>
                </View>
              </TouchableOpacity>
              {agendaOpen && (<>
            {/* ── Agenda : Aujourd'hui & Demain ── */}
            <View style={styles.imminentSection}>
              <Text style={styles.imminentTitle}>{t('home.todayAndTomorrow')}</Text>
              {(imminentEvents.length > 0 || imminentReminders.length > 0) ? (
                <>
                  {imminentEvents.map((event) => {
                    const dayLabel = event.daysUntil === 0 ? t('home.todayLabel') : t('home.tomorrowLabel');
                    const eventEmoji = event.eventType === 'birthday' ? '🎁' : '🌸';
                    return (
                      <View key={`${event.contact.id}-${event.eventType}`} style={styles.imminentCard}>
                        <View style={styles.imminentLeft}>
                          <Text style={styles.imminentEmoji}>{eventEmoji}</Text>
                          <View>
                            <Text style={styles.imminentName}>{event.contact.name}</Text>
                            <Text style={styles.imminentDay}>{dayLabel} · {event.eventType === 'birthday' ? t('home.eventTypeBirthday') : t('home.eventTypeNameday')}</Text>
                          </View>
                        </View>
                        <View style={styles.imminentActions}>
                          <TouchableOpacity style={styles.imminentBtn} activeOpacity={0.8} onPress={() => handleQuickSend(event)}>
                            <Text style={styles.imminentBtnText}>{t('home.sendBtn')}</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.imminentReminderBtn} activeOpacity={0.8} onPress={() => handleReminder(event)}>
                            <Text style={styles.imminentReminderBtnText}>⏰</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                  {imminentReminders.map(({ reminder, daysUntil }) => {
                    const dayLabel = daysUntil === 0 ? t('home.todayLabel') : t('home.tomorrowLabel');
                    return (
                      <TouchableOpacity
                        key={reminder.id}
                        style={styles.imminentCard}
                        activeOpacity={0.8}
                        onPress={() => router.push({ pathname: '/(app)/reminders/new', params: { editId: reminder.id, editTitle: reminder.title, editRecurrence: reminder.recurrence, editDayOfWeek: reminder.day_of_week ?? '', editDayOfMonth: reminder.day_of_month ?? '', editMonth: reminder.month ?? '', editOnceDate: reminder.once_date ?? '', editContactId: reminder.contact_id ?? '' } } as never)}
                      >
                        <View style={styles.imminentLeft}>
                          <Text style={styles.imminentEmoji}>⏰</Text>
                          <View>
                            <Text style={styles.imminentName}>{reminder.title}</Text>
                            <Text style={styles.imminentDay}>{dayLabel}</Text>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </>
              ) : (
                <View style={styles.imminentEmpty}>
                  <Text style={styles.imminentEmptyText}>{t('home.imminentEmpty')}</Text>
                </View>
              )}
            </View>

            {/* ── Agenda : Dans les jours suivants ── */}
            <Text style={[styles.imminentTitle, { marginLeft: Spacing[4], marginTop: Spacing[5] }]}>{t('home.upcomingDays')}</Text>
            <View style={styles.eventSummaryList}>
              <TouchableOpacity style={styles.eventSummaryRow} activeOpacity={0.75} onPress={() => router.push('/(app)/calendar' as never)}>
                <Text style={styles.eventSummaryEmoji}>🎁</Text>
                <Text style={styles.eventSummaryLabel}>{t('home.birthdays')}</Text>
                {birthdayEvents.length > 0 && <View style={styles.eventSummaryBadge}><Text style={styles.eventSummaryBadgeText}>{birthdayEvents.length}</Text></View>}
                <Text style={styles.eventSummaryChevron}>›</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.eventSummaryRow} activeOpacity={0.75} onPress={() => router.push({ pathname: '/(app)/calendar', params: { type: 'name_day' } } as never)}>
                <Text style={styles.eventSummaryEmoji}>🌸</Text>
                <Text style={styles.eventSummaryLabel}>{t('home.nameDaysFull')}</Text>
                {nameDayEvents.length > 0 && <View style={styles.eventSummaryBadge}><Text style={styles.eventSummaryBadgeText}>{nameDayEvents.length}</Text></View>}
                <Text style={styles.eventSummaryChevron}>›</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.eventSummaryRow} activeOpacity={0.75} onPress={() => router.push({ pathname: '/(app)/calendar', params: { type: 'custom' } } as never)}>
                <Text style={styles.eventSummaryEmoji}>📅</Text>
                <Text style={styles.eventSummaryLabel}>{t('home.otherEvents')}</Text>
                {customEvents.length > 0 && <View style={styles.eventSummaryBadge}><Text style={styles.eventSummaryBadgeText}>{customEvents.length}</Text></View>}
                <Text style={styles.eventSummaryChevron}>›</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.eventSummaryRow} activeOpacity={0.75} onPress={() => router.push({ pathname: '/(app)/calendar', params: { type: 'holidays' } } as never)}>
                <Text style={styles.eventSummaryEmoji}>🗓</Text>
                <Text style={styles.eventSummaryLabel}>{t('home.specialEvents')}</Text>
                {upcomingHolidaysCount > 0 && <View style={styles.eventSummaryBadge}><Text style={styles.eventSummaryBadgeText}>{upcomingHolidaysCount}</Text></View>}
                <Text style={styles.eventSummaryChevron}>›</Text>
              </TouchableOpacity>
              {partnerName && (
                <TouchableOpacity style={[styles.eventSummaryRow, { borderLeftWidth: 3, borderLeftColor: '#FF6B9D' }]} activeOpacity={0.75} onPress={() => router.push('/(app)/couple/' as never)}>
                  <Text style={styles.eventSummaryEmoji}>💑</Text>
                  <Text style={styles.eventSummaryLabel}>{t('home.partnerAgenda', { name: partnerName })}</Text>
                  {partnerEvents.length > 0 && <View style={styles.eventSummaryBadge}><Text style={styles.eventSummaryBadgeText}>{partnerEvents.length}</Text></View>}
                  <Text style={styles.eventSummaryChevron}>›</Text>
                </TouchableOpacity>
              )}
            </View>
              </>)}
            </View>

            {/* ── Baromètre de relation — carte accordéon spéciale ── */}
            {barometerContacts.length > 0 && (
              <View style={{ marginHorizontal: Spacing[4], marginTop: Spacing[4], borderRadius: Radii.xl, backgroundColor: '#FFF1F7', borderWidth: 3, borderColor: '#F43F5E', padding: Spacing[4], gap: 4 }}>
                <TouchableOpacity onPress={toggleBarometerCardFull} activeOpacity={0.85}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.md, color: Colors.onSurface, flex: 1 }}>{t('home.barometerTitle', { count: barometerContacts.length })}</Text>
                    <Text style={{ color: '#F43F5E', fontSize: 18, fontWeight: '700' }}>{barometerCardOpenFull ? '▲' : '▼'}</Text>
                  </View>
                </TouchableOpacity>
                {barometerCardOpenFull && (
                  <View style={{ gap: 10, marginTop: 8 }}>
                    {barometerContacts.map((c) => {
                      const firstName = c.name.trim().split(/\s+/).find((w: string) => w !== w.toUpperCase()) ?? c.name.split(' ')[0];
                      const msg = c.daysSinceLastMessage === null
                        ? t('contacts.barometerNeverWritten', { name: firstName })
                        : t('contacts.barometerDaysSince', { count: c.daysSinceLastMessage, name: firstName });
                      return (
                        <TouchableOpacity
                          key={c.id}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: Radii.lg, padding: 12, borderWidth: 1.5, borderColor: '#FBCFE8' }}
                          onPress={() => router.push({ pathname: '/(app)/create', params: { contactId: c.id } } as never)}
                          activeOpacity={0.85}
                        >
                          <Text style={{ fontSize: 28 }}>💌</Text>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: Colors.onSurface }}>{firstName}</Text>
                            <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant, lineHeight: 16 }}>{msg}</Text>
                          </View>
                          <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, color: Colors.primary }}>{t('home.writeBtn')}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            )}

            {premiumModesBlock}

            <PhotoCardPave />

            {/* Grille navigation rapide */}
            <View style={{ alignSelf: 'center', marginTop: Spacing[5], marginBottom: Spacing[2] }}>
              <Button3D label={t('home.backToLearningMode')} onPress={toggleHomeMode} color="#FFD600" shadowColor="#F57F17" textColor="#4A2000" />
            </View>
            <TouchableOpacity onPress={() => { const next = !quickNavOpen; setQuickNavOpen(next); SecureStore.setItemAsync('cc_quicknav_open', next ? 'open' : 'closed'); }} activeOpacity={0.8} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ECFEFF', borderWidth: 3, borderColor: '#0891B2', borderRadius: Radii.xl, paddingVertical: Spacing[3], paddingHorizontal: Spacing[4], marginHorizontal: Spacing[4], marginBottom: Spacing[4] }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: '#164E63', flex: 1, textAlign: 'center' }}>{t('home.quickNavTitle')}</Text>
              <Text style={{ color: '#0891B2', fontSize: 20, fontWeight: '700' }}>{quickNavOpen ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            {quickNavOpen && <View style={styles.quickGrid}>
              <QuickAction emoji="💬✨" label={t('home.quickCreateMessage')}    onPress={() => router.push('/(app)/create' as never)} accent />
              <SortedQuickActions items={[
                { emoji: '😎',  label: t('home.quickModeJeune'),       onPress: () => router.push('/(app)/mode-jeune' as never) },
                { emoji: '👥',  label: t('home.quickMyContacts'),      onPress: () => router.push('/(app)/contacts' as never) },
                { emoji: '📅',  label: t('home.quickAgenda'),          onPress: () => router.push('/(app)/agenda' as never) },
                { emoji: '📊',  label: t('home.quickDashboard'),       onPress: () => router.push('/(app)/dashboard' as never) },
                { emoji: '🎊',  label: t('home.quickAnimatedMsg'),     onPress: () => router.push('/(app)/cards/' as never) },
                { emoji: '🎁',  label: t('home.quickNewPot'),          onPress: () => router.push('/(app)/pot/new' as never) },
                { emoji: '📋',  label: t('home.quickMyPots'),          onPress: () => router.push('/(app)/pot' as never) },
                { emoji: '🌟',  label: t('home.navReferral'),          onPress: () => router.push('/(app)/referral/' as never) },
                { emoji: '🤖',  label: t('home.quickAutoSends'),       onPress: () => router.push('/(app)/auto-sends/' as never) },
                { emoji: '📢',  label: t('home.quickBroadcast'),       onPress: () => router.push('/(app)/broadcast/new' as never) },
                { emoji: '🔔',  label: t('home.quickGroupReminders'),  onPress: () => router.push('/(app)/group-reminders/' as never) },
                { emoji: '⏰',  label: t('home.quickReminders'),       onPress: () => router.push('/(app)/reminders/' as never) },
                { emoji: '🔢',  label: t('home.quickNumerologie'),     onPress: () => router.push('/(app)/numerologie' as never) },
                { emoji: '⭐',  label: t('home.quickZodiaque'),        onPress: () => router.push('/(app)/zodiac-season' as never) },
                { emoji: '💞',  label: t('home.quickCompat'),          onPress: () => router.push('/(app)/compat' as never) },
                { emoji: '🗓️', label: t('home.quickNewEvent'),        onPress: () => router.push('/(app)/calendar/new-event' as never) },
                { emoji: '🐾',  label: t('home.quickAnimalsWrite'),    onPress: () => setAnimalInfoVisible(true) },
                { emoji: '📡',  label: t('home.quickMorseSecret'),     onPress: () => setMorseInfoVisible(true) },
                { emoji: '🎉',  label: t('home.quickUnbirthday'),      onPress: () => router.push('/(app)/unbirthday' as never) },
                { emoji: '⬛',  label: t('home.quickQR'),              onPress: () => router.push('/(app)/qr/' as never) },
                { emoji: '🔔',  label: t('home.quickShareReminder'),   onPress: () => setReminderInfoVisible(true) },
                { emoji: '📒',  label: t('home.quickGuestbook'),       onPress: () => router.push('/(app)/guestbook/' as never) },
              ]} />
            </View>}

            {/* Derniers messages — carte accordéon */}
            {recentSent.length > 0 && (
              <View style={{ marginHorizontal: Spacing[4], marginTop: Spacing[4], borderRadius: Radii.xl, backgroundColor: '#F3EEFE', borderWidth: 1.5, borderColor: '#7C3AED30', padding: Spacing[4], gap: 4 }}>
                <TouchableOpacity onPress={toggleRecentMessagesCard} activeOpacity={0.85}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: Colors.onSurface, flex: 1 }}>{t('home.recentSentTitle', { count: recentSent.length })}</Text>
                    <Text style={{ color: '#7C3AED', fontSize: 18, fontWeight: '700' }}>{recentMessagesOpen ? '▲' : '▼'}</Text>
                  </View>
                </TouchableOpacity>
                {recentMessagesOpen && (
                  <View style={[styles.recentList, { marginHorizontal: 0, marginTop: 8 }]}>
                    {recentSent.map((msg) => (
                      <RecentMessageCard key={msg.id} contactName={msg.contact_name} format={msg.format} status={msg.status} date={msg.created_at} onPress={() => router.push(`/(app)/message/${msg.id}` as never)} />
                    ))}
                    <TouchableOpacity onPress={() => router.push({ pathname: '/(app)/creations', params: { filter: 'sent' } } as never)} style={{ alignSelf: 'center', marginTop: 4 }}>
                      <Text style={styles.collapseSeeAll}>{t('home.seeAllBtn')}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {/* Info strip */}
            <View style={styles.infoStrip}>
              <TouchableOpacity style={[styles.infoChip, { flex: 1 }]} onPress={() => router.push('/(app)/help' as never)} activeOpacity={0.75}>
                <Text style={styles.infoChipEmoji}>❓</Text>
                <Text style={styles.infoChipText}>{t('home.helpLabel')}</Text>
              </TouchableOpacity>
            </View>

            {/* Retour en mode simple */}
            <View style={{ alignSelf: 'center', marginTop: Spacing[3], marginBottom: Spacing[3] }}>
              <Button3D label={t('home.backToLearningMode')} onPress={toggleHomeMode} color="#FFD600" shadowColor="#F57F17" textColor="#4A2000" />
            </View>
          </View>
        )}

        {/* ══ Ancien contenu v1 (masqué) ══ */}
        {false && (<>
        <LinearGradient
          colors={appTheme.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <ConfettiBar />
          <View style={styles.heroBtnRow}>
            <TouchableOpacity
              style={styles.cakeBtn}
              onPress={() => router.push('/welcome' as never)}
              activeOpacity={0.75}
            >
              <Text style={styles.cakeBtnText}>{t('home.backToWelcome')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.searchBtn}
              onPress={() => router.push('/(app)/search' as never)}
              activeOpacity={0.75}
            >
              <Text style={styles.searchBtnText}>🔍</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.heroContent}>
            <Text style={styles.heroEmojis}>{greetingEmojis}</Text>
            <SantaGreeting text={greeting} style={styles.heroGreeting} />
            <TouchableOpacity
              onPress={() => router.push('/(app)/upcoming-events' as never)}
              activeOpacity={0.75}
            >
              <>
                    <Text style={styles.heroTagline} numberOfLines={3} adjustsFontSizeToFit>{tagline}</Text>
                    <View style={styles.heroSeeRow}>
                      <View style={[styles.heroSeeBtn, { marginTop: 0 }]}>
                        <Text style={styles.heroSeeBtnText}>{t('home.taglineSee')}</Text>
                      </View>
                    </View>
                  </>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* ── Météo locale ─────────────────────────────── */}
        {weather && (
          <View style={styles.weatherCard}>
            <Text style={styles.weatherEmoji}>{weather.emoji}</Text>
            <View style={styles.weatherInfo}>
              <Text style={styles.weatherTemp}>{weather.temp}°C · {weather.description}</Text>
              {weather.city && (
                <Text style={styles.weatherCity}>📍 {weather.city}</Text>
              )}
            </View>
          </View>
        )}

        {/* ── Signe du moment ──────────────────────────── */}
        <TouchableOpacity
          style={styles.zodiacSignBlock}
          onPress={() => router.push('/(app)/zodiac-season' as never)}
          activeOpacity={0.8}
        >
          <Text style={styles.zodiacSignEmoji}>{currentZodiacSign.emoji}</Text>
          <View style={styles.zodiacSignInfo}>
            <Text style={styles.zodiacSignTitle}>{t('home.zodiacSignLabel', { name: currentZodiacSign.name })}</Text>
            <Text style={styles.zodiacSignTrait} numberOfLines={1}>{currentZodiacSign.trait}</Text>
            <Text style={styles.zodiacSignSub}>
              {zodiacSeasonContacts.length > 0
                ? `${zodiacSeasonContacts.length} contact${zodiacSeasonContacts.length > 1 ? 's' : ''} concerné${zodiacSeasonContacts.length > 1 ? 's' : ''}`
                : 'Aucun contact pour ce signe'}
            </Text>
          </View>
          <Text style={styles.zodiacSignChevron}>›</Text>
        </TouchableOpacity>

        {/* ── Carte intro masquable ────────────────────── */}
        {introVisible
          ? <IntroCard
              onHelp={() => router.push('/(app)/help' as never)}
              onDismiss={handleDismissIntro}
            />
          : <IntroCardHint onShow={handleShowIntro} />
        }

        {/* ── Aujourd'hui & Demain ──────────────────────── */}
        <View style={styles.imminentSection}>
          <Text style={styles.imminentTitle}>{t('home.todayAndTomorrow')}</Text>
          {(imminentEvents.length > 0 || imminentReminders.length > 0) ? (
            <>
              {imminentEvents.map((event) => {
                const dayLabel = event.daysUntil === 0 ? t('home.todayLabel') : t('home.tomorrowLabel');
                const eventEmoji = event.eventType === 'birthday' ? '🎁' : '🌸';
                return (
                  <View key={`${event.contact.id}-${event.eventType}`} style={styles.imminentCard}>
                    <View style={styles.imminentLeft}>
                      <Text style={styles.imminentEmoji}>{eventEmoji}</Text>
                      <View>
                        <Text style={styles.imminentName}>{event.contact.name}</Text>
                        <Text style={styles.imminentDay}>{dayLabel} · {event.eventType === 'birthday' ? t('home.eventTypeBirthday') : t('home.eventTypeNameday')}</Text>
                      </View>
                    </View>
                    <View style={styles.imminentActions}>
                      <TouchableOpacity
                        style={styles.imminentBtn}
                        activeOpacity={0.8}
                        onPress={() => handleQuickSend(event)}
                      >
                        <Text style={styles.imminentBtnText}>{t('home.sendBtn')}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.imminentReminderBtn}
                        activeOpacity={0.8}
                        onPress={() => handleReminder(event)}
                      >
                        <Text style={styles.imminentReminderBtnText}>⏰</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
              {imminentReminders.map(({ reminder, daysUntil }) => {
                const dayLabel = daysUntil === 0 ? t('home.todayLabel') : t('home.tomorrowLabel');
                return (
                  <TouchableOpacity
                    key={reminder.id}
                    style={styles.imminentCard}
                    activeOpacity={0.8}
                    onPress={() => router.push({ pathname: '/(app)/reminders/new', params: { editId: reminder.id, editTitle: reminder.title, editRecurrence: reminder.recurrence, editDayOfWeek: reminder.day_of_week ?? '', editDayOfMonth: reminder.day_of_month ?? '', editMonth: reminder.month ?? '', editOnceDate: reminder.once_date ?? '', editContactId: reminder.contact_id ?? '' } } as never)}
                  >
                    <View style={styles.imminentLeft}>
                      <Text style={styles.imminentEmoji}>⏰</Text>
                      <View>
                        <Text style={styles.imminentName}>{reminder.title}</Text>
                        <Text style={styles.imminentDay}>{dayLabel}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </>
          ) : (
            <View style={styles.imminentEmpty}>
              <Text style={styles.imminentEmptyText}>{t('home.imminentEmpty')}</Text>
            </View>
          )}
        </View>

        {/* ── Événements à venir (résumé cliquable) ─────── */}
        <Text style={[styles.imminentTitle, { marginLeft: Spacing[4], marginTop: Spacing[5] }]}>{t('home.upcomingDays')}</Text>
        <View style={styles.eventSummaryList}>
          <TouchableOpacity
            style={styles.eventSummaryRow}
            activeOpacity={0.75}
            onPress={() => router.push('/(app)/calendar' as never)}
          >
            <Text style={styles.eventSummaryEmoji}>🎁</Text>
            <Text style={styles.eventSummaryLabel}>{t('home.birthdays')}</Text>
            {birthdayEvents.length > 0 && (
              <View style={styles.eventSummaryBadge}>
                <Text style={styles.eventSummaryBadgeText}>{birthdayEvents.length}</Text>
              </View>
            )}
            <Text style={styles.eventSummaryChevron}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.eventSummaryRow}
            activeOpacity={0.75}
            onPress={() => router.push({ pathname: '/(app)/calendar', params: { type: 'name_day' } } as never)}
          >
            <Text style={styles.eventSummaryEmoji}>🌸</Text>
            <Text style={styles.eventSummaryLabel}>{t('home.nameDaysFull')}</Text>
            {nameDayEvents.length > 0 && (
              <View style={styles.eventSummaryBadge}>
                <Text style={styles.eventSummaryBadgeText}>{nameDayEvents.length}</Text>
              </View>
            )}
            <Text style={styles.eventSummaryChevron}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.eventSummaryRow}
            activeOpacity={0.75}
            onPress={() => router.push({ pathname: '/(app)/calendar', params: { type: 'custom' } } as never)}
          >
            <Text style={styles.eventSummaryEmoji}>📅</Text>
            <Text style={styles.eventSummaryLabel}>{t('home.otherEvents')}</Text>
            {customEvents.length > 0 && (
              <View style={styles.eventSummaryBadge}>
                <Text style={styles.eventSummaryBadgeText}>{customEvents.length}</Text>
              </View>
            )}
            <Text style={styles.eventSummaryChevron}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.eventSummaryRow}
            activeOpacity={0.75}
            onPress={() => router.push({ pathname: '/(app)/calendar', params: { type: 'holidays' } } as never)}
          >
            <Text style={styles.eventSummaryEmoji}>🗓</Text>
            <Text style={styles.eventSummaryLabel}>{t('home.specialEvents')}</Text>
            {upcomingHolidaysCount > 0 && (
              <View style={styles.eventSummaryBadge}>
                <Text style={styles.eventSummaryBadgeText}>{upcomingHolidaysCount}</Text>
              </View>
            )}
            <Text style={styles.eventSummaryChevron}>›</Text>
          </TouchableOpacity>

          {partnerName && (
            <TouchableOpacity
              style={[styles.eventSummaryRow, { borderLeftWidth: 3, borderLeftColor: '#FF6B9D' }]}
              activeOpacity={0.75}
              onPress={() => router.push('/(app)/couple/' as never)}
            >
              <Text style={styles.eventSummaryEmoji}>💑</Text>
              <Text style={styles.eventSummaryLabel}>{t('home.partnerAgenda', { name: partnerName })}</Text>
              {partnerEvents.length > 0 && (
                <View style={styles.eventSummaryBadge}>
                  <Text style={styles.eventSummaryBadgeText}>{partnerEvents.length}</Text>
                </View>
              )}
              <Text style={styles.eventSummaryChevron}>›</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Accès rapide ──────────────────────────────── */}
        <SectionHeader title={t('home.quickAccess')} />
        <View style={styles.quickGrid}>
          <QuickAction
            emoji="💬✨"
            label={t('home.quickNewMessage')}
            onPress={() => router.push('/(app)/create/' as never)}
            accent
          />
          <QuickAction
            emoji="🎴"
            label="Je découvre mes cartes animées"
            onPress={() => router.push('/(app)/cards/' as never)}
          />
          <QuickAction
            emoji="👥"
            label={t('home.quickContacts')}
            onPress={() => router.push('/(app)/contacts/index' as never)}
          />
          <QuickAction
            emoji="🎁"
            label={t('home.quickPot')}
            onPress={() => router.push('/(app)/pot/new' as never)}
          />
          <QuickAction
            emoji="📋"
            label="Mes cagnottes en cours"
            onPress={() => router.push('/(app)/pot' as never)}
          />
          <QuickAction
            emoji="🌟"
            label={t('home.quickReferral')}
            onPress={() => router.push('/(app)/referral/' as never)}
          />
          <QuickAction
            emoji="🤖"
            label="Envois automatiques"
            onPress={() => router.push('/(app)/auto-sends/' as never)}
          />
          <QuickAction
            emoji="📢"
            label="Diffusion groupée"
            onPress={() => router.push('/(app)/broadcast/new' as never)}
          />
          <QuickAction
            emoji="🔔"
            label="Rappels collectifs"
            onPress={() => router.push('/(app)/group-reminders/' as never)}
          />
          <QuickAction
            emoji="⏰"
            label="Rappels personnalisés"
            onPress={() => router.push('/(app)/reminders/' as never)}
          />
          <QuickAction
            emoji="💑"
            label="Mode couple"
            onPress={() => router.push('/(app)/couple/' as never)}
          />
        </View>

        {/* ── Mes messages envoyés récemment ───────────── */}
        {recentSent.length > 0 && (
          <>
            <SectionHeader
              title="Mes derniers messages envoyés"
              action={t('common.seeAll')}
              onAction={() => router.push({ pathname: '/(app)/creations', params: { filter: 'sent' } } as never)}
            />
            <View style={styles.recentList}>
              {recentSent.map((msg) => (
                <RecentMessageCard
                  key={msg.id}
                  contactName={msg.contact_name}
                  format={msg.format}
                  status={msg.status}
                  date={msg.created_at}
                  onPress={() => router.push(`/(app)/message/${msg.id}` as never)}
                />
              ))}
            </View>
          </>
        )}

        {/* ── Mes brouillons ────────────────────────────── */}
        {recentDrafts.length > 0 && (
          <>
            <SectionHeader
              title="Mes brouillons"
              action={t('common.seeAll')}
              onAction={() => router.push({ pathname: '/(app)/creations', params: { filter: 'draft' } } as never)}
            />
            <Text style={styles.draftsSubtitle}>En attente d'envoi</Text>
            <View style={styles.recentList}>
              {recentDrafts.map((msg) => (
                <RecentMessageCard
                  key={msg.id}
                  contactName={msg.contact_name}
                  format={msg.format}
                  status={msg.status}
                  date={msg.created_at}
                  onPress={() => router.push(`/(app)/message/${msg.id}` as never)}
                />
              ))}
            </View>
          </>
        )}

        </>)}
        {/* fin {false && ( */}

        <View style={{ height: 60 }} />
      </ScrollView>

      {/* Aperçu Premium : bandeau fixe (rien n'est cliquable dans la page) */}
      {premiumPreview && (
        <View style={{ position: 'absolute', left: 12, right: 12, bottom: tabBarOffset + 8, backgroundColor: '#1F1147', borderRadius: 18, borderWidth: 2, borderColor: '#FDE047', padding: 14, gap: 10, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 10 }}>
          <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#FDE047', textAlign: 'center' }}>👀 Aperçu du mode Premium</Text>
          <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#FFFFFF', textAlign: 'center', lineHeight: 20 }}>Tu peux découvrir le menu, mais rien n'est cliquable. Passe en Premium pour tout débloquer.</Text>
          <TouchableOpacity onPress={() => router.push('/(app)/profile/premium' as never)} activeOpacity={0.85} style={{ borderRadius: Radii.full, backgroundColor: '#FDE047', paddingVertical: 12, alignItems: 'center' }}>
            <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: '#4A2000' }}>Passer en Premium ⭐</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={toggleHomeMode} activeOpacity={0.85} style={{ paddingVertical: 6, alignItems: 'center' }}>
            <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: '#C4B5FD' }}>← Revenir au mode Starter</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Modal info — tuiles du bloc Premium (Starter) */}
      <Modal visible={!!premiumInfo} transparent animationType="fade" onRequestClose={() => setPremiumInfo(null)}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 }} activeOpacity={1} onPress={() => setPremiumInfo(null)}>
          <View style={{ backgroundColor: '#4C1D95', borderRadius: 20, overflow: 'hidden', borderWidth: 3, borderColor: '#FDE047' }}>
            {premiumInfo?.image ? <Image source={premiumInfo.image} style={{ width: '100%', height: Math.round((SCREEN_WIDTH - 46) * 2 / 3) }} resizeMode="contain" /> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#fff', flex: 1, marginRight: 8 }}>{premiumInfo?.title}</Text>
              <TouchableOpacity onPress={() => setPremiumInfo(null)}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#fff' }}>{t('contacts.close')}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ paddingHorizontal: 16, paddingBottom: 20, gap: 8 }}>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.88)', lineHeight: 22 }}>{premiumInfo?.body}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#FDE047', marginTop: 4 }}>{t('home.animalModalPremium')}</Text>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal info — Tes animaux peuvent écrire */}
      <Modal visible={animalInfoVisible} transparent animationType="fade" onRequestClose={() => setAnimalInfoVisible(false)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 }}
          activeOpacity={1}
          onPress={() => setAnimalInfoVisible(false)}
        >
          <View style={{ backgroundColor: '#064E3B', borderRadius: 20, overflow: 'hidden', borderWidth: 3, borderColor: '#FDE047' }}>
            <Image source={MODE_IMAGES.tileAnimal} style={{ width: '100%', height: Math.round((SCREEN_WIDTH - 46) * 2 / 3) }} resizeMode="contain" />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#fff', flex: 1, marginRight: 8 }}>{t('home.animalModalTitle')}</Text>
              <TouchableOpacity onPress={() => setAnimalInfoVisible(false)}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#fff' }}>{t('contacts.close')}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ paddingHorizontal: 16, paddingBottom: 20, gap: 8 }}>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.88)', lineHeight: 20 }}>{t('home.animalCardIntro')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.88)', lineHeight: 22 }}>{t('home.animalCardBody')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: '#6EE7B7' }}>{t('home.animalModalCta')}</Text>
              {homeMode === 'simple' && (
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#FDE047', marginTop: 4 }}>{t('home.animalModalPremium')}</Text>
              )}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal info — Un secret dans ton message */}
      <Modal visible={morseInfoVisible} transparent animationType="fade" onRequestClose={() => setMorseInfoVisible(false)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 }}
          activeOpacity={1}
          onPress={() => setMorseInfoVisible(false)}
        >
          <View style={{ backgroundColor: '#1E1B4B', borderRadius: 20, overflow: 'hidden', borderWidth: 3, borderColor: '#F472B6' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#fff', flex: 1, marginRight: 8 }}>{t('home.morseModalTitle')}</Text>
              <TouchableOpacity onPress={() => setMorseInfoVisible(false)}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#fff' }}>{t('contacts.close')}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ paddingHorizontal: 16, paddingBottom: 20, gap: 8 }}>
              <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 18, color: '#E0E7FF', letterSpacing: 4, textAlign: 'center' }}>{'... . -.-. .-. . -'}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: 'rgba(165,180,252,0.7)', textAlign: 'center', fontStyle: 'italic' }}>{t('home.morseSubtitle')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.75)', lineHeight: 20, marginTop: 4 }}>{t('home.morseCardBody')}</Text>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal info — Partager un rappel */}
      <Modal visible={reminderInfoVisible} transparent animationType="fade" onRequestClose={() => setReminderInfoVisible(false)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 }}
          activeOpacity={1}
          onPress={() => setReminderInfoVisible(false)}
        >
          <View style={{ backgroundColor: '#7C2D12', borderRadius: 20, overflow: 'hidden', borderWidth: 3, borderColor: '#FDBA74' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#fff', flex: 1, marginRight: 8 }}>{t('home.reminderModalTitle')}</Text>
              <TouchableOpacity onPress={() => setReminderInfoVisible(false)}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#fff' }}>{t('contacts.close')}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ paddingHorizontal: 16, paddingBottom: 20, gap: 8 }}>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.88)', lineHeight: 20 }}>{t('home.reminderModalBody1')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.75)', lineHeight: 20 }}>{t('home.reminderModalBody2')}</Text>
              <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.xs, color: 'rgba(255,255,255,0.6)', marginTop: 4 }}>{t('home.reminderModalExampleLabel')}</Text>
              <View style={{ backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(253,186,116,0.4)', padding: 12 }}>
                <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: '#fff', lineHeight: 20, fontStyle: 'italic' }}>
                  {t('home.reminderModalExample')}
                </Text>
              </View>
              <Text style={{ fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: '#FDBA74' }}>{t('home.reminderModalCta')}</Text>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal aide — Horoscope festif */}
      <Modal visible={horoscopeHelpVisible} transparent animationType="fade" onRequestClose={() => setHoroscopeHelpVisible(false)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 }}
          activeOpacity={1}
          onPress={() => setHoroscopeHelpVisible(false)}
        >
          <View style={{ backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden', maxHeight: '85%' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#7C3AED', paddingHorizontal: 16, paddingVertical: 12 }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 14, color: '#fff', flex: 1, marginRight: 8 }}>
                {t('home.horoscopeModalTitle')}
              </Text>
              <TouchableOpacity onPress={() => setHoroscopeHelpVisible(false)}>
                <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#fff' }}>{t('contacts.close')}</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
              {[0, 1, 2, 3, 4].map((i) => ({ title: t(`home.horoscopeHelp${i}Title`), body: t(`home.horoscopeHelp${i}Body`) })).map((s) => (
                <View key={s.title} style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4, borderBottomWidth: 0.5, borderBottomColor: '#F3F4F6' }}>
                  <Text style={{ fontFamily: 'BeVietnamPro_700Bold', fontSize: 13, color: '#1F2937', marginBottom: 4 }}>{s.title}</Text>
                  <Text style={{ fontFamily: 'BeVietnamPro_400Regular', fontSize: 13, color: '#6B7280', lineHeight: 20, marginBottom: 8 }}>{s.body}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      <PremiumGateModal
        visible={premiumGateVisible}
        onClose={() => setPremiumGateVisible(false)}
        emoji="🍭"
        title="Le mode Premium est réservé aux abonnés"
        description="Passe en mode Premium pour profiter de l'appli dans son intégralité : horoscope du jour, numérologie, coin animaux, cartes animées et bien plus — avec un abonnement Premium ⭐"
      />
    </SafeAreaView>
  );
}

type TaglineCount = { total: number; today: number };

function buildTagline(birthdays: TaglineCount, nameDays: TaglineCount, others: TaglineCount, t: (key: string, opts?: Record<string, unknown>) => string): string {
  if (birthdays.total === 0 && nameDays.total === 0 && others.total === 0) return t('home.taglineCalm');
  // Précise « aujourd'hui », « à venir » ou un mélange des deux pour chaque catégorie
  const qualifier = (c: TaglineCount) =>
    c.today === 0 ? t('home.taglineLater')
    : c.today === c.total ? t('home.taglineToday')
    : t('home.taglineMixed', { today: c.today });
  const parts: string[] = [];
  if (birthdays.total > 0) parts.push(`${t('home.taglineBirthday', { count: birthdays.total })} ${qualifier(birthdays)}`);
  if (nameDays.total > 0)  parts.push(`${t('home.taglineNameday', { count: nameDays.total })} ${qualifier(nameDays)}`);
  if (others.total > 0)    parts.push(`${t('home.taglineOther', { count: others.total })} ${qualifier(others)}`);
  return parts.join('\n');
}

function getGreeting(name: string, t: (key: string, opts?: Record<string, unknown>) => string): string {
  const hour = new Date().getHours();
  if (hour >= 21) return t('greeting.night',     { name });
  if (hour >= 18) return t('greeting.evening',   { name });
  if (hour >= 13) return t('greeting.afternoon', { name });
  if (hour >= 6)  return t('greeting.morning',   { name });
  return                 t('greeting.night',     { name });
}

// Symbole du moment de la journée (affiché de part et d'autre du bouton « Voir »)
function getGreetingSymbol(): string {
  const hour = new Date().getHours();
  if (hour >= 21) return '🌙';
  if (hour >= 18) return '🌆';
  if (hour >= 13) return '🌤';
  if (hour >= 6)  return '☀️';
  return '🌙';
}

function getGreetingEmojis(): string {
  const hour = new Date().getHours();
  if (hour >= 21) return '🌙  ⭐  💫';
  if (hour >= 18) return '🌆  ✨  🌟';
  if (hour >= 13) return '🌤  🎉  ✨';
  if (hour >= 6)  return '☀️  🌸  ✨';
  return                 '🌙  ⭐  💫';
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 80 },
  scrollTablet: { maxWidth: 720, width: '100%', alignSelf: 'center' },

  // Hero
  hero: {
    marginHorizontal: Spacing[4],
    marginTop: Spacing[3],
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[4],
    overflow: 'hidden',
    borderRadius: 24,
    minHeight: 100,
  },
  confettiBar: { position: 'absolute', top: 0, left: 20, right: 20, height: 50 },
  confettiItem: { position: 'absolute', fontSize: 16, opacity: 0.5 },
  heroBtnRow: {
    position: 'absolute',
    top: Spacing[3],
    left: Spacing[4],
    right: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cakeBtn: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  searchBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  searchBtnText: { fontSize: 16 },
  cakeBtnText: {
    fontSize: 13,
    fontFamily: 'BeVietnamPro_700Bold',
    color: '#FF6B9D',
  },
  heroContent: { marginTop: Spacing[8], alignItems: 'center' },
  heroEmojis: {
    fontSize: 20,
    letterSpacing: 6,
    marginBottom: 6,
    color: Colors.white,
  },
  heroGreeting: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography['5xl'],
    color: Colors.white,
    marginBottom: 6,
    textAlign: 'center',
  },
  heroSeeBtn: {
    alignSelf: 'center',
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  heroSeeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginTop: 8,
  },
  heroSeeSymbol: {
    fontSize: 26,
  },
  heroSeeBtnText: {
    fontSize: 13,
    fontFamily: 'BeVietnamPro_700Bold',
    color: '#FF6B9D',
  },
  heroTagline: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.lg,
    color: 'rgba(255,255,255,0.95)',
    textAlign: 'center',
    lineHeight: 20,
    textDecorationLine: 'none',
  },

  // Section headers
  // Aujourd'hui & Demain
  imminentSection: {
    marginHorizontal: Spacing[4],
    marginTop: Spacing[5],
    gap: 10,
  },
  imminentTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.xl,
    color: Colors.onSurface,
    marginTop: Spacing[5],
    marginBottom: Spacing[3],
    borderLeftWidth: 3,
    borderLeftColor: C.primary,
    paddingLeft: Spacing[3],
  },
  imminentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.primaryContainer,
    borderRadius: Radii.xl,
    paddingVertical: 12,
    paddingHorizontal: Spacing[4],
    borderLeftWidth: 4,
    borderLeftColor: C.primary,
  },
  imminentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  imminentEmoji: { fontSize: 26 },
  imminentName: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  imminentDay: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  imminentEmpty: {
    paddingVertical: 18,
    paddingHorizontal: Spacing[4],
    backgroundColor: C.primaryContainer,
    borderRadius: Radii.xl,
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: C.primary,
  },
  imminentEmptyText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.xl,
    color: C.primary,
  },
  imminentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  imminentBtn: {
    backgroundColor: C.primary,
    borderRadius: Radii.full,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  imminentBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: Colors.white,
  },
  imminentReminderBtn: {
    width: 32,
    height: 32,
    borderRadius: Radii.full,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imminentReminderBtnText: { fontSize: 14 },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    paddingLeft: Spacing[3],
    marginLeft: Spacing[4],
    marginRight: Spacing[4],
    marginTop: Spacing[5],
    marginBottom: Spacing[3],
    borderLeftWidth: 3,
    borderLeftColor: C.primary,
  },
  sectionTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.xl,
    color: Colors.onSurface,
  },
  seeAll: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.base,
    color: C.primary,
  },

  // Events list (vertical)
  eventsList: {
    marginHorizontal: Spacing[4],
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    ...Shadows.sm,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceContainerHighest,
  },
  eventRowUrgent: {
    backgroundColor: C.primaryContainer,
  },
  eventAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  eventAvatarUrgent: { backgroundColor: C.primary },
  eventAvatarText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: Typography.md,
    color: Colors.white,
  },
  eventBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventBadgeText: { fontSize: 10 },
  eventInfo: { flex: 1 },
  eventName: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  eventDays: {
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  eventDaysUrgent: { color: C.primary, fontFamily: 'BeVietnamPro_600SemiBold' },
  eventChevron: { fontSize: 20, color: Colors.outlineVariant },
  createBtn: {
    backgroundColor: C.primary,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Radii.full,
  },
  createBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.xs,
    color: Colors.white,
  },

  // Empty section
  emptySection: {
    marginHorizontal: Spacing[4],
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: C.primaryContainer,
    borderStyle: 'dashed',
    padding: Spacing[5],
    alignItems: 'center',
    gap: 8,
  },
  emptySectionEmoji: { fontSize: 32 },
  emptySectionText: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },
  emptySectionBtn: {
    marginTop: 4,
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: Radii.full,
    backgroundColor: C.primary,
  },
  emptySectionBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.sm,
    color: Colors.white,
  },

  // Intro card
  introCard: {
    marginHorizontal: Spacing[4],
    marginTop: Spacing[4],
    backgroundColor: Colors.white,
    borderRadius: Radii['2xl'],
    padding: Spacing[5],
    borderLeftWidth: 4,
    borderLeftColor: C.primary,
    gap: 10,
    ...Shadows.sm,
  },
  introHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  introTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: Typography.xl,
    color: Colors.onSurface,
    flex: 1,
  },
  introSub: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurfaceVariant,
    marginBottom: 2,
    fontStyle: 'italic',
  },
  introRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  introEmoji: { fontSize: 18, lineHeight: 24 },
  introText: {
    flex: 1,
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.md,
    color: Colors.onSurface,
    lineHeight: 22,
  },
  introActions: {
    marginTop: Spacing[2],
    gap: 10,
  },
  introHelpBtn: {
    paddingVertical: 10,
    borderRadius: Radii.full,
    borderWidth: 1.5,
    borderColor: C.primaryContainer,
    alignItems: 'center',
    backgroundColor: C.primaryContainer + '40',
  },
  introHelpBtnText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
  },
  introDismissBtn: {
    fontSize: 16,
    color: Colors.outlineVariant,
    lineHeight: 22,
    paddingLeft: 8,
  },
  introHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: Spacing[4],
    marginTop: Spacing[4],
    paddingVertical: 12,
    paddingHorizontal: Spacing[4],
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
    ...Shadows.sm,
  },
  introHintText: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
  },
  introHintChevron: {
    fontSize: 22,
    lineHeight: 26,
  },

  // Event summary rows
  eventSummaryList: {
    marginHorizontal: Spacing[4],
    marginTop: Spacing[5],
    gap: 10,
  },
  eventSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: Spacing[4],
    gap: 12,
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    ...Shadows.sm,
  },
  eventSummaryEmoji: { fontSize: 22 },
  eventSummaryLabel: {
    flex: 1,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  eventSummaryBadge: {
    backgroundColor: C.primary,
    borderRadius: Radii.full,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventSummaryBadgeText: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.xs,
    color: Colors.white,
  },
  eventSummaryChevron: { fontSize: 20, color: Colors.outlineVariant },

  // Quick actions
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing[4],
    gap: 8,
  },
  quickAction: {
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[2],
    alignItems: 'center',
    gap: 6,
    ...Shadows.sm,
  },
  quickActionAccent: { backgroundColor: C.primary },
  quickActionEmoji: { fontSize: 28 },
  quickActionLabel: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: Colors.onSurface,
    textAlign: 'center',
  },
  quickActionLabelAccent: { color: Colors.white },

  // Recent messages
  recentList: { marginHorizontal: Spacing[4], gap: 10 },
  draftsSubtitle: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.base,
    color: Colors.onSurface,
    fontStyle: 'italic',
    marginHorizontal: Spacing[4],
    marginTop: -6,
    marginBottom: 6,
  },
  recentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radii.lg,
    padding: Spacing[3],
    gap: 12,
    ...Shadows.sm,
  },
  recentEmoji: { fontSize: 28 },
  recentInfo: { flex: 1 },
  recentName: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  recentDate: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
  },
  recentStatus: {
    fontFamily: 'BeVietnamPro_500Medium',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  recentArrow: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: 22,
    color: Colors.outlineVariant,
  },

  // Zodiac season bloc
  zodiacSection: {
    marginHorizontal: Spacing[4],
    marginTop: Spacing[5],
    backgroundColor: Colors.white,
    borderRadius: Radii.xl,
    paddingVertical: 12,
    paddingHorizontal: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderLeftWidth: 4,
    borderLeftColor: C.primary,
    ...Shadows.sm,
  },
  zodiacLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  zodiacEmoji: { fontSize: 26 },
  zodiacInfo: { flex: 1 },
  zodiacTitle: {
    fontFamily: 'BeVietnamPro_700Bold',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  zodiacSub: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: C.primary,
    marginTop: 1,
  },
  zodiacAvatars: {
    flexDirection: 'row',
    gap: -8,
  },
  zodiacAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  zodiacAvatarMore: {
    backgroundColor: Colors.surfaceContainerHighest,
  },
  zodiacAvatarText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    color: Colors.white,
  },
  zodiacChevron: { fontSize: 22, color: Colors.outlineVariant },

  weatherCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing[4],
    marginTop: Spacing[3],
    paddingVertical: 10,
    paddingHorizontal: Spacing[4],
    backgroundColor: Colors.white,
    borderRadius: Radii.lg,
    gap: 10,
    borderWidth: 1,
    borderColor: C.primaryContainer,
    ...Shadows.sm,
  },
  weatherEmoji:  { fontSize: 26 },
  weatherInfo:   { flex: 1, gap: 1 },
  weatherTemp:   { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.base, color: Colors.onSurface },
  weatherCity:   { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.xs, color: Colors.onSurfaceVariant },

  zodiacSignBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing[4],
    marginTop: Spacing[3],
    marginBottom: Spacing[1],
    backgroundColor: Colors.white,
    borderRadius: Radii.lg,
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[4],
    gap: 12,
    ...Shadows.sm,
  },
  zodiacSignEmoji: { fontSize: 28 },
  zodiacSignInfo: { flex: 1 },
  zodiacSignTitle: {
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.md,
    color: Colors.onSurface,
  },
  zodiacSignTrait: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.xs,
    color: Colors.onSurfaceVariant,
    fontStyle: 'italic',
    marginTop: 1,
  },
  zodiacSignSub: {
    fontFamily: 'BeVietnamPro_400Regular',
    fontSize: Typography.sm,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  zodiacSignChevron: { fontSize: 22, color: Colors.outlineVariant },

  // ── Mode simple — nouveaux styles ───────────────────────────────────────
  welcomeCard: { marginHorizontal: Spacing[4], marginTop: Spacing[3], borderRadius: Radii.xl, padding: Spacing[4], gap: 8 },
  welcomeCardTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 26, color: '#fff', lineHeight: 32 },
  welcomeTagline: { fontFamily: 'BeVietnamPro_400Regular', fontSize: 14, color: 'rgba(255,255,255,0.88)', lineHeight: 21 },
  introAccItem: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: Radii.lg, padding: 12, gap: 6 },
  introAccEmoji: { fontSize: 20 },
  introAccTitle: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#fff' },
  introAccBodyText: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: 'rgba(255,255,255,0.9)', lineHeight: 22, marginTop: 6 },
  onboardingNote: { marginHorizontal: Spacing[4], marginTop: Spacing[4], backgroundColor: '#F3EFFF', borderRadius: Radii.lg, padding: Spacing[3], gap: 4 },
  onboardingNoteText: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: '#4C1D95', lineHeight: 22, textAlign: 'center' },
  onboardingNoteBold: { fontFamily: 'BeVietnamPro_700Bold' },
  onboardingNoteFooter: { fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.xs, color: '#7C3AED' },
  modeSmallBtn: { alignSelf: 'center', marginTop: Spacing[3], backgroundColor: '#7C3AED', borderRadius: Radii.full, paddingVertical: 10, paddingHorizontal: 24 },
  modeSmallBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#fff' },
  pageTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography['2xl'], color: Colors.onSurface, marginHorizontal: Spacing[4], marginTop: Spacing[5] },
  pageSubtitle: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: Colors.onSurfaceVariant, marginHorizontal: Spacing[4], marginTop: 4, lineHeight: 22 },

  profileIntroCard: { marginHorizontal: Spacing[4], marginTop: Spacing[4], backgroundColor: '#EDE9FE', borderRadius: Radii.xl, padding: Spacing[4], borderWidth: 3, borderColor: '#7C3AED' },
  profileIntroBadge: { alignSelf: 'flex-start', backgroundColor: '#7C3AED', borderRadius: Radii.full, paddingVertical: 4, paddingHorizontal: 12, marginBottom: 10 },
  profileIntroBadgeText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.xs, color: '#fff' },
  profileIntroBody: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  profileIntroEmoji: { fontSize: 32 },
  profileIntroCenter: { flex: 1, gap: 8 },
  profileIntroTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: Colors.onSurface },
  profileIntroDesc: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 20 },
  profileIntroBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#7C3AED', borderRadius: Radii.full, paddingVertical: 10, paddingHorizontal: 16, alignSelf: 'flex-start', gap: 6 },
  profileIntroBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#fff' },
  profileIntroBtnArrow: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  profileIntroBtnArrowText: { fontSize: 14, color: '#fff' },
  profileIntroRightEmoji: { fontSize: 32 },

  featuredCard: { marginHorizontal: Spacing[4], marginTop: Spacing[3], backgroundColor: '#E0F2FE', borderRadius: Radii.xl, padding: Spacing[4], borderWidth: 3, borderColor: '#0891B2' },
  contactBadge: { alignSelf: 'flex-start', backgroundColor: C.primary, borderRadius: Radii.full, paddingVertical: 4, paddingHorizontal: 12, marginBottom: 10 },
  contactBadgeText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.xs, color: '#fff' },
  messageBadge: { alignSelf: 'flex-start', backgroundColor: '#9333EA', borderRadius: Radii.full, paddingVertical: 4, paddingHorizontal: 12, marginBottom: 10 },
  messageBadgeText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.xs, color: '#fff' },
  messageCard: { backgroundColor: '#FDF4FF', borderColor: '#A855F7', borderWidth: 3 },
  messageBtnColor: { backgroundColor: '#9333EA' },
  featuredBody: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featuredLeftEmoji: { fontSize: 36 },
  featuredCenter: { flex: 1, gap: 8 },
  featuredTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: Colors.onSurface },
  featuredSub: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.sm, color: Colors.onSurfaceVariant, lineHeight: 20 },
  featuredBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.primary, borderRadius: Radii.full, paddingVertical: 10, paddingHorizontal: 16, alignSelf: 'flex-start', gap: 6 },
  featuredBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: '#fff' },
  featuredBtnArrow: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  featuredBtnArrowText: { fontSize: 14, color: '#fff' },
  featuredRightEmoji: { fontSize: 36 },

  quickSectionLabel: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.xl, color: Colors.onSurface, marginHorizontal: Spacing[4], marginTop: Spacing[5], marginBottom: Spacing[2], textAlign: 'center' },
  quickSectionSub: { fontFamily: 'BeVietnamPro_400Regular', fontSize: Typography.base, color: Colors.onSurfaceVariant, marginHorizontal: Spacing[4], marginBottom: Spacing[2], lineHeight: 22 },
  infoStrip: { flexDirection: 'row', marginHorizontal: Spacing[4], marginTop: Spacing[4], gap: 8 },
  infoChip: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.surfaceContainerHighest, borderRadius: Radii.lg, paddingVertical: 12, paddingHorizontal: 14 },
  infoChipEmoji: { fontSize: 18 },
  infoChipText: { fontFamily: 'BeVietnamPro_500Medium', fontSize: Typography.sm, color: Colors.onSurface },
  bottomBanner: { marginHorizontal: Spacing[4], marginTop: Spacing[4], backgroundColor: '#5B21B6', borderRadius: Radii.xl, padding: Spacing[4], flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 5, borderBottomColor: '#3B0764' },
  bottomBannerTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: Typography.lg, color: '#fff', marginBottom: 4 },
  bottomBannerBtn: { flexDirection: 'row', alignItems: 'center' },
  bottomBannerBtnText: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: 'rgba(255,255,255,0.9)' },
  bottomBannerArrow: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: 'rgba(255,255,255,0.9)' },
  bottomBannerSub: { fontFamily: 'BeVietnamPro_700Bold', fontSize: Typography.sm, color: 'rgba(255,255,255,0.9)', marginTop: 4 },
  bottomBannerEmoji: { fontSize: 36 },
  collapseSeeAll: { fontFamily: 'BeVietnamPro_600SemiBold', fontSize: Typography.sm, color: C.primary },
  });
}
