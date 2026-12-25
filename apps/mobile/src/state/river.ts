import { create } from 'zustand';

// What the capsule and the main page tell each other: the night on screen, whether the calendar is open, and
// whether the other games are lit. For the visit only.
export const useRiver = create<{
  label: string | null;
  picking: boolean;
  lit: boolean;
  show: (label: string | null) => void;
  pick: (picking: boolean) => void;
  light: (lit: boolean) => void;
}>((set) => ({
  label: null,
  picking: false,
  lit: false,
  show: (label) => set({ label }),
  pick: (picking) => set({ picking }),
  light: (lit) => set({ lit }),
}));
