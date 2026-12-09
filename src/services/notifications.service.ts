import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Contact, UpcomingEvent } from '../types/models';
import { Config } from '../constants/config';
import { extractFirstName, extractLastName } from '../utils/nameHelpers';
import { getUpcomingHolidays, type HolidayWithDate } from '../utils/generalHolidays';
import * as SecureStore from '../utils/storage';

// Configure le handler global (affichage même en foreground)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ── Permissions ────────────────────────────────

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('birthdays', {
      name: 'Anniversaires',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

// ── Planification ──────────────────────────────

/**
 * Déclencheur d'une notification dont le jour d'envoi est triggerDays jours d'ici :
 *  - un jour futur, ou aujourd'hui avant 9h : notification programmée à 9h ;
 *  - aujourd'hui après 9h : envoi immédiat, UNE SEULE FOIS par jour et par notification
 *    (sinon chaque reprogrammation — lancement de l'appli, retour au premier plan —
 *    renverrait la même notification) ;
 *  - undefined : déjà envoyée aujourd'hui, on n'en crée pas de nouvelle.
 */
async function resolveTrigger(
  triggerDays: number,
  triggerDate: Date,
  key: string,
): Promise<Notifications.NotificationTriggerInput | undefined> {
  const dated = { type: Notifications.SchedulableTriggerInputTypes.DATE, date: triggerDate } as const;
  if (triggerDays > 0 || triggerDate.getTime() > Date.now()) return dated;
  const n = new Date();
  const day = `${n.getFullYear()}-${n.getMonth() + 1}-${n.getDate()}`;
  const firedKey = `cc_notif_fired_${key}_${day}`;
  if ((await SecureStore.getItemAsync(firedKey)) === '1') return undefined;
  await SecureStore.setItemAsync(firedKey, '1');
  return null;
}

/**
 * Planifie un rappel pour un événement donné (anniversaire ou fête).
 * Le rappel est envoyé X jours avant l'événement à 9h00.
 */
export async function scheduleEventReminder(
  event: UpcomingEvent,
  daysBefore: number = Config.defaultReminderDaysBefore,
): Promise<string | null> {
  const triggerDays = event.daysUntil - daysBefore;
  if (triggerDays < 0) return null; // trop tard

  const triggerDate = new Date();
  triggerDate.setDate(triggerDate.getDate() + triggerDays);
  triggerDate.setHours(9, 0, 0, 0);

  const raw = event.contact.name;
  const firstName = extractFirstName(raw).trim() || raw;
  const fullName = `${firstName} ${extractLastName(raw)}`.trim() || raw;
  const de = /^[aeiouyéèêàâîïôûh]/i.test(firstName) ? "d'" : 'de ';
  const when =
    daysBefore === 0 ? "aujourd'hui"
    : daysBefore === 1 ? 'demain'
    : `dans ${daysBefore} jours`;

  const title = event.eventType === 'birthday'
    ? `🎁 C'est l'anniversaire ${de}${fullName} ${when}.`
    : `🌸 C'est la fête ${de}${fullName} ${when}.`;

  const body = "N'oubliez pas de lui envoyer un message. ❤️";

  const trigger = await resolveTrigger(triggerDays, triggerDate, `${event.contact.id}_${event.eventType}_${daysBefore}`);
  if (trigger === undefined) return null; // déjà envoyée aujourd'hui

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: { contactId: event.contact.id, eventType: event.eventType },
      sound: 'default',
    },
    trigger,
  });

  return id;
}

/**
 * Planifie des rappels pour tous les événements à venir d'une liste,
 * et aussi pour les fêtes généralistes des 60 prochains jours.
 * Annule d'abord tous les rappels existants.
 * daysBeforeList : tableau des jours avant l'événement où envoyer un rappel
 * Ex : [7, 3, 1, 0] = J-7, J-3, J-1 et Jour J
 */
// Les appels sont mis en file : chaque programmation annule puis recrée tout, il ne faut pas qu'elles se chevauchent.
let scheduleQueue: Promise<unknown> = Promise.resolve();
export function scheduleAllReminders(
  events: UpcomingEvent[],
  daysBeforeList: number[] = [Config.defaultReminderDaysBefore],
): Promise<void> {
  const next = scheduleQueue.then(() => scheduleAllRemindersNow(events, daysBeforeList));
  scheduleQueue = next.catch(() => {});
  return next;
}

async function scheduleAllRemindersNow(
  events: UpcomingEvent[],
  daysBeforeList: number[],
): Promise<void> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) return;

  // Annuler les rappels précédents
  await Notifications.cancelAllScheduledNotificationsAsync();

  // Rappels contacts — un rappel par jour souhaité et par événement
  const contactPromises = events
    .filter((e) => e.daysUntil <= 30)
    .flatMap((e) => daysBeforeList.map((d) => scheduleEventReminder(e, d)));

  // Rappels fêtes généralistes (60 prochains jours)
  const upcomingHolidays = getUpcomingHolidays(60);
  const holidayPromises = upcomingHolidays.map((h) => scheduleHolidayReminder(h));

  await Promise.allSettled([...contactPromises, ...holidayPromises]);
}

/**
 * Planifie une notification pour une fête généraliste.
 */
async function scheduleHolidayReminder(holiday: HolidayWithDate): Promise<string | null> {
  const triggerDays = holiday.daysUntil - holiday.notifyDaysBefore;
  if (triggerDays < 0) return null; // trop tard pour notifier

  const triggerDate = new Date();
  triggerDate.setDate(triggerDate.getDate() + triggerDays);
  triggerDate.setHours(9, 0, 0, 0);

  const isToday = triggerDays === 0;
  const trigger = await resolveTrigger(triggerDays, triggerDate, `h_${holiday.id}`);
  if (trigger === undefined) return null; // déjà envoyée aujourd'hui

  const title = isToday
    ? `${holiday.emoji} ${holiday.name} — c'est aujourd'hui !`
    : `${holiday.emoji} ${holiday.name} dans ${holiday.notifyDaysBefore} jour${holiday.notifyDaysBefore > 1 ? 's' : ''}`;

  const body = holiday.hasMessageCta
    ? "C'est le moment de créer un message pour l'occasion ✨"
    : 'Marque l\'occasion avec tes proches 🎉';

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: { holidayId: holiday.id, occasion: holiday.occasion ?? null },
      sound: 'default',
    },
    trigger,
  });
}

/**
 * Planifie des rappels quotidiens pour un événement personnalisé.
 *
 * remindBefore=0 → 1 notif le jour J
 * remindBefore=3 → notifs J-3, J-2, J-1 et J (4 notifs)
 * remindBefore=7 → notifs J-7 … J (8 notifs)
 *
 * Chaque notif est envoyée à `remindHour:00` (9h par défaut).
 * Retourne les identifiants des notifications planifiées.
 */
export async function scheduleCustomEventReminders(
  title: string,
  eventDateISO: string, // "YYYY-MM-DD"
  remindBefore: number,
  remindHour = Config.reminderHour,
): Promise<string[]> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) return [];

  // Reconstruire la date de l'événement en heure locale (évite le décalage UTC)
  const [y, mo, d] = eventDateISO.split('-').map(Number);
  const eventDate = new Date(y, mo - 1, d);
  eventDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const daysUntilEvent = Math.round((eventDate.getTime() - today.getTime()) / 86400000);
  if (daysUntilEvent < 0) return []; // événement passé

  const ids: string[] = [];
  const startOffset = Math.min(remindBefore, daysUntilEvent);

  // daysLeft va de startOffset (J-N) à 0 (J)
  for (let daysLeft = startOffset; daysLeft >= 0; daysLeft--) {
    const daysFromNow = daysUntilEvent - daysLeft;

    const trigger = new Date();
    trigger.setDate(trigger.getDate() + daysFromNow);
    trigger.setHours(remindHour, 0, 0, 0);

    if (trigger <= new Date()) continue; // heure déjà passée

    const notifTitle =
      daysLeft === 0 ? `🎉 ${title} — c'est aujourd'hui !`
      : daysLeft === 1 ? `🔥 ${title} — c'est demain !`
      : `📅 ${title} — dans ${daysLeft} jours`;

    const body =
      daysLeft === 0
        ? "C'est le grand jour ! 🎉"
        : `Plus que ${daysLeft} jour${daysLeft > 1 ? 's' : ''} avant votre événement.`;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: notifTitle,
        body,
        data: { customEvent: true, eventTitle: title },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: trigger,
      },
    });
    ids.push(id);
  }

  return ids;
}

export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

// ── Anniversaires des animaux ───────────────────

export async function schedulePetBirthdayReminders(
  pets: Array<{ name: string; birthday: string | null; pet_type: string | null }>,
): Promise<void> {
  const PET_EMOJI: Record<string, string> = {
    chien: '🐶', chat: '🐱', lapin: '🐰', cheval: '🐴', hamster: '🐹',
    perroquet: '🦜', cochon_d_inde: '🐾', souris: '🐭', poisson: '🐠', tortue: '🐢',
  };

  for (const pet of pets) {
    if (!pet.birthday) continue;
    const [, mm, dd] = pet.birthday.split('-');
    if (!mm || !dd) continue;

    const now = new Date();
    const thisYear = now.getFullYear();
    let trigger = new Date(thisYear, parseInt(mm) - 1, parseInt(dd), 9, 0, 0);
    // Si déjà passé cette année, planifier pour l'an prochain
    if (trigger <= now) trigger.setFullYear(thisYear + 1);

    const emoji = PET_EMOJI[pet.pet_type ?? ''] ?? '🐾';
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${emoji} C'est l'anniversaire de ${pet.name} !`,
        body: `Pense à lui souhaiter — et pourquoi pas lui écrire un petit message de sa part 🎂`,
        data: { type: 'pet_birthday', petName: pet.name },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: trigger,
      },
    });
  }
}

export async function getScheduledRemindersCount(): Promise<number> {
  const notifs = await Notifications.getAllScheduledNotificationsAsync();
  return notifs.length;
}
