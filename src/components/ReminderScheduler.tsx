import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import { useUpcomingEvents } from '../hooks/useContacts';
import { loadNotifSchedule, getActiveDays } from '../hooks/useNotifSchedule';
import { scheduleAllReminders } from '../services/notifications.service';

// Programme les notifications d'anniversaires/fêtes dès le lancement de l'appli
// (et à chaque retour au premier plan), sans attendre l'ouverture du calendrier.
export function ReminderScheduler() {
  const events = useUpcomingEvents(365);

  useEffect(() => {
    if (Platform.OS === 'web' || Constants.appOwnership === 'expo') return;
    if (events.length === 0) return;
    const run = () => {
      loadNotifSchedule()
        .then(({ preset, customDays }) => scheduleAllReminders(events, getActiveDays(preset, customDays)))
        .catch(() => {});
    };
    run();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') run(); });
    return () => sub.remove();
  }, [events.length]);

  return null;
}
