import React, { useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useUpcomingEvents } from '../../src/hooks/useContacts';
import { useUpcomingCustomEvents } from '../../src/hooks/useCustomEvents';
import { useUpcomingReminders, recurrenceLabel, type UpcomingReminder } from '../../src/hooks/useReminders';
import { useCreateStore } from '../../src/stores/createStore';
import { humanDaysUntil, isUrgent } from '../../src/utils/dateHelpers';
import { useTranslation } from 'react-i18next';
import { Colors, Typography, Spacing, Radii, Shadows } from '../../src/constants/theme';
import { useColors } from '../../src/hooks/useColors';
import { BackHeader } from '../../src/components/ui/BackHeader';
import { extractFirstName } from '../../src/utils/nameHelpers';
import type { UpcomingEvent } from '../../src/types/models';

// ── Ligne événement ────────────────────────────────────────────────────────────
function EventRow({ event, onPress, onCreate, onReminder }: {
  event: UpcomingEvent;
  onPress: () => void;
  onCreate: () => void;
  onReminder: () => void;
}) {
  const { t, i18n } = useTranslation();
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
      style={[styles.row, urgent && styles.rowUrgent]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.avatar, urgent && styles.avatarUrgent]}>
        <Text style={styles.avatarText}>{initials}</Text>
        {urgent && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>🔥</Text>
          </View>
        )}
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{event.contact.name}</Text>
        <Text style={[styles.days, urgent && styles.daysUrgent]}>
          {isBirthday && event.contact.birthday
            ? `${t('upcomingEvents.bornOn')} ${new Date(event.contact.birthday).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' })} · ${humanDaysUntil(event.daysUntil, t)}`
            : humanDaysUntil(event.daysUntil, t)}
        </Text>
      </View>

      <View style={styles.actionsCol}>
        <TouchableOpacity
          style={styles.createBtn}
          onPress={(e) => { e.stopPropagation(); onCreate(); }}
          activeOpacity={0.85}
        >
          <Text style={styles.createBtnText}>{t('upcomingEvents.createBtn')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.reminderBtn}
          onPress={(e) => { e.stopPropagation(); onReminder(); }}
          activeOpacity={0.85}
        >
          <Text style={styles.reminderBtnText}>⏰</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

type CustomEventItem = ReturnType<typeof useUpcomingCustomEvents>[number] & { daysUntil: number };
type OtherItem =
  | { kind: 'custom'; daysUntil: number; event: CustomEventItem }
  | { kind: 'reminder'; daysUntil: number; reminder: UpcomingReminder['reminder'] };

// ── Section header ─────────────────────────────────────────────────────────────
function SectionTitle({ label }: { label: string }) {
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  return <Text style={styles.sectionTitle}>{label}</Text>;
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function UpcomingEventsScreen() {
  const { t } = useTranslation();
  const C = useColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const router = useRouter();
  const events = useUpcomingEvents(30);
  const customEvents = useUpcomingCustomEvents(30);
  const upcomingReminders = useUpcomingReminders(30);
  const { reset, setContact, setOccasion } = useCreateStore();

  const birthdayEvents = useMemo(
    () => events.filter((e) => e.eventType === 'birthday'),
    [events],
  );
  const nameDayEvents = useMemo(
    () => events.filter((e) => e.eventType === 'name_day'),
    [events],
  );

  // Tri des événements custom par date croissante
  const sortedCustomEvents = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return [...customEvents]
      .map((e) => {
        const [y, mo, d] = e.event_date.split('-').map(Number);
        const diff = Math.round((new Date(y, mo - 1, d).getTime() - today.getTime()) / 86400000);
        return { ...e, daysUntil: diff };
      })
      .sort((a, b) => a.daysUntil - b.daysUntil);
  }, [customEvents]);

  const handleContactPress = useCallback(
    (event: UpcomingEvent) => router.push(`/(app)/contact/${event.contact.id}` as never),
    [router],
  );

  const handleCreate = useCallback(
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

  const handleCustomReminder = useCallback(
    (event: { title: string; event_date: string }) => {
      const [, mo, d] = event.event_date.split('-').map(Number);
      router.push({
        pathname: '/(app)/reminders/new',
        params: {
          editTitle: event.title,
          editRecurrence: 'yearly',
          editMonth: String(mo),
          editDayOfMonth: String(d),
        },
      } as never);
    },
    [router],
  );

  const handleEditReminder = useCallback(
    (r: UpcomingReminder['reminder']) => {
      router.push({
        pathname: '/(app)/reminders/new',
        params: {
          editId:         r.id,
          editTitle:      r.title,
          editRecurrence: r.recurrence,
          editDayOfWeek:  r.day_of_week  ?? '',
          editDayOfMonth: r.day_of_month ?? '',
          editMonth:      r.month        ?? '',
          editOnceDate:   r.once_date    ?? '',
          editContactId:  r.contact_id   ?? '',
        },
      } as never);
    },
    [router],
  );

  // « Autres événements » = événements personnalisés + rappels, triés par date
  const otherEvents = useMemo<OtherItem[]>(
    () => [
      ...sortedCustomEvents.map((event) => ({ kind: 'custom' as const, daysUntil: event.daysUntil, event })),
      ...upcomingReminders.map(({ reminder, daysUntil }) => ({ kind: 'reminder' as const, daysUntil, reminder })),
    ].sort((a, b) => a.daysUntil - b.daysUntil),
    [sortedCustomEvents, upcomingReminders],
  );

  const isToday = (e: { daysUntil: number }) => e.daysUntil === 0;
  const isLater = (e: { daysUntil: number }) => e.daysUntil > 0;

  const isEmpty = birthdayEvents.length === 0 && nameDayEvents.length === 0 && otherEvents.length === 0;

  const allEvents = [...birthdayEvents, ...nameDayEvents, ...otherEvents];
  const hasToday = allEvents.some(isToday);
  const hasLater = allEvents.some(isLater);
  const screenTitle = hasToday && hasLater ? t('upcomingEvents.titleBoth')
    : hasToday ? t('upcomingEvents.titleToday')
    : hasLater ? t('upcomingEvents.titleLater')
    : t('upcomingEvents.title');

  const renderContactSection = (label: string, list: UpcomingEvent[], keySuffix: string) => {
    if (list.length === 0) return null;
    return (
      <>
        <SectionTitle label={label} />
        <View style={styles.list}>
          {list.map((event, i) => (
            <View key={`${event.contact.id}-${keySuffix}`}>
              <EventRow
                event={event}
                onPress={() => handleContactPress(event)}
                onCreate={() => handleCreate(event)}
                onReminder={() => handleReminder(event)}
              />
              {i < list.length - 1 && <View style={styles.divider} />}
            </View>
          ))}
        </View>
      </>
    );
  };

  const renderOthersSection = (label: string, list: OtherItem[]) => {
    if (list.length === 0) return null;
    return (
      <>
        <SectionTitle label={label} />
        <View style={styles.list}>
          {list.map((item, i) => {
            const urgent = item.daysUntil <= 15;
            const divider = i < list.length - 1 && <View style={styles.divider} />;
            if (item.kind === 'custom') {
              const { event } = item;
              return (
                <View key={`custom-${event.id}`}>
                  <View style={[styles.row, urgent && styles.rowUrgent]}>
                    <View style={[styles.avatar, urgent && styles.avatarUrgent]}>
                      <Text style={styles.avatarText}>📅</Text>
                    </View>
                    <View style={styles.info}>
                      <Text style={styles.name} numberOfLines={1}>{event.title}</Text>
                      <Text style={[styles.days, urgent && styles.daysUrgent]}>{humanDaysUntil(item.daysUntil, t)}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.reminderBtn}
                      onPress={() => handleCustomReminder(event)}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.reminderBtnText}>⏰</Text>
                    </TouchableOpacity>
                  </View>
                  {divider}
                </View>
              );
            }
            const { reminder } = item;
            return (
              <View key={`reminder-${reminder.id}`}>
                <TouchableOpacity
                  style={[styles.row, urgent && styles.rowUrgent]}
                  onPress={() => handleEditReminder(reminder)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.avatar, urgent && styles.avatarUrgent]}>
                    <Text style={styles.avatarText}>⏰</Text>
                  </View>
                  <View style={styles.info}>
                    <Text style={styles.name} numberOfLines={1}>{reminder.title}</Text>
                    <Text style={[styles.days, urgent && styles.daysUrgent]}>
                      {recurrenceLabel(reminder)} · {humanDaysUntil(item.daysUntil, t)}
                    </Text>
                  </View>
                </TouchableOpacity>
                {divider}
              </View>
            );
          })}
        </View>
      </>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BackHeader title={screenTitle} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Bouton créer un événement */}
        <TouchableOpacity
          style={styles.createEventBtn}
          onPress={() => router.push('/(app)/calendar/new-event' as never)}
          activeOpacity={0.85}
        >
          <Text style={styles.createEventBtnText}>{t('upcomingEvents.createEventBtn')}</Text>
        </TouchableOpacity>

        {isEmpty ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>😌</Text>
            <Text style={styles.emptyTitle}>{t('upcomingEvents.emptyTitle')}</Text>
            <Text style={styles.emptyDesc}>{t('upcomingEvents.emptyDesc')}</Text>
          </View>
        ) : (
          <>
            {renderContactSection(t('upcomingEvents.sectionBirthdaysToday'), birthdayEvents.filter(isToday), 'birthday')}
            {renderContactSection(t('upcomingEvents.sectionBirthdaysLater'), birthdayEvents.filter(isLater), 'birthday')}
            {renderContactSection(t('upcomingEvents.sectionNameDaysToday'), nameDayEvents.filter(isToday), 'name_day')}
            {renderContactSection(t('upcomingEvents.sectionNameDaysLater'), nameDayEvents.filter(isLater), 'name_day')}
            {renderOthersSection(t('upcomingEvents.sectionOthersToday'), otherEvents.filter(isToday))}
            {renderOthersSection(t('upcomingEvents.sectionOthersLater'), otherEvents.filter(isLater))}
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(C: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.background },
    content: { paddingBottom: 80, paddingHorizontal: Spacing[4] },

    createEventBtn: {
      marginTop: Spacing[4],
      marginBottom: Spacing[2],
      backgroundColor: C.primary,
      borderRadius: Radii.full,
      paddingVertical: 12,
      paddingHorizontal: 24,
      alignSelf: 'center' as const,
      ...Shadows.sm,
    },
    createEventBtnText: {
      fontFamily: 'BeVietnamPro_700Bold',
      fontSize: Typography.md,
      color: Colors.white,
    },

    sectionTitle: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.xl,
      color: Colors.onSurface,
      marginTop: Spacing[5],
      marginBottom: Spacing[3],
      borderLeftWidth: 3,
      borderLeftColor: C.primary,
      paddingLeft: Spacing[3],
    },

    list: {
      backgroundColor: Colors.white,
      borderRadius: Radii.xl,
      overflow: 'hidden',
      ...Shadows.sm,
    },
    divider: {
      height: 0.5,
      backgroundColor: Colors.surfaceContainerHighest,
      marginLeft: 72,
    },

    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 14,
      paddingHorizontal: Spacing[4],
    },
    rowUrgent: {
      backgroundColor: C.primaryContainer,
    },

    avatar: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: Colors.surfaceContainer,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    avatarUrgent: { backgroundColor: C.primary },
    avatarText: {
      fontFamily: 'PlusJakartaSans_700Bold',
      fontSize: Typography.md,
      color: Colors.white,
    },
    badge: {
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
    badgeText: { fontSize: 10 },

    info: { flex: 1 },
    name: {
      fontFamily: 'BeVietnamPro_600SemiBold',
      fontSize: Typography.md,
      color: Colors.onSurface,
    },
    days: {
      fontFamily: 'BeVietnamPro_500Medium',
      fontSize: Typography.sm,
      color: Colors.onSurfaceVariant,
      marginTop: 2,
    },
    daysUrgent: { color: C.primary, fontFamily: 'BeVietnamPro_600SemiBold' },

    actionsCol: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flexShrink: 0,
    },
    createBtn: {
      backgroundColor: C.primary,
      paddingVertical: 7,
      paddingHorizontal: 13,
      borderRadius: Radii.full,
      flexShrink: 0,
    },
    createBtnText: {
      fontFamily: 'BeVietnamPro_700Bold',
      fontSize: Typography.xs,
      color: Colors.white,
    },
    reminderBtn: {
      width: 30,
      height: 30,
      borderRadius: Radii.full,
      backgroundColor: Colors.surfaceContainerLow,
      borderWidth: 1,
      borderColor: Colors.surfaceContainerHighest,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    reminderBtnText: { fontSize: 14 },

    emptyState: {
      marginTop: 80,
      alignItems: 'center',
      paddingHorizontal: Spacing[6],
      gap: 12,
    },
    emptyEmoji: { fontSize: 52 },
    emptyTitle: {
      fontFamily: 'PlusJakartaSans_800ExtraBold',
      fontSize: Typography['2xl'],
      color: Colors.onSurface,
    },
    emptyDesc: {
      fontFamily: 'BeVietnamPro_400Regular',
      fontSize: Typography.md,
      color: Colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 22,
    },
  });
}
