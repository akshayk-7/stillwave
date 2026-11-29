import { create } from 'zustand';
import type { AppSettings } from '../types/music';
import { db, DEFAULT_SETTINGS } from '../services/database/db';

interface SettingsState extends AppSettings {
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  updateSettings: (partial: Partial<Omit<AppSettings, 'id'>>) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  isHydrated: false,

  hydrate: async () => {
    try {
      const saved = await db.settings.get('singleton');
      if (saved) {
        set({ ...saved, isHydrated: true });
      } else {
        await db.settings.put(DEFAULT_SETTINGS);
        set({ ...DEFAULT_SETTINGS, isHydrated: true });
      }
    } catch {
      set({ isHydrated: true });
    }
  },

  updateSettings: async (partial) => {
    const next: AppSettings = {
      id: 'singleton',
      reducedMotion: partial.reducedMotion ?? get().reducedMotion,
      dynamicBackground: partial.dynamicBackground ?? get().dynamicBackground,
      visualizerEnabled: partial.visualizerEnabled ?? get().visualizerEnabled,
    };
    set(next);
    try {
      await db.settings.put(next);
    } catch {
      // Non-fatal if storage write fails
    }
  },
}));

