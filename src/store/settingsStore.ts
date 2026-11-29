import { create } from 'zustand';
import type { AppSettings } from '../types/music';
import { db, DEFAULT_SETTINGS } from '../services/database/db';

interface SettingsState extends AppSettings {
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  updateSettings: (partial: Partial<Omit<AppSettings, 'id'>>) => Promise<void>;
}

function applyThemeToDocument(theme: AppSettings['theme']): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'dark' ? '#151918' : '#F3F4F1');
  }
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  isHydrated: false,

  hydrate: async () => {
    try {
      const saved = await db.settings.get('singleton');
      const merged: AppSettings = {
        ...DEFAULT_SETTINGS,
        ...(saved ?? {}),
        id: 'singleton',
      };
      applyThemeToDocument(merged.theme);
      if (!saved) {
        await db.settings.put(merged);
      }
      set({ ...merged, isHydrated: true });
    } catch {
      applyThemeToDocument(DEFAULT_SETTINGS.theme);
      set({ isHydrated: true });
    }
  },

  updateSettings: async (partial) => {
    const next: AppSettings = {
      id: 'singleton',
      theme: partial.theme ?? get().theme,
      reducedMotion: partial.reducedMotion ?? get().reducedMotion,
      dynamicBackground: partial.dynamicBackground ?? get().dynamicBackground,
      visualizerEnabled: partial.visualizerEnabled ?? get().visualizerEnabled,
      vinylPresentation: partial.vinylPresentation ?? get().vinylPresentation,
      songsViewMode: partial.songsViewMode ?? get().songsViewMode,
    };
    applyThemeToDocument(next.theme);
    set(next);
    try {
      await db.settings.put(next);
    } catch {
      // Non-fatal if storage write fails
    }
  },
}));
