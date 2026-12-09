import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ── Voix disponibles ──────────────────────────────────────────────────────────
const VOICES: Record<string, string> = {
  // Voix standard
  homme_neutre:     Deno.env.get('ELEVENLABS_VOICE_HOMME_NEUTRE')     ?? 'pNInz6obpgDQGcFmaJgB', // Adam
  homme_chaleureux: Deno.env.get('ELEVENLABS_VOICE_HOMME_CHALEUREUX') ?? 'TxGEqnHWrfWFTfGW9XjX', // Josh
  femme_douce:      Deno.env.get('ELEVENLABS_VOICE_FEMME_DOUCE')      ?? '21m00Tcm4TlvDq8ikWAM', // Rachel
  femme_joyeuse:    Deno.env.get('ELEVENLABS_VOICE_FEMME_JOYEUSE')    ?? 'EXAVITQu4vr4xnSDxMaL', // Aria
  // Voix fun (réutilisent des voix existantes avec settings et texte adaptés)
  pere_noel:        'TxGEqnHWrfWFTfGW9XjX', // Josh — chaleureux et jovial
  pirate:           'pNInz6obpgDQGcFmaJgB', // Adam — grave et rauque
  robot:            Deno.env.get('ELEVENLABS_VOICE_ROBOT') ?? 'AZnzlk1XvdvUeBnXmlld', // Domi — voix féminine, totalement différente d'Adam (pirate)
  presentateur:     'TxGEqnHWrfWFTfGW9XjX', // Josh — clair et professionnel
  roi_reine:        '21m00Tcm4TlvDq8ikWAM', // Rachel — posée et solennelle
};

// Voix de secours pour le robot (jamais Adam, pour ne pas retrouver la voix du pirate)
const ROBOT_FALLBACK_VOICES = ['ErXwobaYiN019PkySvjV' /* Antoni */, 'VR6AewLTigWG4xSOukaG' /* Arnold */];

// ── Settings et transformations par personnage ────────────────────────────────
type VoiceSettings = { stability: number; similarity_boost: number; style: number; use_speaker_boost: boolean };

function getVoiceSettings(voice_key: string): VoiceSettings {
  const map: Record<string, VoiceSettings> = {
    robot:        { stability: 0.95, similarity_boost: 0.80, style: 0.05, use_speaker_boost: false },
    pirate:       { stability: 0.55, similarity_boost: 0.70, style: 0.75, use_speaker_boost: true  },
    pere_noel:    { stability: 0.60, similarity_boost: 0.75, style: 0.75, use_speaker_boost: true  },
    presentateur: { stability: 0.85, similarity_boost: 0.80, style: 0.30, use_speaker_boost: true  },
    roi_reine:    { stability: 0.80, similarity_boost: 0.80, style: 0.55, use_speaker_boost: true  },
  };
  return map[voice_key] ?? { stability: 0.45, similarity_boost: 0.75, style: 0.40, use_speaker_boost: true };
}

function transformText(text: string, voice_key: string): string {
  switch (voice_key) {
    case 'pere_noel':    return `Ho ho ho ! ${text} Joyeux Noël à toi !`;
    case 'pirate':       return `Arrr ! ${text} Arrr, bonne route, matelot !`;
    case 'robot':        return `Message. En. Cours. De. Transmission. ${text} Fin. De. Message.`;
    case 'presentateur': return `Chers auditeurs, voici un message exceptionnel. ${text} Restez à l'écoute !`;
    case 'roi_reine':    return `Nous, en notre royale grandeur, vous adressons ce message. ${text} Qu'il en soit ainsi.`;
    default: return text;
  }
}

// ── Effet « robot » : voix métallique ─────────────────────────────────────────
// Modulation en anneau (timbre métallique) + résonance de peigne (effet creux/tôle).
// Travaille sur du PCM 16 bits mono, renvoie un fichier WAV.
const ROBOT_SAMPLE_RATE = 24000;

function robotizePcm(pcm: Int16Array, sampleRate: number): Int16Array {
  const carrierHz = 95;                              // fréquence de la modulation en anneau
  const delay     = Math.round(sampleRate * 0.0045); // ~4,5 ms → résonance métallique
  const feedback  = 0.5;
  const wet       = 0.7;                             // part de signal modulé (le reste = voix d'origine, pour rester intelligible)
  const buf = new Float32Array(pcm.length);
  let peak = 0;
  for (let n = 0; n < pcm.length; n++) {
    const x    = pcm[n] / 32768;
    const ring = x * Math.sin((2 * Math.PI * carrierHz * n) / sampleRate);
    let y = wet * ring + (1 - wet) * x;
    if (n >= delay) y += feedback * buf[n - delay];
    buf[n] = y;
    const a = Math.abs(y);
    if (a > peak) peak = a;
  }
  const gain = peak > 0 ? 0.9 / peak : 1;
  const out = new Int16Array(pcm.length);
  for (let n = 0; n < pcm.length; n++) {
    out[n] = Math.max(-32768, Math.min(32767, Math.round(buf[n] * gain * 32767)));
  }
  return out;
}

function pcmToWav(pcm: Int16Array, sampleRate: number): Uint8Array {
  const dataSize = pcm.length * 2;
  const wav = new Uint8Array(44 + dataSize);
  const view = new DataView(wav.buffer);
  const writeStr = (off: number, str: string) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
  writeStr(0, 'RIFF');  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);            // taille du bloc fmt
  view.setUint16(20, 1, true);             // PCM
  view.setUint16(22, 1, true);             // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // octets / seconde
  view.setUint16(32, 2, true);             // octets / échantillon
  view.setUint16(34, 16, true);            // bits / échantillon
  writeStr(36, 'data'); view.setUint32(40, dataSize, true);
  for (let i = 0; i < pcm.length; i++) view.setInt16(44 + i * 2, pcm[i], true);
  return wav;
}

interface GenerateTTSRequest {
  message_id: string;
  text:        string;
  voice_key:   keyof typeof VOICES; // 'homme_neutre' | 'homme_chaleureux' | 'femme_douce' | 'femme_joyeuse'
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  let body: GenerateTTSRequest;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Corps JSON invalide' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const { message_id, text, voice_key } = body;

  if (!message_id || !text || !voice_key) {
    return new Response(JSON.stringify({ error: 'message_id, text et voice_key sont requis' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const voiceId = VOICES[voice_key];
  if (!voiceId) {
    return new Response(JSON.stringify({ error: `Voix inconnue : ${voice_key}` }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const apiKey = Deno.env.get('ELEVENLABS_API_KEY');
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'ELEVENLABS_API_KEY non configurée' }), {
      status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  // Marquer comme "en cours"
  await (supabase.from('messages') as any)
    .update({ tts_status: 'generating', tts_voice: voice_key })
    .eq('id', message_id);

  try {
    // ── Appel ElevenLabs TTS ─────────────────────────────────────────────────
    const finalText = transformText(text, voice_key);
    const callTTS = (outputFormat?: string, vid: string = voiceId) => fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${vid}${outputFormat ? `?output_format=${outputFormat}` : ''}`,
      {
        method: 'POST',
        headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: finalText,
          model_id: 'eleven_multilingual_v2',
          voice_settings: getVoiceSettings(voice_key),
        }),
      },
    );

    let audioBuffer: ArrayBuffer | Uint8Array;
    let extension = 'mp3';
    let contentType = 'audio/mpeg';

    // Voix robot : on récupère le son brut (PCM) pour lui appliquer l'effet métallique.
    // Si ce format n'est pas disponible, on retombe sur la voix normale (MP3).
    let robotDone = false;
    if (voice_key === 'robot') {
      try {
        let pcmResp = await callTTS(`pcm_${ROBOT_SAMPLE_RATE}`);
        for (const fallbackId of ROBOT_FALLBACK_VOICES) {
          if (pcmResp.ok || pcmResp.status !== 404 && pcmResp.status !== 400 && pcmResp.status !== 422) break;
          console.error("[generate-tts] voix robot indisponible, essai d'une voix de secours");
          pcmResp = await callTTS(`pcm_${ROBOT_SAMPLE_RATE}`, fallbackId);
        }
        if (pcmResp.ok) {
          const raw = await pcmResp.arrayBuffer();
          const pcm = new Int16Array(raw.byteLength >> 1);
          new Uint8Array(pcm.buffer).set(new Uint8Array(raw, 0, pcm.length * 2));
          audioBuffer = pcmToWav(robotizePcm(pcm, ROBOT_SAMPLE_RATE), ROBOT_SAMPLE_RATE);
          extension = 'wav';
          contentType = 'audio/wav';
          robotDone = true;
        } else {
          console.error('[generate-tts] PCM indisponible, voix robot sans effet:', pcmResp.status);
        }
      } catch (e) {
        console.error('[generate-tts] effet robot en échec, voix sans effet:', e);
      }
    }

    if (!robotDone) {
      const ttsResp = await callTTS();
      if (!ttsResp.ok) {
        const errBody = await ttsResp.text();
        throw new Error(`ElevenLabs TTS failed ${ttsResp.status}: ${errBody}`);
      }
      audioBuffer = await ttsResp.arrayBuffer();
    }

    // ── Upload vers Supabase Storage (bucket : generated-audio) ─────────────
    const fileName = `tts/${message_id}_${voice_key}_${Date.now()}.${extension}`;

    const { error: uploadErr } = await supabase.storage
      .from('generated-audio')
      .upload(fileName, audioBuffer!, { contentType, upsert: true });

    if (uploadErr) throw new Error(`Storage upload failed: ${uploadErr.message}`);

    const { data: urlData } = supabase.storage
      .from('generated-audio')
      .getPublicUrl(fileName);

    const ttsUrl = urlData.publicUrl;

    // ── Mettre à jour le message ─────────────────────────────────────────────
    await (supabase.from('messages') as any)
      .update({ tts_url: ttsUrl, tts_status: 'ready', tts_voice: voice_key })
      .eq('id', message_id);

    return new Response(
      JSON.stringify({ status: 'ready', tts_url: ttsUrl }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur inconnue';
    console.error('[generate-tts] error:', message);

    await (supabase.from('messages') as any)
      .update({ tts_status: 'failed' })
      .eq('id', message_id);

    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
