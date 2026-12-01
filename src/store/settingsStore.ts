import { create } from 'zustand';
import type { AppSettings, ResolvedTheme, ThemeMode } from '../types/music';
import { db, DEFAULT_SETTINGS } from '../services/database/db';

interface SettingsState extends AppSettings {
  resolvedTheme: ResolvedTheme;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  updateSettings: (partial: Partial<Omit<AppSettings, 'id'>>) => Promise<void>;
}

let mediaQueryListenerAttached = false;

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'light' || mode === 'dark') return mode;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function applyThemeToDocument(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = resolved;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', resolved === 'dark' ? '#111722' : '#F4F6FA');
  }
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  resolvedTheme: 'light',
  isHydrated: false,

  hydrate: async () => {
    if (!mediaQueryListenerAttached && typeof window !== 'undefined' && window.matchMedia) {
      mediaQueryListenerAttached = true;
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', () => {
        if (get().theme === 'system') {
          const nextResolved = resolveTheme('system');
          applyThemeToDocument(nextResolved);
          set({ resolvedTheme: nextResolved });
        }
      });
    }

    try {
      const saved = await db.settings.get('singleton');
      const needsCloudStudioMigration = Boolean(saved && !saved.cloudStudioMigrated);
      const merged: AppSettings = {
        ...DEFAULT_SETTINGS,
        ...(saved ?? {}),
        theme: needsCloudStudioMigration
          ? 'light'
          : (saved?.theme ?? DEFAULT_SETTINGS.theme),
        ambientIntensity: saved?.ambientIntensity ?? DEFAULT_SETTINGS.ambientIntensity,
        visualizerMode: saved?.visualizerMode ?? DEFAULT_SETTINGS.visualizerMode,
        cloudStudioMigrated: true,
        id: 'singleton',
      };
      const resolved = resolveTheme(merged.theme);
      applyThemeToDocument(resolved);
      if (!saved || needsCloudStudioMigration) {
        await db.settings.put(merged);
      }
      set({ ...merged, resolvedTheme: resolved, isHydrated: true });
    } catch {
      const resolved = resolveTheme(DEFAULT_SETTINGS.theme);
      applyThemeToDocument(resolved);
      set({ resolvedTheme: resolved, isHydrated: true });
    }
  },

  updateSettings: async (partial) => {
    const next: AppSettings = {
      id: 'singleton',
      theme: partial.theme ?? get().theme,
      themeDefaultMigrated: true,
      cloudStudioMigrated: true,
      reducedMotion: partial.reducedMotion ?? get().reducedMotion,
      dynamicBackground: partial.dynamicBackground ?? get().dynamicBackground,
      ambientIntensity: partial.ambientIntensity ?? get().ambientIntensity,
      visualizerEnabled: partial.visualizerEnabled ?? get().visualizerEnabled,
      visualizerMode: partial.visualizerMode ?? get().visualizerMode,
      vinylPresentation: partial.vinylPresentation ?? get().vinylPresentation,
      songsViewMode: partial.songsViewMode ?? get().songsViewMode,
    };
    const resolved = resolveTheme(next.theme);
    applyThemeToDocument(resolved);
    set({ ...next, resolvedTheme: resolved });
    try {
      await db.settings.put(next);
    } catch {
      // Non-fatal if storage write fails
    }
  },
}));
