import { create } from 'zustand';
import * as SecureStore from '../utils/storage';
import { DEFAULT_THEME_ID, CUSTOM_THEME_ID, getThemeById, themeFromHSV, type AppTheme } from '../constants/appThemes';

const STORAGE_KEY = 'app_theme_id';
const CUSTOM_HSV_STORAGE_KEY = 'app_theme_custom_hsv';

interface ThemeState {
  theme: AppTheme;
  customHSV: [number, number, number] | null;
  setTheme: (id: string) => Promise<void>;
  previewCustomColor: (h: number, s: number, v: number) => void;
  setCustomColor: (h: number, s: number, v: number) => Promise<void>;
  loadTheme: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: getThemeById(DEFAULT_THEME_ID),
  customHSV: null,

  setTheme: async (id: string) => {
    const theme = getThemeById(id);
    set({ theme });
    try {
      await SecureStore.setItemAsync(STORAGE_KEY, id);
    } catch { /* silent */ }
  },

  // Aperçu live pendant le glissement du slider — pas d'écriture disque ici
  previewCustomColor: (h: number, s: number, v: number) => {
    set({ theme: themeFromHSV(h, s, v) });
  },

  setCustomColor: async (h: number, s: number, v: number) => {
    const theme = themeFromHSV(h, s, v);
    set({ theme, customHSV: [h, s, v] });
    try {
      await SecureStore.setItemAsync(STORAGE_KEY, CUSTOM_THEME_ID);
      await SecureStore.setItemAsync(CUSTOM_HSV_STORAGE_KEY, JSON.stringify([h, s, v]));
    } catch { /* silent */ }
  },

  loadTheme: async () => {
    try {
      const saved = await SecureStore.getItemAsync(STORAGE_KEY);
      if (saved === CUSTOM_THEME_ID) {
        const savedHsv = await SecureStore.getItemAsync(CUSTOM_HSV_STORAGE_KEY);
        if (savedHsv) {
          const [h, s, v] = JSON.parse(savedHsv) as [number, number, number];
          set({ theme: themeFromHSV(h, s, v), customHSV: [h, s, v] });
          return;
        }
      }
      if (saved) set({ theme: getThemeById(saved) });
    } catch { /* silent */ }
  },
}));
