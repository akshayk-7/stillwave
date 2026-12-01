import {
  ChevronDown,
  ChevronUp,
  Clock,
  Disc3,
  Heart,
  ImagePlus,
  ListMusic,
  ListPlus,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import type { AmbientIntensity } from '../../types/music';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { useSettingsStore } from '../../store/settingsStore';
import { buildAmbientBackgroundGradient } from '../../utils/colorMath';
import { formatDuration } from '../../utils/formatTime';
import { AudioVisualizer } from '../visualizer/AudioVisualizer';
import { CircularProgressArtwork } from './CircularProgressArtwork';

function NowPlayingTimestamps() {
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  return (
    <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)] tabular-nums">
      <span>{formatDuration(currentTime)}</span>
      <span>{formatDuration(duration)}</span>
    </div>
  );
}

export function NowPlayingModal() {
  const isNowPlayingOpen = usePlayerStore((s) => s.isNowPlayingOpen);
  const setNowPlayingOpen = usePlayerStore((s) => s.setNowPlayingOpen);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const queue = usePlayerStore((s) => s.queue);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const volume = usePlayerStore((s) => s.volume);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const error = usePlayerStore((s) => s.error);
  const sleepTimerRemainingSec = usePlayerStore((s) => s.sleepTimerRemainingSec);

  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const previousTrack = usePlayerStore((s) => s.previousTrack);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const setPlaybackRate = usePlayerStore((s) => s.setPlaybackRate);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);
  const clearError = usePlayerStore((s) => s.clearError);

  const tracks = useLibraryStore((s) => s.tracks);
  const playlists = useLibraryStore((s) => s.playlists);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const addTrackToPlaylist = useLibraryStore((s) => s.addTrackToPlaylist);
  const openArtworkCropper = useLibraryStore((s) => s.openArtworkCropper);
  const restoreOriginalArtwork = useLibraryStore((s) => s.restoreOriginalArtwork);

  const resolvedTheme = useSettingsStore((s) => s.resolvedTheme);
  const dynamicBackground = useSettingsStore((s) => s.dynamicBackground);
  const ambientIntensity = useSettingsStore((s) => s.ambientIntensity);
  const vinylPresentation = useSettingsStore((s) => s.vinylPresentation);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const reducedMotion = useReducedMotionPref();

  const [utilitySheetTrackKey, setUtilitySheetTrackKey] = useState<string | null>(null);

  const track = tracks.find((t) => t.id === currentTrackId);
  const currentSheetKey = isNowPlayingOpen && track ? track.id : null;
  const showUtilitySheet =
    utilitySheetTrackKey !== null && utilitySheetTrackKey === currentSheetKey;

  const targetGradient =
    dynamicBackground && track
      ? buildAmbientBackgroundGradient(track.ambientPalette, resolvedTheme, ambientIntensity)
      : 'none';

  if (!track) return null;

  const currentIdx = queue.indexOf(track.id);
  const upNextId = currentIdx >= 0 && currentIdx + 1 < queue.length ? queue[currentIdx + 1] : null;
  const upNextTrack = upNextId ? tracks.find((t) => t.id === upNextId) : null;
  const upcomingCount = Math.max(0, queue.length - (currentIdx + 1));

  const isManualArt =
    track.artworkSource === 'manual-track' || track.artworkSource === 'manual-album';

  return (
    <AnimatePresence>
      {isNowPlayingOpen && (
        <motion.div
          initial={reducedMotion ? false : { y: '100%', opacity: 0.7 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reducedMotion ? undefined : { y: '100%', opacity: 0.7 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[var(--z-modal)] bg-[var(--bg-main)] flex flex-col overflow-y-auto pt-[var(--safe-top)] pb-[var(--safe-bottom)]"
          role="dialog"
          aria-modal="true"
          aria-label="Now Playing"
        >
          {/* Crossfading Ambient Artwork Backdrop (550ms ease-out) */}
          <AnimatePresence>
            {dynamicBackground && (
              <motion.div
                key={`${track.id}-${resolvedTheme}-${ambientIntensity}-${track.artworkId ?? 'none'}`}
                aria-hidden="true"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                className="pointer-events-none fixed inset-0"
                style={{ backgroundImage: targetGradient }}
              />
            )}
          </AnimatePresence>

          <div className="relative z-10 w-full flex-1 flex flex-col justify-between py-3">
            {/* Top Bar */}
            <header className="w-full max-w-2xl mx-auto px-5 flex items-center justify-between h-12">
              <button
                type="button"
                onClick={() => setNowPlayingOpen(false)}
                aria-label="Minimize Now Playing"
                className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <ChevronDown size={22} />
              </button>

              <div className="text-center">
                <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[var(--text-primary)]">
                  Now Playing
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] flex items-center justify-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
                  <span>Offline Library</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setUtilitySheetTrackKey((k) =>
                    k === currentSheetKey ? null : currentSheetKey
                  )
                }
                aria-label="Playback options"
                className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <MoreHorizontal size={20} />
              </button>
            </header>

            {error && (
              <div className="w-full max-w-lg mx-auto px-5 my-1">
                <div className="px-3.5 py-2 rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--danger)]/50 flex items-center justify-between gap-2 text-[12px] text-[var(--danger)]">
                  <span>{error}</span>
                  <button type="button" onClick={clearError} className="underline">
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Central Circular Album Artwork */}
            <div className="flex flex-col items-center justify-center px-5 mt-1">
              <CircularProgressArtwork
                artworkUrl={track.artworkUrl}
                title={track.title}
                isPlaying={isPlaying}
              />
            </div>

            {/* 17-Line Ribbon-Mesh Audio Visualizer Underneath Circular Artwork */}
            <div className="w-full max-w-3xl mx-auto px-1 mt-1">
              <AudioVisualizer isPlaying={isPlaying} height={96} />
            </div>

            {/* Bottom Controls Container */}
            <div className="w-full max-w-lg mx-auto px-5 space-y-3 mt-1">
              <NowPlayingTimestamps />

              {/* Track Info & Warm Favourite Button */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1 text-center sm:text-left pl-10 sm:pl-0">
                  <h1 className="text-[20px] font-bold text-[var(--text-primary)] truncate leading-tight">
                    {track.title}
                  </h1>
                  <p className="text-[13.5px] text-[var(--text-secondary)] truncate mt-0.5">
                    {track.artist}
                    {track.album && track.album !== 'Unknown Album'
                      ? ` • ${track.album}`
                      : ''}
                  </p>
                </div>

                <motion.button
                  type="button"
                  whileTap={reducedMotion ? undefined : { scale: 0.9 }}
                  onClick={() => void toggleFavorite(track.id)}
                  aria-label={
                    track.isFavorite ? 'Remove from favourites' : 'Add to favourites'
                  }
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 hover:bg-[var(--bg-secondary)] transition-colors"
                >
                  <Heart
                    size={20}
                    className={
                      track.isFavorite
                        ? 'text-[var(--accent-warm)] fill-[var(--accent-warm)]'
                        : 'text-[var(--text-secondary)]'
                    }
                  />
                </motion.button>
              </div>

              {/* Primary Transport Controls */}
              <div className="flex items-center justify-between px-1 pt-0.5">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
                  aria-pressed={shuffle}
                  className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                    shuffle
                      ? 'text-[var(--accent-primary)] bg-[var(--accent-soft)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Shuffle size={18} />
                </button>

                <button
                  type="button"
                  onClick={() => void previousTrack()}
                  aria-label="Previous track"
                  className="w-12 h-12 rounded-full flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] active:scale-95 transition-all"
                >
                  <SkipBack size={22} />
                </button>

                <button
                  type="button"
                  onClick={() => void togglePlayPause()}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-16 h-16 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] flex items-center justify-center active:scale-95 transition-transform shadow-[var(--shadow-md)]"
                >
                  {isPlaying ? (
                    <Pause size={24} fill="currentColor" />
                  ) : (
                    <Play size={24} fill="currentColor" className="ml-1" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void nextTrack(false)}
                  aria-label="Next track"
                  className="w-12 h-12 rounded-full flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] active:scale-95 transition-all"
                >
                  <SkipForward size={22} />
                </button>

                <button
                  type="button"
                  onClick={cycleRepeat}
                  aria-label={`Repeat mode: ${repeat}`}
                  className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                    repeat !== 'off'
                      ? 'text-[var(--accent-primary)] bg-[var(--accent-soft)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {repeat === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}
                </button>
              </div>

              {/* Volume + Speed + Sleep Timer */}
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-2 flex-1 min-w-0 px-3 py-2 rounded-[14px] bg-[var(--bg-card)]/90 border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]">
                  <button
                    type="button"
                    onClick={() => setVolume(volume > 0 ? 0 : 1)}
                    aria-label={volume === 0 ? 'Unmute' : 'Mute'}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-0.5"
                  >
                    {volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    aria-label="Volume"
                    className="aa-range w-full"
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setUtilitySheetTrackKey((k) =>
                      k === currentSheetKey ? null : currentSheetKey
                    )
                  }
                  aria-label="Playback options, artwork, and sleep timer"
                  className={`px-3 py-2.5 rounded-[14px] border text-[12px] font-semibold flex items-center gap-1.5 shrink-0 shadow-[var(--shadow-sm)] ${
                    sleepTimerRemainingSec
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/40 text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-card)]/90 border-[var(--border-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  <Clock size={14} className="text-[var(--text-secondary)]" />
                  <span>
                    {sleepTimerRemainingSec
                      ? formatDuration(sleepTimerRemainingSec)
                      : `${playbackRate}x`}
                  </span>
                </button>
              </div>

              {/* Up Next Expandable Card */}
              <button
                type="button"
                onClick={() => setQueueOpen(true)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-[14px] bg-[var(--bg-card)]/90 border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] text-left hover:border-[var(--accent-primary)]/40 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                    Up Next
                  </p>
                  <p className="text-[11.5px] text-[var(--text-secondary)] truncate">
                    {upNextTrack
                      ? `${upcomingCount} ${upcomingCount === 1 ? 'song' : 'songs'} in queue • ${upNextTrack.title}`
                      : 'No upcoming songs in queue'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-[var(--text-secondary)]">
                  <ListMusic size={16} />
                  <ChevronUp size={16} />
                </div>
              </button>
            </div>
          </div>

          {/* More Options Utility Sheet */}
          {showUtilitySheet && (
            <div
              className="fixed inset-0 z-[var(--z-drawer)] flex items-end justify-center"
              style={{ backgroundColor: 'var(--scrim)' }}
              onClick={() => setUtilitySheetTrackKey(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg max-h-[82dvh] overflow-y-auto rounded-t-[22px] bg-[var(--bg-elevated)] border-t border-[var(--border-subtle)] p-5 pb-[calc(20px+var(--safe-bottom))] space-y-4 shadow-[var(--shadow-lg)]"
              >
                {/* Artwork Actions */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setUtilitySheetTrackKey(null);
                      openArtworkCropper(track);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-[10px] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-[13px] font-semibold"
                  >
                    <ImagePlus size={15} />
                    <span>Adjust Artwork</span>
                  </button>
                  {isManualArt && (
                    <button
                      type="button"
                      onClick={() => {
                        void restoreOriginalArtwork(track.id);
                        setUtilitySheetTrackKey(null);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[12.5px] font-semibold text-[var(--text-primary)]"
                    >
                      <RotateCcw size={14} />
                      <span>Restore Original</span>
                    </button>
                  )}
                </div>

                {/* Ambient Artwork Mode Quick Toggle + Intensity */}
                <div className="space-y-2.5 pt-1 border-t border-[var(--border-subtle)]">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--text-primary)]">
                      <Sparkles size={15} className="text-[var(--accent-primary)]" />
                      <span>Ambient Artwork Mode</span>
                    </span>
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
                    <div className="grid grid-cols-3 gap-2">
                      {(['subtle', 'balanced', 'strong'] as AmbientIntensity[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => void updateSettings({ ambientIntensity: lvl })}
                          className={`py-1.5 rounded-[8px] text-[12px] font-semibold capitalize border ${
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

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--text-primary)]">
                    <Disc3 size={15} className="text-[var(--accent-secondary)]" />
                    <span>Vinyl disc spin & grooves</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={vinylPresentation}
                    onChange={(e) =>
                      void updateSettings({ vinylPresentation: e.target.checked })
                    }
                    className="w-4 h-4 accent-[var(--accent-primary)]"
                  />
                </label>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-2 font-semibold">
                    Playback Speed
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {[0.75, 1, 1.25, 1.5].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setPlaybackRate(rate)}
                        className={`py-2 rounded-[10px] text-[13px] font-semibold border ${
                          playbackRate === rate
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-[var(--accent-primary)]'
                            : 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-2 font-semibold">
                    Sleep Timer
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {[null, 15, 30, 45, 60].map((mins) => {
                      const active =
                        mins === null
                          ? sleepTimerRemainingSec === null
                          : sleepTimerRemainingSec !== null &&
                            Math.ceil(sleepTimerRemainingSec / 60) === mins;
                      return (
                        <button
                          key={String(mins)}
                          type="button"
                          onClick={() => setSleepTimer(mins)}
                          className={`py-2 rounded-[10px] text-[12px] font-semibold border ${
                            active
                              ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-[var(--accent-primary)]'
                              : 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border-[var(--border-subtle)]'
                          }`}
                        >
                          {mins === null ? 'Off' : `${mins}m`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {playlists.length > 0 && (
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-2 font-semibold">
                      Add to Playlist
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {playlists.map((pl) => {
                        const added = pl.trackIds.includes(track.id);
                        return (
                          <button
                            key={pl.id}
                            type="button"
                            disabled={added}
                            onClick={() => void addTrackToPlaylist(pl.id, track.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)] disabled:opacity-50"
                          >
                            <ListPlus size={14} className="text-[var(--accent-primary)]" />
                            <span>{pl.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
