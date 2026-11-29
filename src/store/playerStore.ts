import { create } from 'zustand';
import type { PlaybackStateRecord, RepeatMode } from '../types/music';
import { db, DEFAULT_PLAYBACK_STATE } from '../services/database/db';
import { audioEngine } from '../services/audio/audioEngine';
import {
  registerMediaSessionHandlers,
  updateMediaSessionMetadata,
  updateMediaSessionPlaybackState,
  updateMediaSessionPosition,
} from '../services/media-session/mediaSessionService';
import { useLibraryStore } from './libraryStore';

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

let lastPositionPersistAt = 0;
let sleepTimerInterval: number | null = null;
let initialized = false;

interface PlayerState {
  currentTrackId: string | null;
  queue: string[];
  originalQueue: string[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  playbackRate: number;
  isNowPlayingOpen: boolean;
  isQueueOpen: boolean;
  error: string | null;
  sleepTimerEndsAt: number | null;
  sleepTimerRemainingSec: number | null;

  initPlayer: () => Promise<void>;
  playTrack: (trackId: string, queueIds?: string[]) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  nextTrack: (fromEnded?: boolean) => Promise<void>;
  previousTrack: () => Promise<void>;
  seek: (seconds: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (volume: number) => void;
  setPlaybackRate: (rate: number) => void;
  addToQueue: (trackId: string) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;
  removeDeletedTrack: (trackId: string) => void;
  setNowPlayingOpen: (open: boolean) => void;
  setQueueOpen: (open: boolean) => void;
  setSleepTimer: (minutes: number | null) => void;
  clearError: () => void;
}

function persistPlaybackState(state: PlayerState): void {
  const record: PlaybackStateRecord = {
    id: 'singleton',
    currentTrackId: state.currentTrackId,
    queue: state.queue,
    originalQueue: state.originalQueue,
    shuffle: state.shuffle,
    repeat: state.repeat,
    position: state.currentTime,
    volume: state.volume,
    playbackRate: state.playbackRate,
  };
  db.playbackState.put(record).catch(() => { });
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrackId: null,
  queue: [],
  originalQueue: [],
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  shuffle: false,
  repeat: 'off',
  volume: 1,
  playbackRate: 1,
  isNowPlayingOpen: false,
  isQueueOpen: false,
  error: null,
  sleepTimerEndsAt: null,
  sleepTimerRemainingSec: null,

  initPlayer: async () => {
    if (initialized) return;
    initialized = true;

    audioEngine.setCallbacks({
      onTimeUpdate: (time) => {
        set({ currentTime: time });
        const now = Date.now();
        if (now - lastPositionPersistAt > 2000) {
          lastPositionPersistAt = now;
          persistPlaybackState(get());
          const st = get();
          updateMediaSessionPosition(st.duration, time, st.playbackRate);
        }
      },
      onDurationChange: (duration) => {
        set({ duration });
      },
      onPlayStateChange: (isPlaying) => {
        set({ isPlaying });
        updateMediaSessionPlaybackState(isPlaying);
      },
      onEnded: () => {
        void get().nextTrack(true);
      },
      onError: (message) => {
        set({ error: message, isPlaying: false });
      },
    });

    registerMediaSessionHandlers({
      onPlay: () => {
        if (!get().isPlaying) void get().togglePlayPause();
      },
      onPause: () => {
        if (get().isPlaying) void get().togglePlayPause();
      },
      onPrevious: () => void get().previousTrack(),
      onNext: () => void get().nextTrack(false),
      onSeekTo: (t) => get().seek(t),
    });

    try {
      const saved = await db.playbackState.get('singleton');
      const stateToLoad = saved ?? DEFAULT_PLAYBACK_STATE;
      audioEngine.setVolume(stateToLoad.volume);
      audioEngine.setPlaybackRate(stateToLoad.playbackRate);

      const tracks = useLibraryStore.getState().tracks;
      const trackIds = new Set(tracks.map((t) => t.id));
      const validQueue = stateToLoad.queue.filter((id) => trackIds.has(id));
      const validCurrent =
        stateToLoad.currentTrackId && trackIds.has(stateToLoad.currentTrackId)
          ? stateToLoad.currentTrackId
          : null;

      set({
        currentTrackId: validCurrent,
        queue: validQueue,
        originalQueue: stateToLoad.originalQueue.filter((id) => trackIds.has(id)),
        shuffle: stateToLoad.shuffle,
        repeat: stateToLoad.repeat,
        currentTime: validCurrent ? stateToLoad.position : 0,
        volume: stateToLoad.volume,
        playbackRate: stateToLoad.playbackRate,
      });

      if (validCurrent) {
        const audioRecord = await db.audioBlobs.get(validCurrent);
        const track = tracks.find((t) => t.id === validCurrent) ?? null;
        if (audioRecord && track) {
          audioEngine.loadBlob(audioRecord.blob, stateToLoad.position);
          set({ duration: track.duration });
          updateMediaSessionMetadata(track);
        }
      }
    } catch {
      // Non-fatal hydration fallback
    }
  },

  playTrack: async (trackId, queueIds) => {
    const library = useLibraryStore.getState();
    const track = library.tracks.find((t) => t.id === trackId);
    if (!track) return;

    const baseQueue =
      queueIds && queueIds.length > 0
        ? queueIds
        : get().queue.includes(trackId)
          ? get().queue
          : library.tracks.map((t) => t.id);

    let nextQueue = [...baseQueue];
    if (get().shuffle) {
      const rest = shuffleArray(baseQueue.filter((id) => id !== trackId));
      nextQueue = [trackId, ...rest];
    }

    try {
      const audioRecord = await db.audioBlobs.get(trackId);
      if (!audioRecord) {
        set({ error: 'Audio data missing from local storage.' });
        return;
      }

      set({
        currentTrackId: trackId,
        queue: nextQueue,
        originalQueue: [...baseQueue],
        currentTime: 0,
        duration: track.duration,
        error: null,
      });

      audioEngine.loadBlob(audioRecord.blob, 0);
      audioEngine.setVolume(get().volume);
      audioEngine.setPlaybackRate(get().playbackRate);
      await audioEngine.play();

      updateMediaSessionMetadata(track);
      void library.recordPlay(trackId);
      persistPlaybackState(get());
    } catch {
      set({ error: 'Playback could not start. Tap play again to resume.' });
    }
  },

  togglePlayPause: async () => {
    const { currentTrackId, isPlaying, queue } = get();
    if (!currentTrackId) {
      const firstId = queue[0] ?? useLibraryStore.getState().tracks[0]?.id;
      if (firstId) {
        await get().playTrack(firstId);
      }
      return;
    }

    if (isPlaying) {
      audioEngine.pause();
      persistPlaybackState(get());
    } else {
      try {
        await audioEngine.play();
        set({ error: null });
      } catch {
        set({ error: 'Playback blocked by browser. Tap play to retry.' });
      }
    }
  },

  nextTrack: async (fromEnded = false) => {
    const { queue, currentTrackId, repeat } = get();
    if (queue.length === 0) return;

    if (fromEnded && repeat === 'one' && currentTrackId) {
      audioEngine.seek(0);
      await audioEngine.play().catch(() => { });
      return;
    }

    const idx = currentTrackId ? queue.indexOf(currentTrackId) : -1;
    let nextIdx = idx + 1;

    if (nextIdx >= queue.length) {
      if (repeat === 'all' || !fromEnded) {
        nextIdx = 0;
      } else {
        audioEngine.pause();
        audioEngine.seek(0);
        set({ isPlaying: false, currentTime: 0 });
        persistPlaybackState(get());
        return;
      }
    }

    const nextId = queue[nextIdx];
    if (nextId) {
      await get().playTrack(nextId, get().originalQueue.length > 0 ? get().originalQueue : queue);
    }
  },

  previousTrack: async () => {
    const { queue, currentTrackId, currentTime } = get();
    if (queue.length === 0) return;

    if (currentTime > 3) {
      audioEngine.seek(0);
      return;
    }

    const idx = currentTrackId ? queue.indexOf(currentTrackId) : 0;
    const prevIdx = idx <= 0 ? queue.length - 1 : idx - 1;
    const prevId = queue[prevIdx];
    if (prevId) {
      await get().playTrack(prevId, get().originalQueue.length > 0 ? get().originalQueue : queue);
    }
  },

  seek: (seconds) => {
    audioEngine.seek(seconds);
    persistPlaybackState(get());
  },

  toggleShuffle: () => {
    const { shuffle, currentTrackId, originalQueue, queue } = get();
    const nextShuffle = !shuffle;
    const source = originalQueue.length > 0 ? originalQueue : queue;

    if (nextShuffle) {
      const rest = shuffleArray(source.filter((id) => id !== currentTrackId));
      const nextQueue = currentTrackId ? [currentTrackId, ...rest] : rest;
      set({ shuffle: true, queue: nextQueue, originalQueue: source });
    } else {
      set({ shuffle: false, queue: source });
    }
    persistPlaybackState(get());
  },

  cycleRepeat: () => {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    const current = get().repeat;
    const next = order[(order.indexOf(current) + 1) % order.length];
    set({ repeat: next });
    persistPlaybackState(get());
  },

  setVolume: (volume) => {
    const clamped = Math.min(1, Math.max(0, volume));
    audioEngine.setVolume(clamped);
    set({ volume: clamped });
    persistPlaybackState(get());
  },

  setPlaybackRate: (rate) => {
    const clamped = Math.min(2, Math.max(0.5, rate));
    audioEngine.setPlaybackRate(clamped);
    set({ playbackRate: clamped });
    persistPlaybackState(get());
  },

  addToQueue: (trackId) => {
    const { queue, originalQueue, currentTrackId } = get();
    if (!currentTrackId) {
      void get().playTrack(trackId, [trackId]);
      return;
    }
    if (queue.includes(trackId)) return;
    set({
      queue: [...queue, trackId],
      originalQueue: [...originalQueue, trackId],
    });
    persistPlaybackState(get());
  },

  removeFromQueue: (index) => {
    const { queue, currentTrackId } = get();
    const targetId = queue[index];
    if (!targetId || targetId === currentTrackId) return;
    const nextQueue = queue.filter((_, i) => i !== index);
    set({
      queue: nextQueue,
      originalQueue: get().originalQueue.filter((id) => id !== targetId),
    });
    persistPlaybackState(get());
  },

  reorderQueue: (fromIndex, toIndex) => {
    const { queue } = get();
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= queue.length ||
      toIndex >= queue.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const next = [...queue];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    set({ queue: next });
    persistPlaybackState(get());
  },

  clearQueue: () => {
    const { currentTrackId } = get();
    const nextQueue = currentTrackId ? [currentTrackId] : [];
    set({ queue: nextQueue, originalQueue: nextQueue });
    persistPlaybackState(get());
  },

  removeDeletedTrack: (trackId) => {
    const { currentTrackId, queue, originalQueue } = get();
    const nextQueue = queue.filter((id) => id !== trackId);
    const nextOriginal = originalQueue.filter((id) => id !== trackId);

    if (currentTrackId === trackId) {
      audioEngine.clearSource();
      updateMediaSessionMetadata(null);
      set({
        currentTrackId: null,
        isPlaying: false,
        currentTime: 0,
        duration: 0,
        queue: nextQueue,
        originalQueue: nextOriginal,
      });
    } else {
      set({ queue: nextQueue, originalQueue: nextOriginal });
    }
    persistPlaybackState(get());
  },

  setNowPlayingOpen: (open) => set({ isNowPlayingOpen: open }),
  setQueueOpen: (open) => set({ isQueueOpen: open }),

  setSleepTimer: (minutes) => {
    if (sleepTimerInterval !== null) {
      window.clearInterval(sleepTimerInterval);
      sleepTimerInterval = null;
    }

    if (!minutes || minutes <= 0) {
      set({ sleepTimerEndsAt: null, sleepTimerRemainingSec: null });
      return;
    }

    const endsAt = Date.now() + minutes * 60 * 1000;
    set({ sleepTimerEndsAt: endsAt, sleepTimerRemainingSec: minutes * 60 });

    sleepTimerInterval = window.setInterval(() => {
      const remainingMs = endsAt - Date.now();
      if (remainingMs <= 0) {
        if (sleepTimerInterval !== null) {
          window.clearInterval(sleepTimerInterval);
          sleepTimerInterval = null;
        }
        audioEngine.pause();
        set({
          sleepTimerEndsAt: null,
          sleepTimerRemainingSec: null,
          isPlaying: false,
        });
        persistPlaybackState(get());
      } else {
        set({ sleepTimerRemainingSec: Math.ceil(remainingMs / 1000) });
      }
    }, 1000);
  },

  clearError: () => set({ error: null }),
}));

