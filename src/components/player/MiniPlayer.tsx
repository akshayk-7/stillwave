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
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="fixed left-0 right-0 bottom-[calc(var(--bottom-nav-height)+var(--safe-bottom)+8px)] z-30 px-3 pointer-events-none"
    >
      <div className="max-w-3xl mx-auto pointer-events-auto rounded-[12px] bg-[#252B25] border border-[#343B34] shadow-[0_8px_24px_rgba(0,0,0,0.4)] overflow-hidden">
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
              roundedClass="rounded-[8px]"
              iconSize={16}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#F0EEE6] truncate">
                {currentTrack.title}
              </p>
              <p className="text-[11px] text-[#A6ADA2] truncate">
                {currentTrack.artist}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => void togglePlayPause()}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-10 h-10 rounded-full bg-[#292F29] border border-[#343B34] flex items-center justify-center text-[#F0EEE6] hover:border-[#B18A5A] active:scale-95 transition-all"
            >
              {isPlaying ? <Pause size={17} /> : <Play size={17} className="ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={() => setQueueOpen(true)}
              aria-label="Open queue"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#A6ADA2] hover:text-[#F0EEE6] transition-colors"
            >
              <ListMusic size={18} />
            </button>
          </div>
        </div>

        <div className="h-[2px] w-full bg-[#42483F]">
          <div
            className="h-full bg-[#B18A5A] transition-[width] duration-200 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </motion.div>
  );
}

