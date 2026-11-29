import {
  ChevronDown,
  ChevronUp,
  Clock,
  Disc3,
  Heart,
  ListMusic,
  ListPlus,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { useSettingsStore } from '../../store/settingsStore';
import { formatTintForTheme } from '../../utils/colorMath';
import { formatDuration } from '../../utils/formatTime';
import { AudioVisualizer } from '../visualizer/AudioVisualizer';
import { CircularProgressArtwork } from './CircularProgressArtwork';

export function NowPlayingModal() {
  const isNowPlayingOpen = usePlayerStore((s) => s.isNowPlayingOpen);
  const setNowPlayingOpen = usePlayerStore((s) => s.setNowPlayingOpen);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const queue = usePlayerStore((s) => s.queue);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const volume = usePlayerStore((s) => s.volume);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const error = usePlayerStore((s) => s.error);
  const sleepTimerRemainingSec = usePlayerStore((s) => s.sleepTimerRemainingSec);

  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const previousTrack = usePlayerStore((s) => s.previousTrack);
  const seek = usePlayerStore((s) => s.seek);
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

  const theme = useSettingsStore((s) => s.theme);
  const dynamicBackground = useSettingsStore((s) => s.dynamicBackground);
  const vinylPresentation = useSettingsStore((s) => s.vinylPresentation);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const reducedMotion = useReducedMotionPref();

  const [showUtilitySheet, setShowUtilitySheet] = useState(false);

  const track = tracks.find((t) => t.id === currentTrackId);
  if (!track) return null;

  const currentIdx = queue.indexOf(track.id);
  const upNextId = currentIdx >= 0 && currentIdx + 1 < queue.length ? queue[currentIdx + 1] : null;
  const upNextTrack = upNextId ? tracks.find((t) => t.id === upNextId) : null;

  const tintColor = dynamicBackground
    ? formatTintForTheme(track.dominantColor, theme)
    : 'transparent';

  return (
    <AnimatePresence>
      {isNowPlayingOpen && (
        <motion.div
          initial={reducedMotion ? false : { y: '100%', opacity: 0.6 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reducedMotion ? undefined : { y: '100%', opacity: 0.6 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[var(--z-modal)] bg-[var(--bg-main)] flex flex-col overflow-y-auto pt-[var(--safe-top)] pb-[var(--safe-bottom)]"
          role="dialog"
          aria-modal="true"
          aria-label="Now Playing"
        >
          {/* Restrained radial album-art tint behind artwork */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 transition-[background] duration-[450ms] ease-out"
            style={{
              background: `radial-gradient(circle at 50% 30%, ${tintColor} 0%, transparent 66%)`,
            }}
          />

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
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--text-primary)]">
                  Now Playing
                </p>
                <p className="text-[11px] text-[var(--accent-primary)] flex items-center justify-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
                  <span>Offline Library</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowUtilitySheet((v) => !v)}
                aria-label="Playback options"
                className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <MoreHorizontal size={20} />
              </button>
            </header>

            {error && (
              <div className="w-full max-w-lg mx-auto px-5 my-2">
                <div className="px-3.5 py-2 rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--danger)]/50 flex items-center justify-between gap-2 text-[12px] text-[var(--danger)]">
                  <span>{error}</span>
                  <button type="button" onClick={clearError} className="underline">
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Central Artwork Stage + Wide Flowing Audio Waves Behind/Around */}
            <div className="relative w-full flex flex-col items-center justify-center my-2">
              {/* Wide Horizontal Flowing Audio Waves travelling behind central vinyl stage */}
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 pointer-events-none">
                <AudioVisualizer
                  isPlaying={isPlaying}
                  height={180}
                  className="max-w-5xl mx-auto"
                />
              </div>

              <div className="relative z-10">
                <CircularProgressArtwork
                  artworkUrl={track.artworkUrl}
                  title={track.title}
                  currentTime={currentTime}
                  duration={duration}
                  isPlaying={isPlaying}
                  onSeek={seek}
                />
              </div>
            </div>

            {/* Bottom Controls Container */}
            <div className="w-full max-w-lg mx-auto px-5 space-y-4">
              {/* Track Info & Favourite */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h1 className="text-[20px] font-semibold text-[var(--text-primary)] truncate leading-tight">
                    {track.title}
                  </h1>
                  <p className="text-[14px] text-[var(--text-secondary)] truncate mt-0.5">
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
                  className="w-11 h-11 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] flex items-center justify-center shrink-0"
                >
                  <Heart
                    size={19}
                    className={
                      track.isFavorite
                        ? 'text-[var(--accent-warm)] fill-[var(--accent-warm)]'
                        : 'text-[var(--text-secondary)]'
                    }
                  />
                </motion.button>
              </div>

              {/* Fine Seek Slider */}
              <div>
                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  step={0.5}
                  value={Math.min(currentTime, duration || 1)}
                  onChange={(e) => seek(Number(e.target.value))}
                  aria-label="Seek track position"
                  className="aa-range w-full"
                />
              </div>

              {/* Primary Transport Controls */}
              <div className="flex items-center justify-between px-1">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
                  aria-pressed={shuffle}
                  className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                    shuffle
                      ? 'text-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Shuffle size={19} />
                </button>

                <button
                  type="button"
                  onClick={() => void previousTrack()}
                  aria-label="Previous track"
                  className="w-12 h-12 rounded-full flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] active:scale-95 transition-all"
                >
                  <SkipBack size={23} />
                </button>

                <button
                  type="button"
                  onClick={() => void togglePlayPause()}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-16 h-16 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] flex items-center justify-center active:scale-95 transition-transform shadow-[var(--shadow-md)]"
                >
                  {isPlaying ? (
                    <Pause size={25} fill="currentColor" />
                  ) : (
                    <Play size={25} fill="currentColor" className="ml-1" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void nextTrack(false)}
                  aria-label="Next track"
                  className="w-12 h-12 rounded-full flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] active:scale-95 transition-all"
                >
                  <SkipForward size={23} />
                </button>

                <button
                  type="button"
                  onClick={cycleRepeat}
                  aria-label={`Repeat mode: ${repeat}`}
                  className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                    repeat !== 'off'
                      ? 'text-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {repeat === 'one' ? <Repeat1 size={19} /> : <Repeat size={19} />}
                </button>
              </div>

              {/* Volume + Speed + Sleep Timer + Queue Bar */}
              <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => setVolume(volume > 0 ? 0 : 1)}
                    aria-label={volume === 0 ? 'Unmute' : 'Mute'}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1"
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

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowUtilitySheet((v) => !v)}
                    aria-label="Sleep timer and speed"
                    className={`px-2.5 py-1.5 rounded-[8px] text-[11px] font-medium flex items-center gap-1 ${
                      sleepTimerRemainingSec
                        ? 'text-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Clock size={14} />
                    <span>
                      {sleepTimerRemainingSec
                        ? formatDuration(sleepTimerRemainingSec)
                        : `${playbackRate}x`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setQueueOpen(true)}
                    aria-label="Open queue"
                    className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <ListMusic size={17} />
                  </button>
                </div>
              </div>

              {/* Collapsible Up Next Bar */}
              <button
                type="button"
                onClick={() => setQueueOpen(true)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-left hover:border-[var(--accent-primary)]/40 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-[10.5px] uppercase tracking-wider text-[var(--accent-primary)] font-semibold">
                    Up Next
                  </p>
                  <p className="text-[13px] text-[var(--text-primary)] truncate">
                    {upNextTrack
                      ? `${upNextTrack.title} — ${upNextTrack.artist}`
                      : 'End of queue'}
                  </p>
                </div>
                <ChevronUp size={17} className="text-[var(--text-secondary)] shrink-0" />
              </button>
            </div>
          </div>

          {/* Utility Sheet */}
          {showUtilitySheet && (
            <div
              className="fixed inset-0 z-[var(--z-drawer)] flex items-end justify-center"
              style={{ backgroundColor: 'var(--scrim)' }}
              onClick={() => setShowUtilitySheet(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg rounded-t-[22px] bg-[var(--bg-elevated)] border-t border-[var(--border-subtle)] p-5 pb-[calc(20px+var(--safe-bottom))] space-y-5 shadow-[var(--shadow-lg)]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Disc3 size={16} className="text-[var(--accent-primary)]" />
                    <span className="text-[13px] font-medium text-[var(--text-primary)]">
                      Vinyl-style disc presentation
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={vinylPresentation}
                    onChange={(e) =>
                      void updateSettings({ vinylPresentation: e.target.checked })
                    }
                    className="w-4 h-4 accent-[var(--accent-primary)]"
                  />
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-2 font-medium">
                    Playback Speed
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {[0.75, 1, 1.25, 1.5].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setPlaybackRate(rate)}
                        className={`py-2 rounded-[10px] text-[13px] font-medium border ${
                          playbackRate === rate
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-[var(--accent-primary)]'
                            : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-2 font-medium">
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
                          className={`py-2 rounded-[10px] text-[12px] font-medium border ${
                            active
                              ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-[var(--accent-primary)]'
                              : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-subtle)]'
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
                    <p className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-2 font-medium">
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
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)] disabled:opacity-50"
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
