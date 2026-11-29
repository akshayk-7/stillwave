import type { Track } from '../../types/music';

interface MediaSessionHandlers {
  onPlay: () => void;
  onPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeekTo: (time: number) => void;
}

export function isMediaSessionSupported(): boolean {
  return typeof navigator !== 'undefined' && 'mediaSession' in navigator;
}

export function registerMediaSessionHandlers(handlers: MediaSessionHandlers): void {
  if (!isMediaSessionSupported()) return;

  const ms = navigator.mediaSession;
  const safeSet = (action: MediaSessionAction, fn: MediaSessionActionHandler | null) => {
    try {
      ms.setActionHandler(action, fn);
    } catch {
      // Action not supported on this browser/platform
    }
  };

  safeSet('play', handlers.onPlay);
  safeSet('pause', handlers.onPause);
  safeSet('previoustrack', handlers.onPrevious);
  safeSet('nexttrack', handlers.onNext);
  safeSet('seekto', (details) => {
    if (typeof details.seekTime === 'number') {
      handlers.onSeekTo(details.seekTime);
    }
  });
}

export function updateMediaSessionMetadata(track: Track | null): void {
  if (!isMediaSessionSupported()) return;
  if (!track) {
    navigator.mediaSession.metadata = null;
    return;
  }

  const artwork: MediaImage[] = track.artworkUrl
    ? [{ src: track.artworkUrl, sizes: '512x512', type: 'image/png' }]
    : [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }];

  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title,
    artist: track.artist,
    album: track.album,
    artwork,
  });
}

export function updateMediaSessionPlaybackState(isPlaying: boolean): void {
  if (!isMediaSessionSupported()) return;
  navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
}

export function updateMediaSessionPosition(
  duration: number,
  position: number,
  playbackRate: number
): void {
  if (!isMediaSessionSupported() || !navigator.mediaSession.setPositionState) return;
  if (!Number.isFinite(duration) || duration <= 0) return;

  try {
    navigator.mediaSession.setPositionState({
      duration,
      position: Math.min(Math.max(0, position), duration),
      playbackRate,
    });
  } catch {
    // Ignore invalid position state on transitional loads
  }
}

