export type RepeatMode = 'off' | 'all' | 'one';

export type SortField = 'title' | 'artist' | 'album' | 'addedAt';
export type SortOrder = 'asc' | 'desc';
export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type SongsViewMode = 'list' | 'curved';

export type ScreenRoute =
  | { tab: 'home' }
  | { tab: 'songs' }
  | { tab: 'playlists'; playlistId?: string }
  | { tab: 'albums'; albumKey?: string }
  | { tab: 'artists'; artistName?: string }
  | { tab: 'settings' };

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  mimeType: string;
  fileSize: number;
  fileName: string;
  artworkId: string | null;
  artworkUrl?: string;
  dominantColor: string | null;
  isFavorite: boolean;
  addedAt: number;
  lastPlayedAt: number | null;
  playCount: number;
}

export interface AudioBlobRecord {
  id: string;
  blob: Blob;
}

export interface ArtworkRecord {
  id: string;
  blob: Blob;
  dominantColor: string | null;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface PlaybackStateRecord {
  id: 'singleton';
  currentTrackId: string | null;
  queue: string[];
  originalQueue: string[];
  shuffle: boolean;
  repeat: RepeatMode;
  position: number;
  volume: number;
  playbackRate: number;
}

export interface AppSettings {
  id: 'singleton';
  theme: ThemeMode;
  themeDefaultMigrated?: boolean;
  cloudStudioMigrated?: boolean;
  reducedMotion: boolean;
  dynamicBackground: boolean;
  visualizerEnabled: boolean;
  vinylPresentation: boolean;
  songsViewMode: SongsViewMode;
}

export interface ImportProgress {
  total: number;
  completed: number;
  currentFile: string;
  errors: Array<{ fileName: string; reason: string }>;
  skippedDuplicates: number;
}

export interface StorageUsageInfo {
  usedBytes: number;
  quotaBytes: number;
  persisted: boolean;
  supported: boolean;
}

export interface AlbumSummary {
  key: string;
  title: string;
  artist: string;
  artworkUrl?: string;
  trackIds: string[];
}

export interface ArtistSummary {
  name: string;
  trackIds: string[];
  albumCount: number;
  artworkUrl?: string;
}
