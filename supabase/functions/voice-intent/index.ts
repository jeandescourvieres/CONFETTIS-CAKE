const MISTRAL_MODEL = 'mistral-small-latest';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type VoiceAction =
  | 'create_message' | 'query_nameday' | 'query_upcoming_birthdays'
  | 'query_contact_age' | 'query_contact_birthday' | 'query_weather'
  | 'navigate' | 'create_contact' | 'unknown';

const KNOWN_ACTIONS: VoiceAction[] = [
  'create_message', 'query_nameday', 'query_upcoming_birthdays',
  'query_contact_age', 'query_contact_birthday', 'query_weather',
  'navigate', 'create_contact', 'unknown',
];

interface VoiceIntentRequest {
  transcript: string;
  contact_names: string[];
}

interface VoiceIntentResponse {
  action: VoiceAction;
  contact_names: string[];
  occasion: 'birthday' | 'nameday' | null;
  navigate_target: 'contacts' | 'agenda' | 'pot' | null;
  confidence: 'high' | 'medium' | 'low';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body: VoiceIntentRequest = await req.json();
    const transcript = (body.transcript ?? '').trim();
    const names = (body.contact_names ?? []).slice(0, 500);

    if (!transcript) {
      return new Response(JSON.stringify({ error: 'Transcription vide' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const prompt = `Tu es un assistant qui classe une commande vocale dictée dans une application de rappels d'anniversaires et de fêtes ("Confettis & Cake").

L'utilisateur a dicté (reconnaissance vocale, peut contenir des fautes de transcription) : "${transcript}"

Voici la liste EXACTE des contacts existants dans son carnet d'adresses (utile pour les actions qui référencent un contact) :
${names.length > 0 ? names.map((n) => `- ${n}`).join('\n') : '(aucun contact)'}

Classe la demande dans UNE SEULE des actions suivantes (la formulation exacte de l'utilisateur peut varier librement, reste tolérant aux reformulations) :

- "create_message" : l'utilisateur veut envoyer/écrire/créer un message à quelqu'un pour une occasion. Ex: "Envoyer un message d'anniversaire à Sophie", "Je veux écrire à Paul pour sa fête".
- "query_nameday" : l'utilisateur demande quelle est la fête du jour (fête du prénom). Ex: "C'est quelle fête aujourd'hui ?", "Il y a quoi comme fête aujourd'hui ?", "On fête qui aujourd'hui ?".
- "query_upcoming_birthdays" : l'utilisateur demande qui a un anniversaire prochainement. Ex: "Qui a son anniversaire bientôt ?", "Y a-t-il des anniversaires cette semaine ?".
- "query_contact_age" : l'utilisateur demande l'âge d'un contact précis. Ex: "Quel âge a Julie ?", "Julie a quel âge ?".
- "query_contact_birthday" : l'utilisateur demande la date d'anniversaire d'un contact précis. Ex: "Quand est l'anniversaire de Michel ?", "C'est quand l'anniversaire de Michel ?".
- "query_weather" : l'utilisateur demande la météo. Ex: "Quel temps fait-il ?", "Il fait quel temps aujourd'hui ?".
- "navigate" : l'utilisateur veut ouvrir un écran de l'application. Cible possible : "contacts" (liste des contacts), "agenda" (calendrier des événements), "pot" (cagnottes). Ex: "Ouvre mes contacts", "Va sur l'agenda", "Montre-moi les cagnottes".
- "create_contact" : l'utilisateur veut ajouter/créer un nouveau contact. Ex: "Crée un nouveau contact", "Ajoute un contact".
- "unknown" : la demande ne correspond clairement à aucune des actions ci-dessus, ou est incompréhensible.

Pour "create_message", "query_contact_age" et "query_contact_birthday" : identifie le(s) contact(s) référencé(s) parmi la liste ci-dessus, même si la phrase contient des erreurs de reconnaissance vocale ou est incomplète (ex: "Clo" peut correspondre à "Clot"). Réponds avec le(s) nom(s) EXACT(S) tel(s) qu'il(s) apparaissent dans la liste (recopie-les sans les modifier). IMPORTANT : si plusieurs contacts correspondent tout aussi bien (ex: un seul prénom partagé par plusieurs contacts), inclus TOUS ces contacts dans le tableau plutôt que d'en choisir un au hasard. Si aucun contact ne correspond, renvoie un tableau vide. Pour les autres actions, renvoie un tableau vide.

Pour "create_message" uniquement : détermine l'occasion parmi "birthday" (anniversaire) ou "nameday" (fête). Si absente/ambiguë, renvoie null. Pour les autres actions, renvoie null.

Pour "navigate" uniquement : détermine la cible parmi "contacts", "agenda", "pot". Pour les autres actions, renvoie null.

Donne un niveau de confiance : "high" (classification et contact(s) clairs et univoques), "medium" (plausible mais avec incertitude ou plusieurs candidats), "low" (devinette incertaine).

Réponds UNIQUEMENT avec un objet JSON valide, sans texte, sans markdown, exactement dans ce format :
{"action": "...", "contact_names": ["..."], "occasion": "birthday"|"nameday"|null, "navigate_target": "contacts"|"agenda"|"pot"|null, "confidence": "high"|"medium"|"low"}`;

    const mistralRes = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${Deno.env.get('MISTRAL_API_KEY')}`,
      },
      body: JSON.stringify({
        model: MISTRAL_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        max_tokens: 250,
      }),
    });

    if (!mistralRes.ok) {
      const err = await mistralRes.text();
      console.error('Mistral error:', err);
      return new Response(JSON.stringify({ error: 'Erreur IA' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const mistralData = await mistralRes.json();
    const rawContent: string = mistralData.choices?.[0]?.message?.content ?? '{}';
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);

    let result: VoiceIntentResponse = {
      action: 'unknown', contact_names: [], occasion: null, navigate_target: null, confidence: 'low',
    };
    try {
      const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : '{}');
      const rawNames: unknown[] = Array.isArray(parsed.contact_names) ? parsed.contact_names : [];
      const matchedNames = [...new Set(rawNames.filter((n): n is string => names.includes(n as string)))];
      result = {
        action: KNOWN_ACTIONS.includes(parsed.action) ? parsed.action : 'unknown',
        contact_names: matchedNames,
        occasion: parsed.occasion === 'birthday' || parsed.occasion === 'nameday' ? parsed.occasion : null,
        navigate_target: ['contacts', 'agenda', 'pot'].includes(parsed.navigate_target) ? parsed.navigate_target : null,
        confidence: ['high', 'medium', 'low'].includes(parsed.confidence) ? parsed.confidence : 'low',
      };
    } catch {
      console.error('JSON parse error:', rawContent);
    }

    return new Response(JSON.stringify(result), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err) {
    console.error('voice-intent error:', err);
    return new Response(JSON.stringify({ error: 'Erreur serveur' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
