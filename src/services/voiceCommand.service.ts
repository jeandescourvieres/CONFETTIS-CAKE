import { supabase } from './supabase';

export type VoiceAction =
  | 'create_message' | 'query_nameday' | 'query_upcoming_birthdays'
  | 'query_contact_age' | 'query_contact_birthday' | 'query_weather'
  | 'navigate' | 'create_contact' | 'unknown';

export interface VoiceIntentResult {
  action: VoiceAction;
  contact_names: string[];
  occasion: 'birthday' | 'nameday' | null;
  navigate_target: 'contacts' | 'agenda' | 'pot' | null;
  confidence: 'high' | 'medium' | 'low';
}

export async function extractVoiceIntent(params: {
  transcript: string;
  contactNames: string[];
}): Promise<VoiceIntentResult> {
  const { data, error } = await supabase.functions.invoke('voice-intent', {
    body: { transcript: params.transcript, contact_names: params.contactNames },
  });

  if (error) {
    let detail: string = (error as Error).message ?? "Erreur d'analyse vocale";
    try {
      const ctx = (error as unknown as { context?: unknown }).context;
      if (ctx && typeof (ctx as Response).text === 'function') {
        const rawText = await (ctx as Response).text();
        try {
          const body = JSON.parse(rawText);
          if (body?.error) detail = body.error;
        } catch { /* ignore */ }
      }
    } catch { /* ignore */ }
    throw new Error(detail);
  }

  return data as VoiceIntentResult;
}
