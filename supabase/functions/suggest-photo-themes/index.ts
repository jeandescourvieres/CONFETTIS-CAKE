// ══════════════════════════════════════════════════════════════
//  suggest-photo-themes — Propose 4 thèmes de carte photo à partir de la fiche
//  du destinataire (Mistral). Entrée : { contact, lang }. JWT requis.
//  Sortie : { themes: [{ emoji, label, scene, suffix }] }
// ══════════════════════════════════════════════════════════════

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const LANG_NAMES: Record<string, string> = {
  fr: 'French', en: 'English', de: 'German', es: 'Spanish', it: 'Italian', pt: 'Portuguese',
};

function resp(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

const clip = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: userData, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !userData?.user) return resp(401, { error: 'Non authentifié' });

  let body: { contact?: Record<string, unknown>; lang?: string };
  try { body = await req.json(); } catch { return resp(400, { error: 'Corps JSON invalide' }); }

  const c = body.contact ?? {};
  const lang = LANG_NAMES[body.lang ?? ''] ? (body.lang as string) : 'fr';
  const firstName = clip(c.first_name, 40);
  const tags = Array.isArray(c.personality_tags) ? (c.personality_tags as unknown[]).map((t) => clip(t, 30)).filter(Boolean).slice(0, 12) : [];
  const notes = clip(String(c.notes ?? '').replace(/^Lien\s*:.*$/m, ''), 400);
  const color = clip(c.favourite_color, 30);
  const age = typeof c.age === 'number' ? c.age : null;
  const gender = c.gender === 'male' || c.gender === 'female' ? c.gender : null;
  const relation = clip(c.relation, 30);

  const frSuffixRule = lang === 'fr' && gender
    ? `"suffix" is a short French nickname with the right grammatical gender (${gender === 'male' ? 'masculine, e.g. "le champion"' : 'feminine, e.g. "la championne"'}), starting with a space-free article like "le"/"la"/"l'".`
    : '"suffix" must be an empty string.';

  const prompt = `You design fun birthday/name-day greeting-card scenes. The card is a gift for a person (the recipient). Another person's photo will be placed INTO the scene, so the scene must be chosen to please the recipient, based on what we know about them.

Recipient profile:
- First name: ${firstName || 'unknown'}
- Relation to sender: ${relation || 'unknown'}
- Age: ${age ?? 'unknown'}
- Personality tags: ${tags.join(', ') || 'none'}
- Personal notes: ${notes || 'none'}
- Favourite color: ${color || 'none'}

Propose EXACTLY 4 different themes that fit this recipient's tastes. If little is known, propose varied cheerful classics. Keep everything kind, wholesome and suitable for all ages.
Return ONLY a JSON object: {"themes":[{"emoji":"one emoji","label":"2-4 words in ${LANG_NAMES[lang]}","scene":"English phrase completing 'the same person ...', describing outfit, setting and mood, max 180 characters","suffix":"..."}]}
${frSuffixRule}`;

  try {
    const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Deno.env.get('MISTRAL_API_KEY')}` },
      body: JSON.stringify({
        model: 'mistral-small-latest',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.8,
        max_tokens: 700,
        response_format: { type: 'json_object' },
      }),
    });
    if (!res.ok) throw new Error(`Mistral ${res.status}`);
    const data = await res.json();
    const parsed = JSON.parse(data.choices?.[0]?.message?.content ?? '{}');
    const themes = (Array.isArray(parsed.themes) ? parsed.themes : [])
      .map((t: Record<string, unknown>) => ({
        emoji: clip(t.emoji, 8) || '🎉',
        label: clip(t.label, 40),
        scene: clip(t.scene, 200),
        suffix: lang === 'fr' ? clip(t.suffix, 30) : '',
      }))
      .filter((t: { label: string; scene: string }) => t.label && t.scene)
      .slice(0, 4);
    if (themes.length < 2) throw new Error('Réponse IA insuffisante');
    return resp(200, { themes });
  } catch (err) {
    console.error('suggest-photo-themes error:', err);
    return resp(500, { error: err instanceof Error ? err.message : 'Erreur interne' });
  }
});
