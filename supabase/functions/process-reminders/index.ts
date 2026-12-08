import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ── Push Expo ────────────────────────────────────────────────────────────────

async function sendPush(
  token: string,
  title: string,
  body: string,
  data: Record<string, unknown> = {},
): Promise<void> {
  if (!token.startsWith('ExponentPushToken[')) return;
  await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: token, title, body, data, sound: 'default' }),
  });
}

// ── Correspondance date → rappel ──────────────────────────────────────────────

function matchesOn(reminder: Record<string, unknown>, checkDate: Date): boolean {
  const dow   = checkDate.getDay();               // 0=Sun
  const dom   = checkDate.getDate();              // 1-31
  const month = checkDate.getMonth() + 1;        // 1-12
  const dateStr = checkDate.toISOString().split('T')[0];

  switch (reminder.recurrence) {
    case 'weekly':  return reminder.day_of_week  === dow;
    case 'monthly': return reminder.day_of_month === dom;
    case 'yearly':  return reminder.day_of_month === dom && reminder.month === month;
    case 'once':    return reminder.once_date === dateStr;
    default:        return false;
  }
}

/**
 * Vérifie si le rappel doit se déclencher aujourd'hui, en tenant compte de
 * `days_before` (notifie chaque jour de J-N jusqu'au jour J inclus).
 * Retourne le nombre de jours restants avant l'échéance (0 = jour J).
 */
function matchesWithinWindow(reminder: Record<string, unknown>): { matched: boolean; daysUntil: number } {
  const daysBefore = Number(reminder.days_before ?? 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  for (let offset = 0; offset <= daysBefore; offset++) {
    const checkDate = new Date(now);
    checkDate.setDate(now.getDate() + offset);
    if (matchesOn(reminder, checkDate)) return { matched: true, daysUntil: offset };
  }
  return { matched: false, daysUntil: -1 };
}

// ── Labels ────────────────────────────────────────────────────────────────────

const DOW_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTH_FR = ['', 'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
                  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

function recurrenceLabel(r: Record<string, unknown>): string {
  switch (r.recurrence) {
    case 'weekly':  return `Chaque ${DOW_FR[r.day_of_week as number] ?? ''}`;
    case 'monthly': return `Le ${r.day_of_month} de chaque mois`;
    case 'yearly':  return `Chaque ${r.day_of_month} ${MONTH_FR[r.month as number] ?? ''}`;
    case 'once':    return `Le ${r.once_date}`;
    default:        return '';
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  try {
    // Récupère tous les rappels actifs
    const { data: reminders, error } = await supabase
      .from('reminders')
      .select('*')
      .eq('is_active', true);

    if (error) throw error;
    if (!reminders || reminders.length === 0) {
      return new Response(JSON.stringify({ fired: 0 }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Récupère les push tokens des utilisateurs concernés (pas de FK reminders↔profiles pour un embed PostgREST)
    const userIds = [...new Set((reminders as any[]).map((r) => r.user_id))];
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('id, push_token')
      .in('id', userIds);
    if (profilesError) throw profilesError;
    const pushTokenByUserId = new Map((profilesData ?? []).map((p: any) => [p.id, p.push_token]));

    let firedCount = 0;
    const toDeactivate: string[] = [];

    for (const reminder of reminders as any[]) {
      const { matched, daysUntil } = matchesWithinWindow(reminder);
      if (!matched) continue;

      const pushToken = pushTokenByUserId.get(reminder.user_id);
      if (pushToken) {
        const target = new Date();
        target.setDate(target.getDate() + daysUntil);
        const dateLabel = `${target.getDate() === 1 ? '1er' : target.getDate()} ${MONTH_FR[target.getMonth() + 1]}`;
        const label = daysUntil === 0 ? recurrenceLabel(reminder)
          : daysUntil === 1 ? `Demain ! (${dateLabel})`
          : `Dans ${daysUntil} jours (${dateLabel})`;
        await sendPush(
          pushToken,
          `⏰ ${reminder.title}`,
          label,
          { type: 'reminder', reminderId: reminder.id, screen: 'reminders' },
        );
        firedCount++;
        console.log(`[process-reminders] Notifié user ${reminder.user_id} — "${reminder.title}" (J-${daysUntil})`);
      }

      // Les rappels "une fois" sont désactivés seulement le jour J (pas lors des rappels anticipés)
      if (reminder.recurrence === 'once' && daysUntil === 0) {
        toDeactivate.push(reminder.id);
      }
    }

    if (toDeactivate.length > 0) {
      await supabase
        .from('reminders')
        .update({ is_active: false })
        .in('id', toDeactivate);
    }

    console.log(`[process-reminders] Done — ${firedCount} rappel(s) envoyé(s)`);
    return new Response(
      JSON.stringify({ fired: firedCount, checked: reminders.length }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message
      : (err && typeof err === 'object' && 'message' in err) ? String((err as { message: unknown }).message)
      : 'Erreur inconnue';
    console.error('[process-reminders] Error:', message, JSON.stringify(err));
    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
