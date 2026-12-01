import { create } from 'zustand';
import type {
  AlbumArtworkRecord,
  ArtworkRecord,
  ImportProgress,
  Playlist,
  Track,
} from '../types/music';
import { db } from '../services/database/db';
import { extractAudioMetadata } from '../services/metadata/metadataService';
import {
  extractAmbientPaletteFromBlob,
  getCachedPalette,
  setCachedPalette,
} from '../utils/colorMath';
import { isSupportedAudioFile } from '../utils/fileValidation';
import { requestPersistentStorage } from '../services/storage/storageService';

const artworkObjectUrls = new Map<string, string>();

function revokeArtworkUrl(artworkId: string | null | undefined, expectedUrl?: string): void {
  if (!artworkId) return;
  const existing = artworkObjectUrls.get(artworkId);
  if (existing && (!expectedUrl || existing === expectedUrl)) {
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

function getAlbumKey(album: string, artist: string): string | null {
  if (!album || album === 'Unknown Album') return null;
  return `${album.toLowerCase()}::${(artist || 'Unknown Artist').toLowerCase()}`;
}

function resolveTracksWithPriority(
  rawTracks: Track[],
  artworkMap: Map<string, ArtworkRecord>,
  albumArtworks: Map<string, AlbumArtworkRecord>
): Track[] {
  // Build embedded album lookup from tracks that have embedded artwork
  const embeddedAlbumMap = new Map<string, { artworkId: string; dominantColor: string | null }>();
  for (const t of rawTracks) {
    const embeddedId = t.embeddedArtworkId !== undefined ? t.embeddedArtworkId : t.artworkId;
    const key = getAlbumKey(t.album, t.artist);
    if (key && embeddedId && !embeddedAlbumMap.has(key)) {
      embeddedAlbumMap.set(key, { artworkId: embeddedId, dominantColor: t.dominantColor });
    }
  }

  return rawTracks.map((t) => {
    const albumKey = getAlbumKey(t.album, t.artist);
    const manualTrackId = t.manualArtworkId ?? null;
    const manualAlbum = albumKey ? albumArtworks.get(albumKey) : undefined;
    const embeddedTrackId = t.embeddedArtworkId !== undefined ? t.embeddedArtworkId : t.artworkId;
    const embeddedAlbum = albumKey ? embeddedAlbumMap.get(albumKey) : undefined;

    let resolvedArtId: string | null = null;
    let artworkSource: Track['artworkSource'] = 'placeholder';

    if (manualTrackId && artworkMap.has(manualTrackId)) {
      resolvedArtId = manualTrackId;
      artworkSource = 'manual-track';
    } else if (manualAlbum && artworkMap.has(manualAlbum.artworkId)) {
      resolvedArtId = manualAlbum.artworkId;
      artworkSource = 'manual-album';
    } else if (embeddedTrackId && artworkMap.has(embeddedTrackId)) {
      resolvedArtId = embeddedTrackId;
      artworkSource = 'embedded-track';
    } else if (embeddedAlbum && artworkMap.has(embeddedAlbum.artworkId)) {
      resolvedArtId = embeddedAlbum.artworkId;
      artworkSource = 'embedded-album';
    }

    const artRecord = resolvedArtId ? artworkMap.get(resolvedArtId) : undefined;
    const palette =
      artRecord?.palette ??
      (resolvedArtId ? getCachedPalette(resolvedArtId) : null) ??
      t.ambientPalette ??
      null;

    if (resolvedArtId && palette) {
      setCachedPalette(resolvedArtId, palette);
    }

    return {
      ...t,
      embeddedArtworkId: embeddedTrackId,
      artworkId: resolvedArtId,
      artworkSource,
      artworkUrl: resolvedArtId ? artworkObjectUrls.get(resolvedArtId) : undefined,
      dominantColor: artRecord?.dominantColor ?? t.dominantColor,
      ambientPalette: palette,
    };
  });
}

async function cleanupOrphanArtworks(): Promise<void> {
  const [tracks, albumArts, artworks] = await Promise.all([
    db.tracks.toArray(),
    db.albumArtworks.toArray(),
    db.artworks.toArray(),
  ]);

  const usedIds = new Set<string>();
  for (const t of tracks) {
    if (t.artworkId) usedIds.add(t.artworkId);
    if (t.manualArtworkId) usedIds.add(t.manualArtworkId);
    if (t.embeddedArtworkId) usedIds.add(t.embeddedArtworkId);
  }
  for (const a of albumArts) {
    usedIds.add(a.artworkId);
  }

  const orphans = artworks.filter((a) => !usedIds.has(a.id));
  for (const orphan of orphans) {
    await db.artworks.delete(orphan.id);
    const obsoleteUrl = artworkObjectUrls.get(orphan.id);
    if (obsoleteUrl) {
      // Delay revocation slightly so exit crossfades (300-550ms) finish before revoking
      setTimeout(() => revokeArtworkUrl(orphan.id, obsoleteUrl), 1500);
    }
  }
}

interface LibraryState {
  tracks: Track[];
  playlists: Playlist[];
  isHydrated: boolean;
  isImporting: boolean;
  importProgress: ImportProgress | null;
  pendingArtworkFile: { track: Track; file?: File } | null;
  hydrate: () => Promise<void>;
  importFiles: (files: FileList | File[]) => Promise<ImportProgress>;
  dismissImportProgress: () => void;
  openArtworkCropper: (track: Track, file?: File) => void;
  closeArtworkCropper: () => void;
  assignManualArtwork: (
    trackId: string,
    croppedBlob: Blob,
    scope: 'track' | 'album'
  ) => Promise<void>;
  restoreOriginalArtwork: (trackId: string) => Promise<void>;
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
  pendingArtworkFile: null,

  hydrate: async () => {
    try {
      const [rawTracks, playlists, artworks, albumArtList] = await Promise.all([
        db.tracks.toArray(),
        db.playlists.orderBy('createdAt').reverse().toArray(),
        db.artworks.toArray(),
        db.albumArtworks.toArray(),
      ]);

      const artworkMap = new Map<string, ArtworkRecord>();
      for (const art of artworks) {
        if (!artworkObjectUrls.has(art.id)) {
          artworkObjectUrls.set(art.id, URL.createObjectURL(art.blob));
        }
        // Populate palette once for legacy artworks lacking cached multi-color palette
        if (!art.palette) {
          const { dominantColor, palette } = await extractAmbientPaletteFromBlob(
            art.blob,
            art.id
          );
          art.palette = palette;
          art.dominantColor = art.dominantColor ?? dominantColor;
          db.artworks.update(art.id, { palette, dominantColor: art.dominantColor }).catch(() => {});
        } else {
          setCachedPalette(art.id, art.palette);
        }
        artworkMap.set(art.id, art);
      }

      const albumMap = new Map<string, AlbumArtworkRecord>(
        albumArtList.map((a) => [a.key, a])
      );

      const resolved = resolveTracksWithPriority(rawTracks, artworkMap, albumMap);
      set({ tracks: resolved, playlists, isHydrated: true });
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
    const newlyAddedRaw: Track[] = [];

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
        let embeddedArtworkId: string | null = null;

        if (meta.artworkBlob) {
          embeddedArtworkId = crypto.randomUUID();
          await db.artworks.put({
            id: embeddedArtworkId,
            blob: meta.artworkBlob,
            dominantColor: meta.dominantColor,
            palette: meta.ambientPalette,
          });
          artworkObjectUrls.set(embeddedArtworkId, URL.createObjectURL(meta.artworkBlob));
          if (meta.ambientPalette) {
            setCachedPalette(embeddedArtworkId, meta.ambientPalette);
          }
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
          artworkId: embeddedArtworkId,
          embeddedArtworkId,
          manualArtworkId: null,
          dominantColor: meta.dominantColor,
          ambientPalette: meta.ambientPalette,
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
        newlyAddedRaw.push(trackRecord);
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

    const [allTracks, artworks, albumArts] = await Promise.all([
      db.tracks.toArray(),
      db.artworks.toArray(),
      db.albumArtworks.toArray(),
    ]);
    const artworkMap = new Map(artworks.map((a) => [a.id, a]));
    const albumMap = new Map(albumArts.map((a) => [a.key, a]));
    const resolved = resolveTracksWithPriority(
      [...newlyAddedRaw, ...allTracks.filter((t) => !newlyAddedRaw.some((n) => n.id === t.id))],
      artworkMap,
      albumMap
    );

    set({
      tracks: resolved,
      isImporting: false,
      importProgress: { ...progress, currentFile: '' },
    });

    return progress;
  },

  dismissImportProgress: () => set({ importProgress: null }),

  openArtworkCropper: (track, file) => set({ pendingArtworkFile: { track, file } }),
  closeArtworkCropper: () => set({ pendingArtworkFile: null }),

  assignManualArtwork: async (trackId, croppedBlob, scope) => {
    const target = get().tracks.find((t) => t.id === trackId);
    if (!target) return;

    const newArtworkId = crypto.randomUUID();
    const { dominantColor, palette } = await extractAmbientPaletteFromBlob(
      croppedBlob,
      newArtworkId
    );

    await db.artworks.put({
      id: newArtworkId,
      blob: croppedBlob,
      dominantColor,
      palette,
    });
    artworkObjectUrls.set(newArtworkId, URL.createObjectURL(croppedBlob));
    setCachedPalette(newArtworkId, palette);

    const albumKey = getAlbumKey(target.album, target.artist);

    if (scope === 'album' && albumKey) {
      await db.albumArtworks.put({
        key: albumKey,
        artworkId: newArtworkId,
        dominantColor,
        palette,
      });
      // Ensure target track uses album artwork unless individually overridden later
      await db.tracks.update(trackId, { manualArtworkId: null });
    } else {
      await db.tracks.update(trackId, { manualArtworkId: newArtworkId });
    }

    const [rawTracks, artworks, albumArts] = await Promise.all([
      db.tracks.toArray(),
      db.artworks.toArray(),
      db.albumArtworks.toArray(),
    ]);
    const artworkMap = new Map(artworks.map((a) => [a.id, a]));
    const albumMap = new Map(albumArts.map((a) => [a.key, a]));
    const resolved = resolveTracksWithPriority(rawTracks, artworkMap, albumMap);

    // Preserve display order from current state
    const orderMap = new Map(get().tracks.map((t, i) => [t.id, i]));
    resolved.sort((a, b) => (orderMap.get(a.id) ?? 9999) - (orderMap.get(b.id) ?? 9999));

    set({ tracks: resolved, pendingArtworkFile: null });
    await cleanupOrphanArtworks();
  },

  restoreOriginalArtwork: async (trackId) => {
    const target = get().tracks.find((t) => t.id === trackId);
    if (!target) return;

    const albumKey = getAlbumKey(target.album, target.artist);
    if (target.manualArtworkId) {
      await db.tracks.update(trackId, { manualArtworkId: null });
    } else if (albumKey) {
      await db.albumArtworks.delete(albumKey);
    }

    const [rawTracks, artworks, albumArts] = await Promise.all([
      db.tracks.toArray(),
      db.artworks.toArray(),
      db.albumArtworks.toArray(),
    ]);
    const artworkMap = new Map(artworks.map((a) => [a.id, a]));
    const albumMap = new Map(albumArts.map((a) => [a.key, a]));
    const resolved = resolveTracksWithPriority(rawTracks, artworkMap, albumMap);

    const orderMap = new Map(get().tracks.map((t, i) => [t.id, i]));
    resolved.sort((a, b) => (orderMap.get(a.id) ?? 9999) - (orderMap.get(b.id) ?? 9999));

    set({ tracks: resolved });
    await cleanupOrphanArtworks();
  },

  deleteTrack: async (trackId) => {
    const target = get().tracks.find((t) => t.id === trackId);
    if (!target) return;

    await db.transaction('rw', [db.tracks, db.audioBlobs, db.playlists], async () => {
      await db.tracks.delete(trackId);
      await db.audioBlobs.delete(trackId);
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

    set((state) => ({
      tracks: state.tracks.filter((t) => t.id !== trackId),
      playlists: state.playlists.map((pl) => ({
        ...pl,
        trackIds: pl.trackIds.filter((id) => id !== trackId),
      })),
    }));

    await cleanupOrphanArtworks();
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
    set({ tracks: [], playlists: [], importProgress: null, pendingArtworkFile: null });
  },
}));
