// ─────────────────────────────────────────────────────────────────────────────
//  generate-card-backgrounds — génère UNE FOIS le catalogue de fonds de cartes
//  (paysages / thèmes) avec l'IA et les stocke dans le bucket public card-backgrounds.
//  Appel : POST { slug }. Ne régénère jamais un fond déjà présent (coût borné :
//  15 images maximum au total). À supprimer une fois le catalogue généré.
// ─────────────────────────────────────────────────────────────────────────────
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const STYLE =
  'Dreamy painterly digital illustration, soft vibrant colors, beautiful atmosphere, ' +
  'vertical portrait composition, calm and uncluttered, the central area kept relatively open and soft so that text can be overlaid on it. ' +
  'No text, no letters, no numbers, no people, no watermark.';

const BACKGROUNDS: Record<string, string> = {
  aurore:          'Northern lights (aurora borealis) dancing in green and violet over a frozen lake, with one tiny glowing cabin far away',
  lanternes:       'A magical night garden filled with hundreds of floating glowing paper lanterns rising into a deep blue sky',
  lucioles:        'An enchanted forest at dusk full of fireflies and softly glowing mushrooms, deep teal and golden light',
  iles_flottantes: 'Fantasy floating islands in a pastel sky with little waterfalls falling into soft clouds, lush green tops, dreamy',
  cerisiers:       'A Japanese cherry blossom (sakura) path with pink petals gently falling, soft pink and white light, serene',
  recif:           'A magical underwater coral reef with glowing jellyfish, gentle rays of light from the surface, turquoise and violet',
  desert_etoile:   'Golden desert dunes under an immense starry sky with a large glowing moon, warm sand and deep indigo night',
  bibliotheque:    'A cozy magical library with floating open books, warm candlelight and glowing sparkles, rich warm browns and gold, no people',
  serre:           'A Victorian glass greenhouse full of giant exotic plants and butterflies in soft beams of sunlight, lush and romantic',
  nuages_bonbon:   'Candy-colored cotton-candy clouds in pastel pink, mint and lilac with a faint rainbow and tiny floating stars, whimsical',
  cabane:          'A fairytale treehouse village in a giant tree at twilight, decorated with warm string lights and lanterns, cozy',
  nenuphars:       'An impressionist pond with water lilies and soft reflections in the style of Claude Monet, pastel blue, green and pink',
  confettis_or:    'Abstract festive bokeh of golden confetti, glitter and sparkles on a deep teal and navy background, elegant and celebratory',
  aquarelle_fleurs:'Abstract soft watercolor wash with delicate hand-painted flowers in pastel pink, peach and cream, elegant and airy',
  ruelle_fleurie:  'A Mediterranean cobblestone alley overflowing with bougainvillea and flower pots, warm golden afternoon light, charming',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  let slug = '';
  try { slug = (await req.json()).slug ?? ''; } catch { /* ignore */ }
  const subject = BACKGROUNDS[slug];
  if (!subject) {
    return new Response(JSON.stringify({ error: 'slug inconnu', allowed: Object.keys(BACKGROUNDS) }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // Déjà généré ? On ne paie pas deux fois.
  const { data: existing } = await supabase.storage.from('card-backgrounds').list('', { search: slug });
  if (existing?.some((f) => f.name.startsWith(`${slug}.`))) {
    return new Response(JSON.stringify({ skipped: true, slug }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'OPENAI_API_KEY manquante' }), {
      status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const prompt = `${subject}. ${STYLE}`;
  const call = (extra: Record<string, unknown>) => fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-image-2.5-sunburst', prompt, n: 1, size: '1024x1536', quality: 'medium', ...extra }),
  });

  try {
    let ext = 'jpg';
    let resp = await call({ output_format: 'jpeg', output_compression: 82 });
    if (resp.status === 400) { ext = 'png'; resp = await call({}); }
    if (!resp.ok) throw new Error(`OpenAI ${resp.status}: ${await resp.text()}`);
    const b64 = (await resp.json()).data?.[0]?.b64_json;
    if (!b64) throw new Error('Réponse image vide');

    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

    const { error } = await supabase.storage.from('card-backgrounds')
      .upload(`${slug}.${ext}`, bytes, { contentType: ext === 'jpg' ? 'image/jpeg' : 'image/png', upsert: false });
    if (error) throw new Error(`Upload: ${error.message}`);

    return new Response(JSON.stringify({ ok: true, slug, ext, kb: Math.round(bytes.length / 1024) }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e instanceof Error ? e.message : e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
