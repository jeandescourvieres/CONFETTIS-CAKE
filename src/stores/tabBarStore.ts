import { create } from 'zustand';

// Hauteur réelle du footer (mesurée à l'affichage), pour que les barres fixes
// des écrans (ex. « Choisir comment l'envoyer ») ne soient jamais masquées.
interface TabBarState {
  height: number;
  setHeight: (h: number) => void;
}

export const useTabBarStore = create<TabBarState>((set, get) => ({
  height: 0,
  setHeight: (h) => { if (Math.abs(h - get().height) > 0.5) set({ height: h }); },
}));
