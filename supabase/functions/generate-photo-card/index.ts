// ══════════════════════════════════════════════════════════════
//  generate-photo-card — Place la personne d'une photo dans une scène
//  thématique (OpenAI gpt-image-2.5-sunburst, endpoint images/edits).
//  Entrée : { image_base64, theme }  — l'utilisateur est identifié par son JWT.
// ══════════════════════════════════════════════════════════════

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DAILY_LIMIT = 12;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

const THEMES: Record<string, string> = {
  star:
    'Transform this photo into a glamorous greeting-card portrait: the same person, wearing a luxurious beige faux-fur coat, ' +
    'chunky gold chains and gold rings, standing in front of a glittering golden sequin wall with purple stage spotlights and camera flashes. ' +
    'Confident rock-star pose, cinematic lighting, fun and flattering.',
  pirate:
    'Transform this photo into a festive greeting-card portrait: the same person as a weathered but cheerful pirate captain, wearing a worn tricorn hat and an old leather coat, ' +
    'raising a wooden tankard in a cozy lantern-lit tavern with laughing sailors in the background. Warm cinematic lighting, fun and flattering.',
  champion:
    'Transform this photo into a festive greeting-card portrait: the same person as a joyful champion standing on the top step of a winner podium, ' +
    'wearing a gold medal and a sporty outfit, confetti in the air and a cheering stadium crowd behind. Dynamic lighting, fun and flattering.',
  chef:
    'Transform this photo into a festive greeting-card portrait: the same person as a cheerful pastry chef wearing a white chef hat and apron in a bright bakery kitchen, ' +
    'proudly presenting a giant decorated cake. Warm light, fun and flattering.',
  explorer:
    'Transform this photo into a festive greeting-card portrait: the same person as an adventurous explorer with a hat, backpack and binoculars, ' +
    'standing on a scenic mountain trail with a wide landscape behind. Golden-hour light, fun and flattering.',
  rocker:
    'Transform this photo into a festive greeting-card portrait: the same person as a rock musician playing an electric guitar on a concert stage, ' +
    'with colorful spotlights, smoke and an enthusiastic crowd. Energetic lighting, fun and flattering.',
  royal:
    'Transform this photo into a festive greeting-card portrait: the same person as a royal figure wearing a golden crown and a rich velvet cape, ' +
    'seated in a grand castle hall with chandeliers and banners. Majestic lighting, fun and flattering.',
  astronaut:
    'Transform this photo into a festive greeting-card portrait: the same person as a happy astronaut in a white space suit with the helmet visor lifted, ' +
    'floating near a colorful rocket with stars and planets behind. Cinematic lighting, fun and flattering.',
  hero:
    'Transform this photo into a festive greeting-card portrait: the same person as a cheerful superhero with a flowing cape, ' +
    'standing proudly on a rooftop above a glittering city at night. Dramatic lighting, fun and flattering.',
  vacation:
    'Transform this photo into a festive greeting-card portrait: the same person relaxing on a tropical beach with palm trees, ' +
    'wearing sunglasses and a colorful shirt, holding a fruity cocktail with turquoise water behind. Sunny light, fun and flattering.',
  wizard:
    'Transform this photo into a festive greeting-card portrait: the same person as a friendly wizard wearing a starry pointed hat and a flowing robe, ' +
    'with sparkling magic dust around and a cozy enchanted library behind. Warm magical light, fun and flattering.',
  cinema:
    'Transform this photo into a glamorous greeting-card portrait: the same person as a movie star posing on a red carpet, ' +
    'with photographers flashing cameras and a premiere banner behind. Elegant lighting, fun and flattering.',
};

function errorResp(status: number, message: string) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}


const NO_CAKE = ' Do NOT include a birthday cake or birthday candles.';
const OCCASION_STYLES: Record<string, string> = {
  birthday: 'The occasion is a birthday: include festive birthday touches such as balloons, confetti or a cake with candles.',
  nameday: 'The occasion is a name day: add flowers, ribbons and a cheerful spring-like festive mood, with NO birthday cake and NO candles.',
  wedding: 'The occasion is a wedding: an elegant romantic mood with white and blush flowers, soft golden light, floating petals and tiny hearts.' + NO_CAKE,
  engagement: 'The occasion is an engagement: a romantic mood with sparkling diamonds, red and pink roses, champagne glasses and soft glowing lights.' + NO_CAKE,
  birth: 'The occasion is the birth of a baby: a soft pastel mood with little stars, a crescent moon, gentle clouds, teddy bears and pastel balloons.' + NO_CAKE,
  baptism: 'The occasion is a baptism: a pure, peaceful mood in white and soft blue, with white doves, gentle heavenly light and pastel flowers.' + NO_CAKE,
  communion: 'The occasion is a first communion: a bright, serene mood in white and gold, with soft light, white flowers and a few white doves.' + NO_CAKE,
  graduation: 'The occasion is a graduation: academic caps flying in the air, rolled diplomas, confetti and a proud, triumphant mood.' + NO_CAKE,
  promotion: 'The occasion is a job promotion or professional success: a triumphant mood with golden stars, a trophy, confetti and a rising-arrow motif.' + NO_CAKE,
  thanks: 'The occasion is saying thank you: a warm grateful mood with a generous bouquet of flowers, golden light, little hearts and a wrapped gift.' + NO_CAKE,
  newyear: 'The occasion is New Year: a midnight sky full of golden fireworks, champagne glasses, shiny confetti and streamers.' + NO_CAKE,
  christmas: 'The occasion is Christmas: a cozy winter mood with a decorated Christmas tree, twinkling lights, gentle snowfall, red and gold ornaments and wrapped gifts.' + NO_CAKE,
  easter: 'The occasion is Easter: a spring mood with colorful painted eggs, cute chicks and bunnies, blooming flowers and a sunny garden.' + NO_CAKE,
  valentines: "The occasion is Valentine's Day: a romantic mood with red roses, floating hearts and warm pink and red light." + NO_CAKE,
  mothersday: "The occasion is Mother's Day: a tender mood with a big bouquet of pastel flowers, soft pink tones, hearts and warm light." + NO_CAKE,
  fathersday: "The occasion is Father's Day: a warm, proud mood in blue and brown tones, with a gift box, a mug, a necktie motif and stars." + NO_CAKE,
  halloween: 'The occasion is Halloween: a playful, cute-spooky mood with carved glowing pumpkins, friendly bats, candles, an orange and purple night sky and a big moon. Fun, never scary or gory.' + NO_CAKE,
  retirement: 'The occasion is a retirement: a relaxed carefree mood with palm trees, a hammock, a sunny beach, a travel suitcase and a sunset.' + NO_CAKE,
  support: 'The occasion is a message of support and comfort: a calm, soft and comforting mood with warm golden light, gentle pastel colors, white flowers and a few soft hearts. Absolutely no confetti, no balloons, no party elements, no birthday cake, no candles.',
  greetings: 'The occasion is a friendly hello: a bright, sunny, cheerful mood with colorful flowers, stars and a feeling of joy.' + NO_CAKE,
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  // ── Identifier l'utilisateur via son JWT ──────────────────────
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: userData, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !userData?.user) return errorResp(401, 'Non authentifié');
  const userId = userData.user.id;

  let body: { image_base64?: string; theme?: string; scene?: string; color?: string; occasion?: string; subject?: string };
  try {
    body = await req.json();
  } catch {
    return errorResp(400, 'Corps JSON invalide');
  }

  const { image_base64, theme } = body;
  const occasionKey = typeof body.occasion === 'string' && Object.prototype.hasOwnProperty.call(OCCASION_STYLES, body.occasion) ? body.occasion : 'birthday';
  const occasionText = OCCASION_STYLES[occasionKey];
  const gentle = occasionKey === 'support';
  const animal = body.subject === 'animal';
  const clean = (v: unknown, max: number) =>
    typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
  const scene = clean(body.scene, 200);
  const color = clean(body.color, 30);
  if (!image_base64 || (!theme && !scene)) return errorResp(400, 'image_base64 et un thème (ou une scène) sont requis');
  if (!scene && !THEMES[theme!]) return errorResp(400, `Thème inconnu : ${theme}`);

  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) return errorResp(503, 'OPENAI_API_KEY non configurée');

  // ── Modération du texte libre (scène / couleur) ───────────────
  const freeText = [scene, color].filter(Boolean).join(' . ');
  if (freeText) {
    try {
      const mod = await fetch('https://api.openai.com/v1/moderations', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'omni-moderation-latest', input: freeText }),
      });
      if (mod.ok) {
        const m = await mod.json();
        if (m?.results?.[0]?.flagged) return errorResp(400, 'Cette idée ne peut pas être utilisée. Essaie autre chose !');
      }
    } catch { /* modération indisponible : on continue, la validation OpenAI reste en place */ }
  }

  // ── Limite quotidienne (protège le budget) ────────────────────
  const today = new Date().toISOString().slice(0, 10);
  const { data: existing } = await supabase.storage
    .from('contact-avatars')
    .list(userId, { limit: 200, search: 'photocard_' });
  const todayCount = (existing ?? []).filter((f) => (f.created_at ?? '').startsWith(today)).length;
  if (todayCount >= DAILY_LIMIT) {
    return errorResp(429, `Limite de ${DAILY_LIMIT} cartes photo par jour atteinte. Reviens demain !`);
  }

  // ── Décoder la photo ──────────────────────────────────────────
  let bytes: Uint8Array;
  try {
    const bin = atob(image_base64.replace(/^data:image\/\w+;base64,/, ''));
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } catch {
    return errorResp(400, 'Image invalide');
  }
  if (bytes.length > MAX_IMAGE_BYTES) return errorResp(413, 'Image trop lourde (6 Mo maximum)');

  const baseText = scene ? `Transform this photo into a festive greeting-card portrait: the same person ${scene}. Fun and flattering.` : THEMES[theme!];
  const themeText = animal
    ? baseText.replace(/the same person/g, 'the same pet animal (same species, breed, fur color and markings)')
    : baseText;
  const prompt =
    `${themeText} ${occasionText} ` +
    (color ? `Use ${color} as the dominant color of the outfit and decor. ` : '') +
    (animal
      ? (gentle ? 'The animal looks calm, gentle and soothing. ' : 'The animal looks happy, cheerful and full of personality. ') +
        'It stays a real, cute animal with its natural body and face (no human body, no human face), simply wearing costume accessories where it fits. ' +
        'Keep the species, breed, fur color, markings and face clearly recognizable and faithful to the original photo. '
      : (gentle
          ? 'The person has a warm, gentle, reassuring smile and a kind, caring expression. '
          : 'The person has a warm, natural, joyful smile and a happy, cheerful expression. ') +
        'Keep the face, hair, beard and skin tone clearly recognizable and faithful to the original photo. ') +
    'No text, no letters, no watermark. Vertical portrait composition.';

  try {
    const form = new FormData();
    form.append('model', 'gpt-image-2.5-sunburst');
    form.append('prompt', prompt);
    form.append('size', '1024x1536');
    form.append('quality', 'low');
    form.append('image', new Blob([bytes], { type: 'image/jpeg' }), 'photo.jpg');

    const resp = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });
    if (!resp.ok) {
      const errBody = await resp.text();
      throw new Error(`OpenAI ${resp.status}: ${errBody.slice(0, 300)}`);
    }

    const out = await resp.json();
    const b64 = out?.data?.[0]?.b64_json;
    if (!b64) throw new Error('Réponse image vide');

    const bin = atob(b64);
    const imgBytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) imgBytes[i] = bin.charCodeAt(i);

    const fileName = `${userId}/photocard_${theme || 'custom'}_${Date.now()}.png`;
    const { error: uploadErr } = await supabase.storage
      .from('contact-avatars')
      .upload(fileName, imgBytes, { contentType: 'image/png', upsert: true });
    if (uploadErr) throw new Error(`Storage upload: ${uploadErr.message}`);

    const { data: urlData } = supabase.storage.from('contact-avatars').getPublicUrl(fileName);
    return new Response(JSON.stringify({ success: true, url: urlData.publicUrl, remaining: DAILY_LIMIT - todayCount - 1 }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('generate-photo-card error:', err);
    return errorResp(500, err instanceof Error ? err.message : 'Erreur interne');
  }
});
