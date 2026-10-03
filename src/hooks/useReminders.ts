import { useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../stores/authStore';

// ── Types ─────────────────────────────────────────────────────────────────────

export type Recurrence = 'weekly' | 'monthly' | 'yearly' | 'once';

export interface Reminder {
  id: string;
  user_id: string;
  contact_id: string | null;
  contact?: { id: string; name: string } | null;
  title: string;
  recurrence: Recurrence;
  day_of_week:  number | null;  // 0=Sun
  day_of_month: number | null;
  month:        number | null;
  once_date:    string | null;  // YYYY-MM-DD
  days_before:  number;         // 0 = jour J uniquement, N = notifie chaque jour dès J-N
  is_active: boolean;
  created_at: string;
}

export interface CreateReminderInput {
  contact_id?:  string | null;
  title:        string;
  recurrence:   Recurrence;
  day_of_week?:  number | null;
  day_of_month?: number | null;
  month?:        number | null;
  once_date?:    string | null;
  days_before?:  number;
}

// ── Labels ────────────────────────────────────────────────────────────────────

const DOW_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const DOW_FULL = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTH_FR = ['', 'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
                  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

export function recurrenceLabel(r: Reminder): string {
  const base = (() => {
    switch (r.recurrence) {
      case 'weekly':
        return `Chaque ${DOW_FULL[r.day_of_week ?? 0]}`;
      case 'monthly':
        return `Le ${r.day_of_month} de chaque mois`;
      case 'yearly':
        return `Chaque ${r.day_of_month} ${MONTH_FR[r.month ?? 1]}`;
      case 'once':
        if (r.once_date) {
          try {
            const [y, m, d] = r.once_date.split('-');
            return `Le ${Number(d)} ${MONTH_FR[Number(m)]} ${y}`;
          } catch { return r.once_date; }
        }
        return 'Date unique';
      default:
        return '';
    }
  })();
  return r.days_before > 0 ? `${base} (dès J-${r.days_before})` : base;
}

export { DOW_FR, DOW_FULL, MONTH_FR };

// ── Prochaine occurrence ──────────────────────────────────────────────────────

/**
 * Calcule la prochaine date à laquelle un rappel doit se produire, à partir de `from`.
 * Retourne null si les champs nécessaires au calcul sont manquants.
 */
export function nextReminderOccurrence(r: Reminder, from: Date = new Date()): Date | null {
  const today = new Date(from);
  today.setHours(0, 0, 0, 0);

  switch (r.recurrence) {
    case 'once': {
      if (!r.once_date) return null;
      const [y, m, d] = r.once_date.split('-').map(Number);
      return new Date(y, m - 1, d);
    }
    case 'weekly': {
      if (r.day_of_week === null || r.day_of_week === undefined) return null;
      const diff = (r.day_of_week - today.getDay() + 7) % 7;
      const date = new Date(today);
      date.setDate(today.getDate() + diff);
      return date;
    }
    case 'monthly': {
      if (!r.day_of_month) return null;
      let date = new Date(today.getFullYear(), today.getMonth(), r.day_of_month);
      if (date < today) date = new Date(today.getFullYear(), today.getMonth() + 1, r.day_of_month);
      return date;
    }
    case 'yearly': {
      if (!r.day_of_month || !r.month) return null;
      let date = new Date(today.getFullYear(), r.month - 1, r.day_of_month);
      if (date < today) date = new Date(today.getFullYear() + 1, r.month - 1, r.day_of_month);
      return date;
    }
    default:
      return null;
  }
}

export interface UpcomingReminder {
  reminder: Reminder;
  date: Date;
  daysUntil: number;
}

/**
 * Rappels actifs à venir dans les `limitDays` prochains jours, triés par proximité.
 * Utilisé pour les faire apparaître dans "Événements à venir" et le bandeau d'accueil.
 */
export function useUpcomingReminders(limitDays = 30) {
  const { data: reminders = [] } = useReminders();
  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const out: UpcomingReminder[] = [];
    for (const reminder of reminders) {
      if (!reminder.is_active) continue;
      const date = nextReminderOccurrence(reminder, today);
      if (!date) continue;
      const daysUntil = Math.round((date.getTime() - today.getTime()) / 86400000);
      if (daysUntil >= 0 && daysUntil <= limitDays) out.push({ reminder, date, daysUntil });
    }
    return out.sort((a, b) => a.daysUntil - b.daysUntil);
  }, [reminders, limitDays]);
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

export function useReminders() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['reminders', user?.id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('reminders')
        .select('*, contact:contacts(id, name)')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Reminder[];
    },
    enabled: !!user,
  });
}

export function useCreateReminder() {
  const qc   = useQueryClient();
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: async (input: CreateReminderInput) => {
      const { data, error } = await (supabase as any)
        .from('reminders')
        .insert({ ...input, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data as Reminder;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reminders'] }),
  });
}

export function useToggleReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await (supabase as any)
        .from('reminders')
        .update({ is_active })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reminders'] }),
  });
}

export function useUpdateReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: { id: string } & CreateReminderInput) => {
      const { error } = await (supabase as any)
        .from('reminders')
        .update(input)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reminders'] }),
  });
}

export function useDeleteReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('reminders').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reminders'] }),
  });
}
