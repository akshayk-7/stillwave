import type { AppSettings, Playlist, StorageUsageInfo, Track } from '../../types/music';
import { db, DEFAULT_PLAYBACK_STATE, DEFAULT_SETTINGS } from '../database/db';

export interface LibraryBackupPayload {
  version: 1;
  exportedAt: string;
  app: 'Stillwave' | 'Analog Afterhours';
  tracks: Array<{
    id: string;
    title: string;
    artist: string;
    album: string;
    fileName: string;
    fileSize: number;
    isFavorite: boolean;
    playCount: number;
    lastPlayedAt: number | null;
  }>;
  playlists: Playlist[];
  settings: AppSettings;
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
    return false;
  }
  try {
    const alreadyPersisted = await navigator.storage.persisted();
    if (alreadyPersisted) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function getStorageUsage(): Promise<StorageUsageInfo> {
  const supported = typeof navigator !== 'undefined' && Boolean(navigator.storage?.estimate);
  if (!supported) {
    return { usedBytes: 0, quotaBytes: 0, persisted: false, supported: false };
  }

  try {
    const [estimate, persisted] = await Promise.all([
      navigator.storage.estimate(),
      navigator.storage.persisted ? navigator.storage.persisted() : Promise.resolve(false),
    ]);
    return {
      usedBytes: estimate.usage ?? 0,
      quotaBytes: estimate.quota ?? 0,
      persisted,
      supported: true,
    };
  } catch {
    return { usedBytes: 0, quotaBytes: 0, persisted: false, supported: false };
  }
}

export async function exportLibraryBackup(): Promise<LibraryBackupPayload> {
  const [tracks, playlists, settings] = await Promise.all([
    db.tracks.toArray(),
    db.playlists.toArray(),
    db.settings.get('singleton'),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'Stillwave',
    tracks: tracks.map((t) => ({
      id: t.id,
      title: t.title,
      artist: t.artist,
      album: t.album,
      fileName: t.fileName,
      fileSize: t.fileSize,
      isFavorite: t.isFavorite,
      playCount: t.playCount,
      lastPlayedAt: t.lastPlayedAt,
    })),
    playlists,
    settings: settings ?? DEFAULT_SETTINGS,
  };
}

export async function restoreLibraryBackup(
  jsonText: string
): Promise<{ restoredPlaylists: number; updatedTracks: number }> {
  const parsed = JSON.parse(jsonText) as Partial<LibraryBackupPayload>;
  if (
    (parsed.app !== 'Stillwave' && parsed.app !== 'Analog Afterhours') ||
    parsed.version !== 1
  ) {
    throw new Error('Invalid backup file format.');
  }

  const existingTracks = await db.tracks.toArray();
  const byId = new Map<string, Track>(existingTracks.map((t) => [t.id, t]));
  const byFileKey = new Map<string, Track>(
    existingTracks.map((t) => [`${t.fileName}::${t.fileSize}`, t])
  );

  const idRemap = new Map<string, string>();
  let updatedTracks = 0;

  if (Array.isArray(parsed.tracks)) {
    for (const bt of parsed.tracks) {
      const matched = byId.get(bt.id) ?? byFileKey.get(`${bt.fileName}::${bt.fileSize}`);
      if (matched) {
        idRemap.set(bt.id, matched.id);
        await db.tracks.update(matched.id, {
          title: bt.title || matched.title,
          artist: bt.artist || matched.artist,
          album: bt.album || matched.album,
          isFavorite: Boolean(bt.isFavorite),
          playCount: Math.max(matched.playCount, bt.playCount ?? 0),
          lastPlayedAt: bt.lastPlayedAt ?? matched.lastPlayedAt,
        });
        updatedTracks++;
      }
    }
  }

  let restoredPlaylists = 0;
  if (Array.isArray(parsed.playlists)) {
    for (const pl of parsed.playlists) {
      const validTrackIds = (pl.trackIds ?? [])
        .map((tid) => idRemap.get(tid) ?? (byId.has(tid) ? tid : null))
        .filter((tid): tid is string => tid !== null);

      await db.playlists.put({
        id: pl.id,
        name: pl.name,
        trackIds: validTrackIds,
        createdAt: pl.createdAt ?? Date.now(),
        updatedAt: Date.now(),
      });
      restoredPlaylists++;
    }
  }

  if (parsed.settings) {
    await db.settings.put({
      ...DEFAULT_SETTINGS,
      ...parsed.settings,
      id: 'singleton',
    });
  }

  return { restoredPlaylists, updatedTracks };
}

export async function clearAllLibraryData(): Promise<void> {
  await db.transaction(
    'rw',
    [db.tracks, db.audioBlobs, db.artworks, db.playlists, db.playbackState],
    async () => {
      await db.tracks.clear();
      await db.audioBlobs.clear();
      await db.artworks.clear();
      await db.playlists.clear();
      await db.playbackState.put(DEFAULT_PLAYBACK_STATE);
    }
  );
}

