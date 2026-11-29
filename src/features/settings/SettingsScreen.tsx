import {
  Download,
  FolderPlus,
  HardDrive,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { StorageUsageInfo } from '../../types/music';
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

interface SettingsScreenProps {
  onImportClick: () => void;
}

export function SettingsScreen({ onImportClick }: SettingsScreenProps) {
  const tracks = useLibraryStore((s) => s.tracks);
  const hydrateLibrary = useLibraryStore((s) => s.hydrate);
  const resetLibraryState = useLibraryStore((s) => s.resetLibraryState);

  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const dynamicBackground = useSettingsStore((s) => s.dynamicBackground);
  const visualizerEnabled = useSettingsStore((s) => s.visualizerEnabled);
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
      a.download = `analog-afterhours-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
    <div className="space-y-6">
      <header className="pt-1">
        <h1 className="text-[20px] font-semibold text-[#F0EEE6]">Settings</h1>
        <p className="text-[12px] text-[#A6ADA2]">
          Local storage, playback & preferences
        </p>
      </header>

      {statusMessage && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-[10px] bg-[#252B25] border border-[#B18A5A]/50 text-[13px] text-[#F0EEE6] flex items-center justify-between gap-2"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-[12px] text-[#B18A5A]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Storage Usage */}
      <section className="p-4 rounded-[14px] bg-[#1C211D] border border-[#343B34] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive size={17} className="text-[#B18A5A]" />
            <h2 className="text-[15px] font-semibold text-[#F0EEE6]">Local Storage</h2>
          </div>
          <span className="text-[12px] text-[#8D9984]">
            {storageInfo?.persisted ? 'Persistent' : 'Standard'}
          </span>
        </div>

        {storageInfo?.supported ? (
          <>
            <div className="flex items-center justify-between text-[13px] text-[#A6ADA2]">
              <span>Used: {formatBytes(storageInfo.usedBytes)}</span>
              <span>Quota: {formatBytes(storageInfo.quotaBytes)}</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#42483F] overflow-hidden">
              <div
                className="h-full bg-[#B18A5A]"
                style={{ width: `${Math.max(usedPct, storageInfo.usedBytes > 0 ? 2 : 0)}%` }}
              />
            </div>
          </>
        ) : (
          <p className="text-[13px] text-[#A6ADA2]">
            Storage estimate API is not available in this browser.
          </p>
        )}

        {!storageInfo?.persisted && (
          <button
            type="button"
            onClick={() => void handleRequestPersist()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] bg-[#252B25] border border-[#343B34] text-[12px] font-medium text-[#F0EEE6] hover:border-[#B18A5A]"
          >
            <ShieldCheck size={15} className="text-[#8D9984]" />
            <span>Request Persistent Storage</span>
          </button>
        )}
      </section>

      {/* Experience & Motion Preferences */}
      <section className="p-4 rounded-[14px] bg-[#1C211D] border border-[#343B34] space-y-3">
        <h2 className="text-[15px] font-semibold text-[#F0EEE6]">
          Appearance & Playback
        </h2>

        <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
          <div>
            <p className="text-[14px] text-[#F0EEE6]">Dynamic album background</p>
            <p className="text-[12px] text-[#A6ADA2]">
              Subtle desaturated tint behind Now Playing artwork
            </p>
          </div>
          <input
            type="checkbox"
            checked={dynamicBackground}
            onChange={(e) => void updateSettings({ dynamicBackground: e.target.checked })}
            className="w-4 h-4 accent-[#B18A5A]"
          />
        </label>

        <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
          <div>
            <p className="text-[14px] text-[#F0EEE6]">Audio-reactive visualizer</p>
            <p className="text-[12px] text-[#A6ADA2]">
              Real-time Web Audio spectrum on Now Playing
            </p>
          </div>
          <input
            type="checkbox"
            checked={visualizerEnabled}
            onChange={(e) => void updateSettings({ visualizerEnabled: e.target.checked })}
            className="w-4 h-4 accent-[#B18A5A]"
          />
        </label>

        <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
          <div>
            <p className="text-[14px] text-[#F0EEE6]">Reduced motion</p>
            <p className="text-[12px] text-[#A6ADA2]">
              Minimize transitions and disable waveform animation
            </p>
          </div>
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={(e) => void updateSettings({ reducedMotion: e.target.checked })}
            className="w-4 h-4 accent-[#B18A5A]"
          />
        </label>
      </section>

      {/* Library & Backup */}
      <section className="p-4 rounded-[14px] bg-[#1C211D] border border-[#343B34] space-y-3">
        <h2 className="text-[15px] font-semibold text-[#F0EEE6]">
          Library & Backup
        </h2>
        <p className="text-[12px] text-[#A6ADA2]">
          {pluralize(tracks.length, 'track')} stored locally in IndexedDB. Backup exports
          playlists, favourites, and track metadata as JSON.
        </p>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onImportClick}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] bg-[#B18A5A] text-[#141714] font-semibold text-[13px]"
          >
            <FolderPlus size={15} />
            <span>Import Music</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportBackup()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] bg-[#252B25] border border-[#343B34] text-[13px] font-medium text-[#F0EEE6]"
          >
            <Download size={15} className="text-[#B18A5A]" />
            <span>Export Backup</span>
          </button>

          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] bg-[#252B25] border border-[#343B34] text-[13px] font-medium text-[#F0EEE6]"
          >
            <Upload size={15} className="text-[#8D9984]" />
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

        <div className="pt-2 border-t border-[#343B34]">
          {!confirmClear ? (
            <button
              type="button"
              disabled={tracks.length === 0}
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 text-[13px] text-[#B86B5E] disabled:opacity-40"
            >
              <Trash2 size={15} />
              <span>Clear Local Music Library</span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-[12px] text-[#B86B5E]">
                Delete all imported tracks & playlists?
              </span>
              <button
                type="button"
                onClick={() => void handleClearLibrary()}
                className="px-3 py-1 rounded-[6px] bg-[#B86B5E] text-[#141714] text-[12px] font-semibold"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="text-[12px] text-[#A6ADA2]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* About & Compatibility */}
      <section className="p-4 rounded-[14px] bg-[#1C211D] border border-[#343B34] space-y-2 text-[12px] text-[#A6ADA2]">
        <div className="flex items-center justify-between text-[#F0EEE6]">
          <span className="font-semibold text-[14px]">Analog Afterhours</span>
          <span className="text-[#8D9984]">v1.0.0</span>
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
