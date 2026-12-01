import { create } from 'zustand';
import type { ImportProgress, Playlist, Track } from '../types/music';
import { db } from '../services/database/db';
import { extractAudioMetadata } from '../services/metadata/metadataService';
import { extractDominantColorFromBlob } from '../utils/colorMath';
import { isSupportedAudioFile } from '../utils/fileValidation';
import { requestPersistentStorage } from '../services/storage/storageService';

const artworkObjectUrls = new Map<string, string>();

function revokeArtworkUrl(artworkId: string | null): void {
  if (!artworkId) return;
  const existing = artworkObjectUrls.get(artworkId);
  if (existing) {
    URL.revokeObjectURL(existing);
    artworkObjectUrls.delete(artworkId);
  }
}

export function revokeAllArtworkUrls(): void {
  for (const url of artworkObjectUrls.values()) {
    URL.revokeObjectURL(url);
  }
  artworkObjectUrls.clear();
}

interface LibraryState {
  tracks: Track[];
  playlists: Playlist[];
  isHydrated: boolean;
  isImporting: boolean;
  importProgress: ImportProgress | null;
  hydrate: () => Promise<void>;
  importFiles: (files: FileList | File[]) => Promise<ImportProgress>;
  dismissImportProgress: () => void;
  setTrackArtwork: (trackId: string, imageBlob: Blob) => Promise<void>;
  deleteTrack: (trackId: string) => Promise<void>;
  toggleFavorite: (trackId: string) => Promise<void>;
  recordPlay: (trackId: string) => Promise<void>;
  createPlaylist: (name: string, initialTrackIds?: string[]) => Promise<Playlist>;
  renamePlaylist: (playlistId: string, name: string) => Promise<void>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  resetLibraryState: () => void;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  tracks: [],
  playlists: [],
  isHydrated: false,
  isImporting: false,
  importProgress: null,

  hydrate: async () => {
    try {
      const [rawTracks, playlists, artworks] = await Promise.all([
        db.tracks.toArray(),
        db.playlists.orderBy('createdAt').reverse().toArray(),
        db.artworks.toArray(),
      ]);

      for (const art of artworks) {
        if (!artworkObjectUrls.has(art.id)) {
          artworkObjectUrls.set(art.id, URL.createObjectURL(art.blob));
        }
      }

      // Share album artwork across tracks of the same named album if one lacks artwork
      const albumArtMap = new Map<string, { artworkId: string; dominantColor: string | null }>();
      for (const t of rawTracks) {
        if (t.artworkId && t.album && t.album !== 'Unknown Album') {
          const key = `${t.album.toLowerCase()}::${t.artist.toLowerCase()}`;
          if (!albumArtMap.has(key)) {
            albumArtMap.set(key, { artworkId: t.artworkId, dominantColor: t.dominantColor });
          }
        }
      }

      const tracks: Track[] = rawTracks.map((t) => {
        let effectiveArtId = t.artworkId;
        let effectiveColor = t.dominantColor;
        if (!effectiveArtId && t.album && t.album !== 'Unknown Album') {
          const shared = albumArtMap.get(`${t.album.toLowerCase()}::${t.artist.toLowerCase()}`);
          if (shared) {
            effectiveArtId = shared.artworkId;
            effectiveColor = effectiveColor ?? shared.dominantColor;
          }
        }
        return {
          ...t,
          artworkId: effectiveArtId,
          dominantColor: effectiveColor,
          artworkUrl: effectiveArtId ? artworkObjectUrls.get(effectiveArtId) : undefined,
        };
      });

      set({ tracks, playlists, isHydrated: true });
    } catch {
      set({ isHydrated: true });
    }
  },

  importFiles: async (fileInput) => {
    const files = Array.from(fileInput);
    const progress: ImportProgress = {
      total: files.length,
      completed: 0,
      currentFile: '',
      errors: [],
      skippedDuplicates: 0,
    };

    if (files.length === 0) return progress;

    set({ isImporting: true, importProgress: { ...progress } });
    await requestPersistentStorage();

    const existingTracks = get().tracks;
    const existingKeys = new Set(existingTracks.map((t) => `${t.fileName}::${t.fileSize}`));
    const albumArtworkLookup = new Map<string, { artworkId: string; dominantColor: string | null }>();
    for (const t of existingTracks) {
      if (t.artworkId && t.album && t.album !== 'Unknown Album') {
        albumArtworkLookup.set(`${t.album.toLowerCase()}::${t.artist.toLowerCase()}`, {
          artworkId: t.artworkId,
          dominantColor: t.dominantColor,
        });
      }
    }

    const newlyAddedTracks: Track[] = [];

    for (const file of files) {
      progress.currentFile = file.name;
      set({ importProgress: { ...progress } });

      const key = `${file.name}::${file.size}`;
      if (existingKeys.has(key)) {
        progress.skippedDuplicates++;
        progress.completed++;
        set({ importProgress: { ...progress } });
        continue;
      }

      const check = isSupportedAudioFile(file);
      if (!check.supported) {
        progress.errors.push({
          fileName: file.name,
          reason: check.reason ?? 'Unsupported audio format.',
        });
        progress.completed++;
        set({ importProgress: { ...progress } });
        continue;
      }

      try {
        const meta = await extractAudioMetadata(file);
        const trackId = crypto.randomUUID();
        let artworkId: string | null = null;
        let artworkUrl: string | undefined;
        let dominantColor = meta.dominantColor;

        const albumKey =
          meta.album && meta.album !== 'Unknown Album'
            ? `${meta.album.toLowerCase()}::${meta.artist.toLowerCase()}`
            : null;

        if (meta.artworkBlob) {
          artworkId = crypto.randomUUID();
          await db.artworks.put({
            id: artworkId,
            blob: meta.artworkBlob,
            dominantColor: meta.dominantColor,
          });
          artworkUrl = URL.createObjectURL(meta.artworkBlob);
          artworkObjectUrls.set(artworkId, artworkUrl);
          if (albumKey && !albumArtworkLookup.has(albumKey)) {
            albumArtworkLookup.set(albumKey, { artworkId, dominantColor: meta.dominantColor });
          }
        } else if (albumKey && albumArtworkLookup.has(albumKey)) {
          const shared = albumArtworkLookup.get(albumKey)!;
          artworkId = shared.artworkId;
          dominantColor = shared.dominantColor;
          artworkUrl = artworkObjectUrls.get(artworkId);
        }

        const trackRecord: Track = {
          id: trackId,
          title: meta.title,
          artist: meta.artist,
          album: meta.album,
          duration: meta.duration,
          mimeType: check.mimeType,
          fileSize: file.size,
          fileName: file.name,
          artworkId,
          dominantColor,
          isFavorite: false,
          addedAt: Date.now(),
          lastPlayedAt: null,
          playCount: 0,
        };

        await db.transaction('rw', [db.tracks, db.audioBlobs], async () => {
          await db.audioBlobs.put({ id: trackId, blob: file });
          await db.tracks.put(trackRecord);
        });

        existingKeys.add(key);
        newlyAddedTracks.push({ ...trackRecord, artworkUrl });
      } catch (err) {
        const reason =
          err instanceof DOMException && err.name === 'QuotaExceededError'
            ? 'Device storage quota exceeded.'
            : 'Failed to store audio file in local database.';
        progress.errors.push({ fileName: file.name, reason });
      }

      progress.completed++;
      set({ importProgress: { ...progress } });
    }

    set((state) => ({
      tracks: [...newlyAddedTracks, ...state.tracks],
      isImporting: false,
      importProgress: { ...progress, currentFile: '' },
    }));

    return progress;
  },

  dismissImportProgress: () => set({ importProgress: null }),

  setTrackArtwork: async (trackId, imageBlob) => {
    const target = get().tracks.find((t) => t.id === trackId);
    if (!target) return;

    const newArtworkId = crypto.randomUUID();
    const dominantColor = await extractDominantColorFromBlob(imageBlob);
    await db.artworks.put({
      id: newArtworkId,
      blob: imageBlob,
      dominantColor,
    });

    const newUrl = URL.createObjectURL(imageBlob);
    artworkObjectUrls.set(newArtworkId, newUrl);

    const sameAlbum = (t: Track) =>
      t.id === trackId ||
      (target.album &&
        target.album !== 'Unknown Album' &&
        t.album.toLowerCase() === target.album.toLowerCase() &&
        t.artist.toLowerCase() === target.artist.toLowerCase());

    const affected = get().tracks.filter(sameAlbum);
    await db.transaction('rw', db.tracks, async () => {
      for (const t of affected) {
        await db.tracks.update(t.id, { artworkId: newArtworkId, dominantColor });
      }
    });

    set((state) => ({
      tracks: state.tracks.map((t) =>
        sameAlbum(t)
          ? { ...t, artworkId: newArtworkId, artworkUrl: newUrl, dominantColor }
          : t
      ),
    }));
  },

  deleteTrack: async (trackId) => {
    const currentTracks = get().tracks;
    const target = currentTracks.find((t) => t.id === trackId);
    if (!target) return;

    const artworkStillUsed =
      target.artworkId !== null &&
      currentTracks.some((t) => t.id !== trackId && t.artworkId === target.artworkId);

    await db.transaction('rw', [db.tracks, db.audioBlobs, db.artworks, db.playlists], async () => {
      await db.tracks.delete(trackId);
      await db.audioBlobs.delete(trackId);
      if (target.artworkId && !artworkStillUsed) {
        await db.artworks.delete(target.artworkId);
      }
      const allPlaylists = await db.playlists.toArray();
      for (const pl of allPlaylists) {
        if (pl.trackIds.includes(trackId)) {
          await db.playlists.update(pl.id, {
            trackIds: pl.trackIds.filter((id) => id !== trackId),
            updatedAt: Date.now(),
          });
        }
      }
    });

    if (!artworkStillUsed) {
      revokeArtworkUrl(target.artworkId);
    }

    set((state) => ({
      tracks: state.tracks.filter((t) => t.id !== trackId),
      playlists: state.playlists.map((pl) => ({
        ...pl,
        trackIds: pl.trackIds.filter((id) => id !== trackId),
      })),
    }));
  },

  toggleFavorite: async (trackId) => {
    const track = get().tracks.find((t) => t.id === trackId);
    if (!track) return;
    const nextFav = !track.isFavorite;

    set((state) => ({
      tracks: state.tracks.map((t) =>
        t.id === trackId ? { ...t, isFavorite: nextFav } : t
      ),
    }));

    await db.tracks.update(trackId, { isFavorite: nextFav });
  },

  recordPlay: async (trackId) => {
    const track = get().tracks.find((t) => t.id === trackId);
    if (!track) return;
    const now = Date.now();
    const nextCount = track.playCount + 1;

    set((state) => ({
      tracks: state.tracks.map((t) =>
        t.id === trackId ? { ...t, lastPlayedAt: now, playCount: nextCount } : t
      ),
    }));

    await db.tracks.update(trackId, { lastPlayedAt: now, playCount: nextCount });
  },

  createPlaylist: async (name, initialTrackIds = []) => {
    const now = Date.now();
    const playlist: Playlist = {
      id: crypto.randomUUID(),
      name: name.trim() || 'Untitled Playlist',
      trackIds: initialTrackIds,
      createdAt: now,
      updatedAt: now,
    };

    await db.playlists.put(playlist);
    set((state) => ({ playlists: [playlist, ...state.playlists] }));
    return playlist;
  },

  renamePlaylist: async (playlistId, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const updatedAt = Date.now();
    await db.playlists.update(playlistId, { name: trimmed, updatedAt });
    set((state) => ({
      playlists: state.playlists.map((pl) =>
        pl.id === playlistId ? { ...pl, name: trimmed, updatedAt } : pl
      ),
    }));
  },

  deletePlaylist: async (playlistId) => {
    await db.playlists.delete(playlistId);
    set((state) => ({
      playlists: state.playlists.filter((pl) => pl.id !== playlistId),
    }));
  },

  addTrackToPlaylist: async (playlistId, trackId) => {
    const pl = get().playlists.find((p) => p.id === playlistId);
    if (!pl || pl.trackIds.includes(trackId)) return;
    const nextTrackIds = [...pl.trackIds, trackId];
    const updatedAt = Date.now();

    await db.playlists.update(playlistId, { trackIds: nextTrackIds, updatedAt });
    set((state) => ({
      playlists: state.playlists.map((p) =>
        p.id === playlistId ? { ...p, trackIds: nextTrackIds, updatedAt } : p
      ),
    }));
  },

  removeTrackFromPlaylist: async (playlistId, trackId) => {
    const pl = get().playlists.find((p) => p.id === playlistId);
    if (!pl) return;
    const nextTrackIds = pl.trackIds.filter((id) => id !== trackId);
    const updatedAt = Date.now();

    await db.playlists.update(playlistId, { trackIds: nextTrackIds, updatedAt });
    set((state) => ({
      playlists: state.playlists.map((p) =>
        p.id === playlistId ? { ...p, trackIds: nextTrackIds, updatedAt } : p
      ),
    }));
  },

  resetLibraryState: () => {
    revokeAllArtworkUrls();
    set({ tracks: [], playlists: [], importProgress: null });
  },
}));
