import Dexie, { type EntityTable } from 'dexie';
import type {
  AlbumArtworkRecord,
  AppSettings,
  ArtworkRecord,
  AudioBlobRecord,
  PlaybackStateRecord,
  Playlist,
  Track,
} from '../../types/music';

class AnalogAfterhoursDB extends Dexie {
  tracks!: EntityTable<Track, 'id'>;
  audioBlobs!: EntityTable<AudioBlobRecord, 'id'>;
  artworks!: EntityTable<ArtworkRecord, 'id'>;
  albumArtworks!: EntityTable<AlbumArtworkRecord, 'key'>;
  playlists!: EntityTable<Playlist, 'id'>;
  playbackState!: EntityTable<PlaybackStateRecord, 'id'>;
  settings!: EntityTable<AppSettings, 'id'>;

  constructor() {
    super('AnalogAfterhoursDB');
    this.version(1).stores({
      tracks: 'id, title, artist, album, addedAt, lastPlayedAt, isFavorite, [fileName+fileSize]',
      audioBlobs: 'id',
      artworks: 'id',
      playlists: 'id, name, createdAt, updatedAt',
      playbackState: 'id',
      settings: 'id',
    });
    // Safe additive v2 migration for manual album-level artwork assignments
    this.version(2).stores({
      tracks: 'id, title, artist, album, addedAt, lastPlayedAt, isFavorite, [fileName+fileSize]',
      audioBlobs: 'id',
      artworks: 'id',
      albumArtworks: 'key',
      playlists: 'id, name, createdAt, updatedAt',
      playbackState: 'id',
      settings: 'id',
    });
  }
}

export const db = new AnalogAfterhoursDB();

export const DEFAULT_PLAYBACK_STATE: PlaybackStateRecord = {
  id: 'singleton',
  currentTrackId: null,
  queue: [],
  originalQueue: [],
  shuffle: false,
  repeat: 'off',
  position: 0,
  volume: 1,
  playbackRate: 1,
};

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'singleton',
  theme: 'light',
  themeDefaultMigrated: true,
  cloudStudioMigrated: true,
  reducedMotion: false,
  dynamicBackground: true,
  ambientIntensity: 'subtle',
  visualizerEnabled: true,
  visualizerMode: 'smooth',
  vinylPresentation: false,
  songsViewMode: 'list',
};
