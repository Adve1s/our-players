import type { CountryCode, League, PublicId } from '@our-players/shared';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import { safeStorage } from '../lib/safe-storage';
import {
  DEFAULT_PREFS,
  type Mark,
  restorePrefs,
  type StoredPrefs,
  setMark,
  toggleCountry,
  toggleFavorite,
  toggleHidden,
  toggleLeague,
} from './prefs';

type PrefsState = StoredPrefs & {
  toggleLeague: (l: League) => void;
  toggleCountry: (c: CountryCode) => void;
  toggleFavorite: (id: PublicId) => void;
  toggleHidden: (id: PublicId) => void;
  setMark: (id: PublicId, mark: Mark) => void;
};

const stored = ({ leagues, countries, favorites, hidden }: PrefsState): StoredPrefs => ({
  leagues,
  countries,
  favorites,
  hidden,
});

export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      ...DEFAULT_PREFS,
      toggleLeague: (l) => set((s) => toggleLeague(s, l)),
      toggleCountry: (c) => set((s) => toggleCountry(s, c)),
      toggleFavorite: (id) => set((s) => toggleFavorite(s, id)),
      toggleHidden: (id) => set((s) => toggleHidden(s, id)),
      setMark: (id, mark) => set((s) => setMark(s, id, mark)),
    }),
    {
      name: 'prefs',
      version: 1,
      storage: createJSONStorage(() => safeStorage(AsyncStorage)),
      partialize: stored,
      merge: (persisted, current) => ({ ...current, ...restorePrefs(persisted) }),
    },
  ),
);

// The four lists together, as one object that changes only when one of them does.
export const useStoredPrefs = (): StoredPrefs => usePrefs(useShallow(stored));
