import {
  ChevronDown,
  ChevronUp,
  Clock,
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

  const dynamicBackground = useSettingsStore((s) => s.dynamicBackground);
  const reducedMotion = useReducedMotionPref();

  const [showUtilitySheet, setShowUtilitySheet] = useState(false);

  const track = tracks.find((t) => t.id === currentTrackId);
  if (!track) return null;

  const currentIdx = queue.indexOf(track.id);
  const upNextId = currentIdx >= 0 && currentIdx + 1 < queue.length ? queue[currentIdx + 1] : null;
  const upNextTrack = upNextId ? tracks.find((t) => t.id === upNextId) : null;

  const tintColor =
    dynamicBackground && track.dominantColor
      ? track.dominantColor
      : 'rgba(177, 138, 90, 0.08)';

  return (
    <AnimatePresence>
      {isNowPlayingOpen && (
        <motion.div
          initial={reducedMotion ? false : { y: '100%' }}
          animate={{ y: 0 }}
          exit={reducedMotion ? undefined : { y: '100%' }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-40 bg-[#141714] flex flex-col overflow-y-auto pt-[var(--safe-top)] pb-[var(--safe-bottom)]"
          role="dialog"
          aria-modal="true"
          aria-label="Now Playing"
        >
          {/* Subtle, restrained radial album-art tint behind artwork */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 transition-[background] duration-[450ms] ease-out"
            style={{
              background: `radial-gradient(circle at 50% 30%, ${tintColor} 0%, rgba(20, 23, 20, 0) 64%)`,
            }}
          />

          <div className="relative z-10 w-full max-w-lg mx-auto flex-1 flex flex-col justify-between px-5 py-3">
            {/* Top Bar */}
            <header className="flex items-center justify-between h-12">
              <button
                type="button"
                onClick={() => setNowPlayingOpen(false)}
                aria-label="Minimize Now Playing"
                className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-[#A6ADA2] hover:text-[#F0EEE6]"
              >
                <ChevronDown size={22} />
              </button>

              <div className="text-center">
                <p className="text-[12px] font-semibold tracking-[0.1em] uppercase text-[#F0EEE6]">
                  Now Playing
                </p>
                <p className="text-[11px] text-[#8D9984] flex items-center justify-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8D9984]" />
                  <span>Offline Library</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowUtilitySheet((v) => !v)}
                aria-label="Playback options"
                className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-[#A6ADA2] hover:text-[#F0EEE6]"
              >
                <MoreHorizontal size={20} />
              </button>
            </header>

            {/* Error Banner */}
            {error && (
              <div className="my-2 px-3 py-2 rounded-[10px] bg-[#252B25] border border-[#B86B5E]/50 flex items-center justify-between gap-2 text-[12px] text-[#B86B5E]">
                <span>{error}</span>
                <button type="button" onClick={clearError} className="underline">
                  Dismiss
                </button>
              </div>
            )}

            {/* Center Artwork + Circular Progress */}
            <div className="flex flex-col items-center my-2">
              <CircularProgressArtwork
                artworkUrl={track.artworkUrl}
                title={track.title}
                currentTime={currentTime}
                duration={duration}
                onSeek={seek}
              />
            </div>

            {/* Real Audio-Reactive Visualizer */}
            <div className="my-1">
              <AudioVisualizer isPlaying={isPlaying} />
            </div>

            {/* Track Info & Favourite */}
            <div className="flex items-center justify-between gap-3 mt-2 mb-3">
              <div className="min-w-0 flex-1">
                <h1 className="text-[20px] font-semibold text-[#F0EEE6] truncate leading-tight">
                  {track.title}
                </h1>
                <p className="text-[14px] text-[#A6ADA2] truncate mt-0.5">
                  {track.artist}
                  {track.album && track.album !== 'Unknown Album' ? ` • ${track.album}` : ''}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void toggleFavorite(track.id)}
                aria-label={track.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
                className="w-11 h-11 rounded-full bg-[#1C211D] border border-[#343B34] flex items-center justify-center shrink-0 active:scale-95 transition-transform"
              >
                <Heart
                  size={19}
                  className={
                    track.isFavorite ? 'text-[#B18A5A] fill-[#B18A5A]' : 'text-[#A6ADA2]'
                  }
                />
              </button>
            </div>

            {/* Fine Seek Slider */}
            <div className="mb-3">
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
            <div className="flex items-center justify-between px-2 mb-4">
              <button
                type="button"
                onClick={toggleShuffle}
                aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
                aria-pressed={shuffle}
                className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                  shuffle ? 'text-[#B18A5A]' : 'text-[#A6ADA2] hover:text-[#F0EEE6]'
                }`}
              >
                <Shuffle size={19} />
              </button>

              <button
                type="button"
                onClick={() => void previousTrack()}
                aria-label="Previous track"
                className="w-12 h-12 rounded-full flex items-center justify-center text-[#F0EEE6] hover:bg-[#1C211D] active:scale-95 transition-all"
              >
                <SkipBack size={24} />
              </button>

              <button
                type="button"
                onClick={() => void togglePlayPause()}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-16 h-16 rounded-full bg-[#B18A5A] text-[#141714] flex items-center justify-center active:scale-95 transition-transform shadow-[0_8px_20px_rgba(0,0,0,0.35)]"
              >
                {isPlaying ? (
                  <Pause size={26} fill="currentColor" />
                ) : (
                  <Play size={26} fill="currentColor" className="ml-1" />
                )}
              </button>

              <button
                type="button"
                onClick={() => void nextTrack(false)}
                aria-label="Next track"
                className="w-12 h-12 rounded-full flex items-center justify-center text-[#F0EEE6] hover:bg-[#1C211D] active:scale-95 transition-all"
              >
                <SkipForward size={24} />
              </button>

              <button
                type="button"
                onClick={cycleRepeat}
                aria-label={`Repeat mode: ${repeat}`}
                className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                  repeat !== 'off' ? 'text-[#B18A5A]' : 'text-[#A6ADA2] hover:text-[#F0EEE6]'
                }`}
              >
                {repeat === 'one' ? <Repeat1 size={19} /> : <Repeat size={19} />}
              </button>
            </div>

            {/* Volume + Secondary Action Row */}
            <div className="flex items-center justify-between gap-4 px-2 py-2.5 rounded-[12px] bg-[#1C211D] border border-[#343B34] mb-3">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => setVolume(volume > 0 ? 0 : 1)}
                  aria-label={volume === 0 ? 'Unmute' : 'Mute'}
                  className="text-[#A6ADA2] hover:text-[#F0EEE6] p-1"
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
                    sleepTimerRemainingSec ? 'text-[#B18A5A] bg-[#252B25]' : 'text-[#A6ADA2] hover:text-[#F0EEE6]'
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
                  className="p-2 text-[#A6ADA2] hover:text-[#F0EEE6]"
                >
                  <ListMusic size={17} />
                </button>
              </div>
            </div>

            {/* Collapsible Up Next Bar */}
            <button
              type="button"
              onClick={() => setQueueOpen(true)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-[12px] bg-[#252B25] border border-[#343B34] text-left hover:border-[#42483F] transition-colors"
            >
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-[#8D9984] font-medium">
                  Up Next
                </p>
                <p className="text-[13px] text-[#F0EEE6] truncate">
                  {upNextTrack ? `${upNextTrack.title} — ${upNextTrack.artist}` : 'End of queue'}
                </p>
              </div>
              <ChevronUp size={17} className="text-[#A6ADA2] shrink-0" />
            </button>
          </div>

          {/* Utility Sheet: Speed, Sleep Timer, Quick Add to Playlist */}
          {showUtilitySheet && (
            <div
              className="fixed inset-0 z-50 bg-black/65 flex items-end justify-center"
              onClick={() => setShowUtilitySheet(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg rounded-t-[20px] bg-[#252B25] border-t border-[#343B34] p-5 pb-[calc(20px+var(--safe-bottom))] space-y-5"
              >
                <div>
                  <p className="text-[12px] uppercase tracking-wider text-[#A6ADA2] mb-2">
                    Playback Speed
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {[0.75, 1, 1.25, 1.5].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setPlaybackRate(rate)}
                        className={`py-2 rounded-[8px] text-[13px] font-medium border ${
                          playbackRate === rate
                            ? 'bg-[#B18A5A] text-[#141714] border-[#B18A5A]'
                            : 'bg-[#1C211D] text-[#F0EEE6] border-[#343B34]'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[12px] uppercase tracking-wider text-[#A6ADA2] mb-2">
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
                          className={`py-2 rounded-[8px] text-[12px] font-medium border ${
                            active
                              ? 'bg-[#B18A5A] text-[#141714] border-[#B18A5A]'
                              : 'bg-[#1C211D] text-[#F0EEE6] border-[#343B34]'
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
                    <p className="text-[12px] uppercase tracking-wider text-[#A6ADA2] mb-2">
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
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#1C211D] border border-[#343B34] text-[12px] text-[#F0EEE6] disabled:opacity-50"
                          >
                            <ListPlus size={14} className="text-[#B18A5A]" />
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

