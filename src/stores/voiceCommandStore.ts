import { create } from 'zustand';

interface VoiceCommandState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

export const useVoiceCommandStore = create<VoiceCommandState>((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}));
