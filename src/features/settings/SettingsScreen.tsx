import {
  Download,
  FolderPlus,
  HardDrive,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AmbientIntensity, StorageUsageInfo, VisualizerMode } from '../../types/music';
import { audioEngine } from '../../services/audio/audioEngine';
import {
  clearAllLibraryData,
  exportLibraryBackup,
  getStorageUsage,
  requestPersistentStorage,
  restoreLibraryBackup,
} from '../../services/storage/storageService';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { useSettingsStore } from '../../store/settingsStore';
import { formatBytes, pluralize } from '../../utils/formatTime';
import { BrandWordmark } from '../../components/common/BrandWordmark';

interface SettingsScreenProps {
  onImportClick: () => void;
}

export function SettingsScreen({ onImportClick }: SettingsScreenProps) {
  const tracks = useLibraryStore((s) => s.tracks);
  const hydrateLibrary = useLibraryStore((s) => s.hydrate);
  const resetLibraryState = useLibraryStore((s) => s.resetLibraryState);

  const theme = useSettingsStore((s) => s.theme);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const dynamicBackground = useSettingsStore((s) => s.dynamicBackground);
  const ambientIntensity = useSettingsStore((s) => s.ambientIntensity);
  const visualizerEnabled = useSettingsStore((s) => s.visualizerEnabled);
  const visualizerMode = useSettingsStore((s) => s.visualizerMode);
  const vinylPresentation = useSettingsStore((s) => s.vinylPresentation);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  const [storageInfo, setStorageInfo] = useState<StorageUsageInfo | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const refreshStorage = async () => {
    const info = await getStorageUsage();
    setStorageInfo(info);
  };

  useEffect(() => {
    let active = true;
    void getStorageUsage().then((info) => {
      if (active) setStorageInfo(info);
    });
    return () => {
      active = false;
    };
  }, [tracks.length]);

  const handleRequestPersist = async () => {
    const granted = await requestPersistentStorage();
    await refreshStorage();
    setStatusMessage(
      granted
        ? 'Persistent browser storage enabled.'
        : 'Browser did not grant persistent storage automatically. Installing as a PWA helps protect local data.'
    );
  };

  const handleExportBackup = async () => {
    try {
      const payload = await exportLibraryBackup();
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `stillwave-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMessage('Library metadata backup exported.');
    } catch {
      setStatusMessage('Failed to export backup.');
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = await restoreLibraryBackup(text);
      await hydrateLibrary();
      setStatusMessage(
        `Restored ${result.restoredPlaylists} playlists and updated ${result.updatedTracks} tracks.`
      );
    } catch {
      setStatusMessage('Invalid or corrupted backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleClearLibrary = async () => {
    audioEngine.clearSource();
    usePlayerStore.setState({
      currentTrackId: null,
      queue: [],
      originalQueue: [],
      isPlaying: false,
      currentTime: 0,
      duration: 0,
    });
    await clearAllLibraryData();
    resetLibraryState();
    setConfirmClear(false);
    await refreshStorage();
    setStatusMessage('Local music library cleared.');
  };

  const usedPct =
    storageInfo && storageInfo.quotaBytes > 0
      ? Math.min(100, Math.round((storageInfo.usedBytes / storageInfo.quotaBytes) * 100))
      : 0;

  return (
    <div className="space-y-5">
      <header className="pt-1">
        <h1 className="text-[24px] font-bold tracking-tight text-[var(--text-primary)] leading-tight">
          Settings
        </h1>
        <p className="text-[12.5px] text-[var(--text-secondary)]">
          Theme, local storage & playback preferences
        </p>
      </header>

      {statusMessage && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-[12px] bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/40 text-[13px] text-[var(--text-primary)] flex items-center justify-between gap-2 shadow-[var(--shadow-sm)]"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-[12px] font-medium text-[var(--accent-primary)]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Theme Selector (Light / Dark / System) */}
      <section className="p-4 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] space-y-3">
        <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
          Appearance
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => void updateSettings({ theme: 'light' })}
            aria-pressed={theme === 'light'}
            className={`flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-[12px] border text-center transition-colors ${theme === 'light'
              ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
              : 'bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
          >
            <Sun size={17} />
            <span className="text-[12.5px] font-semibold">Light</span>
          </button>

          <button
            type="button"
            onClick={() => void updateSettings({ theme: 'dark' })}
            aria-pressed={theme === 'dark'}
            className={`flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-[12px] border text-center transition-colors ${theme === 'dark'
              ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
              : 'bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
          >
            <Moon size={17} />
            <span className="text-[12.5px] font-semibold">Dark</span>
          </button>

          <button
            type="button"
            onClick={() => void updateSettings({ theme: 'system' })}
            aria-pressed={theme === 'system'}
            className={`flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-[12px] border text-center transition-colors ${theme === 'system'
              ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
              : 'bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
          >
            <Monitor size={17} />
            <span className="text-[12.5px] font-semibold">System</span>
          </button>
        </div>
      </section>

      {/* Experience & Motion Preferences */}
      <section className="p-4 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] space-y-3">
        <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
          Appearance & Playback
        </h2>

        <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
          <div>
            <p className="text-[14px] text-[var(--text-primary)]">
              Vinyl disc presentation
            </p>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Subtle vinyl grooves, spindle, and slow spin while playing
            </p>
          </div>
          <input
            type="checkbox"
            checked={vinylPresentation}
            onChange={(e) =>
              void updateSettings({ vinylPresentation: e.target.checked })
            }
            className="w-4 h-4 accent-[var(--accent-primary)]"
          />
        </label>

        <div className="space-y-2 py-1">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <p className="text-[14px] text-[var(--text-primary)]">
                Ambient Artwork Mode
              </p>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Adapt the Now Playing background to the current album artwork.
              </p>
            </div>
            <input
              type="checkbox"
              checked={dynamicBackground}
              onChange={(e) =>
                void updateSettings({ dynamicBackground: e.target.checked })
              }
              className="w-4 h-4 accent-[var(--accent-primary)]"
            />
          </label>
          {dynamicBackground && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              {(['subtle', 'balanced', 'strong'] as AmbientIntensity[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => void updateSettings({ ambientIntensity: lvl })}
                  aria-pressed={ambientIntensity === lvl}
                  className={`py-1.5 rounded-[8px] text-[12px] font-semibold capitalize border transition-colors ${
                    ambientIntensity === lvl
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2 py-1">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <p className="text-[14px] text-[var(--text-primary)]">
                Flowing audio-wave visualizer
              </p>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Real-time Web Audio multi-layer flowing ribbons on Now Playing
              </p>
            </div>
            <input
              type="checkbox"
              checked={visualizerEnabled}
              onChange={(e) =>
                void updateSettings({ visualizerEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-[var(--accent-primary)]"
            />
          </label>
          {visualizerEnabled && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {(
                [
                  { id: 'smooth', label: 'Smooth' },
                  { id: 'responsive', label: 'More Responsive' },
                ] as Array<{ id: VisualizerMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => void updateSettings({ visualizerMode: m.id })}
                  aria-pressed={visualizerMode === m.id}
                  className={`py-1.5 rounded-[8px] text-[12px] font-semibold border transition-colors ${
                    visualizerMode === m.id
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
          <div>
            <p className="text-[14px] text-[var(--text-primary)]">Reduced motion</p>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Minimize transitions and pause disc/wave animations
            </p>
          </div>
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={(e) => void updateSettings({ reducedMotion: e.target.checked })}
            className="w-4 h-4 accent-[var(--accent-primary)]"
          />
        </label>
      </section>

      {/* Storage Usage */}
      <section className="p-4 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive size={17} className="text-[var(--accent-primary)]" />
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
              Local Storage
            </h2>
          </div>
          <span className="text-[12px] font-medium text-[var(--accent-primary)]">
            {storageInfo?.persisted ? 'Persistent' : 'Standard'}
          </span>
        </div>

        {storageInfo?.supported ? (
          <>
            <div className="flex items-center justify-between text-[13px] text-[var(--text-secondary)]">
              <span>Used: {formatBytes(storageInfo.usedBytes)}</span>
              <span>Quota: {formatBytes(storageInfo.quotaBytes)}</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--progress-track)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-primary)]"
                style={{
                  width: `${Math.max(usedPct, storageInfo.usedBytes > 0 ? 2 : 0)}%`,
                }}
              />
            </div>
          </>
        ) : (
          <p className="text-[13px] text-[var(--text-secondary)]">
            Storage estimate API is not available in this browser.
          </p>
        )}

        {!storageInfo?.persisted && (
          <button
            type="button"
            onClick={() => void handleRequestPersist()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[12px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
          >
            <ShieldCheck size={15} className="text-[var(--accent-primary)]" />
            <span>Request Persistent Storage</span>
          </button>
        )}
      </section>

      {/* Library & Backup */}
      <section className="p-4 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] space-y-3">
        <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
          Library & Backup
        </h2>
        <p className="text-[12px] text-[var(--text-secondary)]">
          {pluralize(tracks.length, 'track')} stored locally in IndexedDB. Backup exports
          playlists, favourites, and track metadata as JSON.
        </p>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onImportClick}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-[13px]"
          >
            <FolderPlus size={15} />
            <span>Import Music</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportBackup()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[13px] font-medium text-[var(--text-primary)]"
          >
            <Download size={15} className="text-[var(--accent-primary)]" />
            <span>Export Backup</span>
          </button>

          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[13px] font-medium text-[var(--text-primary)]"
          >
            <Upload size={15} className="text-[var(--accent-secondary)]" />
            <span>Restore Metadata</span>
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleRestoreFile(e)}
            className="hidden"
          />
        </div>

        <div className="pt-2 border-t border-[var(--border-subtle)]">
          {!confirmClear ? (
            <button
              type="button"
              disabled={tracks.length === 0}
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 text-[13px] text-[var(--danger)] disabled:opacity-40"
            >
              <Trash2 size={15} />
              <span>Clear Local Music Library</span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-[12px] text-[var(--danger)]">
                Delete all imported tracks & playlists?
              </span>
              <button
                type="button"
                onClick={() => void handleClearLibrary()}
                className="px-3 py-1 rounded-[6px] bg-[var(--danger)] text-white text-[12px] font-semibold"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="text-[12px] text-[var(--text-secondary)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* About */}
      <section className="p-4 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-2.5 text-[12px] text-[var(--text-secondary)]">
        <div className="flex items-start justify-between gap-3">
          <BrandWordmark size="md" showTagline />
          <span className="text-[var(--accent-primary)] font-medium shrink-0">
            StillWave • v0.2.0
          </span>
        </div>
        <p>
          100% local-first offline music player. No accounts, no servers, no tracking.
          Format support (MP3, M4A/AAC, WAV, OGG, FLAC) depends on your device and browser
          audio decoders.
        </p>
      </section>
    </div>
  );
}
