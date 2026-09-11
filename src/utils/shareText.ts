// ═══════════════════════════════════════════════════════════
//  Confettis & Cake — Partage de texte (Non-Anniversaire)
// ═══════════════════════════════════════════════════════════
// Utilitaire autonome, indépendant de la logique de partage de create/preview.tsx.
// Ajouter un canal = ajouter une entrée à SHARE_CHANNELS.

import { Linking, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import type { UnbirthdayShareChannel } from '../types/unbirthday';

export interface ShareTextOptions {
  phone?: string | null;
  email?: string | null;
  subject?: string;
}

export interface ShareChannelConfig {
  id: UnbirthdayShareChannel;
  labelKey: string;
  emoji: string;
  send: (text: string, opts: ShareTextOptions) => Promise<boolean>;
}

async function openOrFallback(url: string, text: string): Promise<boolean> {
  try {
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
      return true;
    }
  } catch {
    // ignore, on retombe sur le partage natif
  }
  const result = await Share.share({ message: text });
  return result.action === Share.sharedAction;
}

export const SHARE_CHANNELS: ShareChannelConfig[] = [
  {
    id: 'whatsapp',
    labelKey: 'unbirthday.share.whatsapp',
    emoji: '💬',
    send: (text, { phone }) => {
      const url = `whatsapp://send?${phone ? `phone=${phone.replace(/\s+/g, '')}&` : ''}text=${encodeURIComponent(text)}`;
      return openOrFallback(url, text);
    },
  },
  {
    id: 'sms',
    labelKey: 'unbirthday.share.sms',
    emoji: '📱',
    send: (text, { phone }) => {
      const smsNumber = phone ? phone.replace(/\s+/g, '') : '';
      return openOrFallback(`sms:${smsNumber}?body=${encodeURIComponent(text)}`, text);
    },
  },
  {
    id: 'email',
    labelKey: 'unbirthday.share.email',
    emoji: '✉️',
    send: (text, { email, subject }) => {
      const url = `mailto:${email ?? ''}?subject=${encodeURIComponent(subject ?? '')}&body=${encodeURIComponent(text)}`;
      return openOrFallback(url, text);
    },
  },
  {
    id: 'copy',
    labelKey: 'unbirthday.share.copy',
    emoji: '📋',
    send: async (text) => {
      await Clipboard.setStringAsync(text);
      return true;
    },
  },
];

export async function shareViaChannel(
  channelId: UnbirthdayShareChannel,
  text: string,
  opts: ShareTextOptions = {},
): Promise<boolean> {
  const channel = SHARE_CHANNELS.find((c) => c.id === channelId);
  if (!channel) return false;
  try {
    return await channel.send(text, opts);
  } catch {
    return false;
  }
}
