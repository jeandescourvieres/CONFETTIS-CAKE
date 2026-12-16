import { create } from 'zustand';
import * as SecureStore from '../utils/storage';

const STORAGE_KEY = 'modes_bg_color';
const PREMIUM_STORAGE_KEY = 'modes_bg_color_premium';

export const PREMIUM_BG_PRESETS: { label: string; color: string }[] = [
  { label: 'Violet clair', color: '#EDE9FE' },
  { label: 'Lavande', color: '#DDD6FE' },
  { label: 'Rose bonbon', color: '#FBCFE8' },
  { label: 'Ciel', color: '#BAE6FD' },
  { label: 'Menthe', color: '#BBF7D0' },
  { label: 'Crème', color: '#FFF7ED' },
  { label: 'Violet profond', color: '#2E1065' },
  { label: 'Noir', color: '#000000' },
];

/** Couleur de texte lisible (foncé ou blanc) selon la luminosité du fond */
export function textOnBg(bg: string): string {
  const n = parseInt(bg.replace('#', ''), 16);
  const lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum > 140 ? '#1F1147' : '#FFFFFF';
}

export const MODES_BG_PRESETS: { label: string; color: string }[] = [
  { label: 'Rose bonbon', color: '#FBCFE8' },
  { label: 'Jaune soleil', color: '#FEF3C7' },
  { label: 'Menthe', color: '#BBF7D0' },
  { label: 'Ciel', color: '#BAE6FD' },
  { label: 'Lavande', color: '#DDD6FE' },
  { label: 'Crème', color: '#FFF7ED' },
  { label: 'Noir', color: '#000000' },
  { label: 'Anthracite', color: '#1F2937' },
  { label: 'Bleu nuit', color: '#0F172A' },
  { label: 'Violet profond', color: '#2E1065' },
  { label: 'Vert sapin', color: '#052E16' },
  { label: 'Bordeaux', color: '#4C0519' },
];

interface ModesBgState {
  color: string;
  premiumColor: string;
  setPremiumColor: (c: string) => Promise<void>;
  setColor: (c: string) => Promise<void>;
  load: () => Promise<void>;
}

export const useModesBgStore = create<ModesBgState>((set) => ({
  color: MODES_BG_PRESETS[0].color,
  premiumColor: PREMIUM_BG_PRESETS[0].color,
  setPremiumColor: async (c) => {
    set({ premiumColor: c });
    try { await SecureStore.setItemAsync(PREMIUM_STORAGE_KEY, c); } catch { /* silent */ }
  },
  setColor: async (c) => {
    set({ color: c });
    try { await SecureStore.setItemAsync(STORAGE_KEY, c); } catch { /* silent */ }
  },
  load: async () => {
    try {
      const saved = await SecureStore.getItemAsync(STORAGE_KEY);
      if (saved) set({ color: saved });
      const savedP = await SecureStore.getItemAsync(PREMIUM_STORAGE_KEY);
      if (savedP) set({ premiumColor: savedP });
    } catch { /* silent */ }
  },
}));
