export type RepeatMode = 'off' | 'all' | 'one';

export type SortField = 'title' | 'artist' | 'album' | 'addedAt';
export type SortOrder = 'asc' | 'desc';
export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type SongsViewMode = 'list' | 'curved';
export type AmbientIntensity = 'subtle' | 'balanced' | 'strong';
export type VisualizerMode = 'smooth' | 'responsive';

export type ScreenRoute =
  | { tab: 'home' }
  | { tab: 'songs' }
  | { tab: 'playlists'; playlistId?: string }
  | { tab: 'albums'; albumKey?: string }
  | { tab: 'artists'; artistName?: string }
  | { tab: 'settings' };

export interface AmbientPalette {
  primaryRgb: string;
  secondaryRgb: string;
  accentRgb: string;
}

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
  manualArtworkId?: string | null;
  embeddedArtworkId?: string | null;
  artworkSource?: 'manual-track' | 'manual-album' | 'embedded-track' | 'embedded-album' | 'placeholder';
  artworkUrl?: string;
  dominantColor: string | null;
  ambientPalette?: AmbientPalette | null;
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
  palette?: AmbientPalette | null;
}

export interface AlbumArtworkRecord {
  key: string;
  artworkId: string;
  dominantColor: string | null;
  palette?: AmbientPalette | null;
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
  ambientIntensity: AmbientIntensity;
  visualizerEnabled: boolean;
  visualizerMode: VisualizerMode;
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
