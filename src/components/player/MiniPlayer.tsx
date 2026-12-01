import { ListMusic, Pause, Play } from 'lucide-react';
import { motion } from 'motion/react';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { ArtworkImage } from '../common/ArtworkImage';

export function MiniPlayer() {
  const tracks = useLibraryStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const setNowPlayingOpen = usePlayerStore((s) => s.setNowPlayingOpen);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const reducedMotion = useReducedMotionPref();

  const currentTrack = tracks.find((t) => t.id === currentTrackId);
  if (!currentTrack) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <motion.div
      initial={reducedMotion ? false : { y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="fixed left-0 right-0 bottom-[calc(var(--bottom-nav-height)+var(--safe-bottom)+18px)] z-[var(--z-dock)] px-3.5 pointer-events-none"
    >
      <div className="max-w-lg mx-auto pointer-events-auto rounded-[16px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-[var(--shadow-md)] overflow-hidden">
        <div className="flex items-center gap-3 px-3 py-2">
          <button
            type="button"
            onClick={() => setNowPlayingOpen(true)}
            className="flex items-center gap-3 min-w-0 flex-1 text-left"
            aria-label={`Open Now Playing for ${currentTrack.title}`}
          >
            <ArtworkImage
              src={currentTrack.artworkUrl}
              alt={currentTrack.title}
              sizeClass="w-10 h-10"
              roundedClass="rounded-[10px]"
              iconSize={16}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                {currentTrack.title}
              </p>
              <p className="text-[11.5px] text-[var(--text-secondary)] truncate">
                {currentTrack.artist}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void togglePlayPause()}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] flex items-center justify-center active:scale-95 transition-transform shadow-[var(--shadow-sm)]"
            >
              {isPlaying ? (
                <Pause size={15} fill="currentColor" />
              ) : (
                <Play size={15} fill="currentColor" className="ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setQueueOpen(true)}
              aria-label="Open queue"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <ListMusic size={17} />
            </button>
          </div>
        </div>

        <div className="h-[2.5px] w-full bg-[var(--progress-track)]">
          <div
            className="h-full bg-[var(--accent-primary)] transition-[width] duration-200 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </motion.div>
  );
}
