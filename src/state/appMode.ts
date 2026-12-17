/**
 * Adventure / Focus mode. Both modes use the same data and the same five tabs;
 * Focus hides the hero art and game extras. Adventure is the default, and the
 * app remembers the last mode you picked.
 */
import { create } from 'zustand';

import { getAppMode, saveAppMode } from '@/db/repo';

export type AppMode = 'adventure' | 'focus';

interface AppModeStore {
  mode: AppMode;
  hydrate: () => Promise<void>;
  setMode: (mode: AppMode) => void;
}

export const useAppMode = create<AppModeStore>((set) => ({
  mode: 'adventure',
  hydrate: async () => {
    const saved = await getAppMode();
    if (saved === 'adventure' || saved === 'focus') set({ mode: saved });
  },
  setMode: (mode) => {
    set({ mode });
    void saveAppMode(mode);
  },
}));
