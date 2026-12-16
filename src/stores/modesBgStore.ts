import { create } from 'zustand';
import * as SecureStore from '../utils/storage';

const STORAGE_KEY = 'modes_bg_color';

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
  setColor: (c: string) => Promise<void>;
  load: () => Promise<void>;
}

export const useModesBgStore = create<ModesBgState>((set) => ({
  color: MODES_BG_PRESETS[0].color,
  setColor: async (c) => {
    set({ color: c });
    try { await SecureStore.setItemAsync(STORAGE_KEY, c); } catch { /* silent */ }
  },
  load: async () => {
    try {
      const saved = await SecureStore.getItemAsync(STORAGE_KEY);
      if (saved) set({ color: saved });
    } catch { /* silent */ }
  },
}));
