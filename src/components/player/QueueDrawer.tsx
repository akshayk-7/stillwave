import { ArrowDown, ArrowUp, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { formatDuration } from '../../utils/formatTime';
import { ArtworkImage } from '../common/ArtworkImage';

export function QueueDrawer() {
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const queue = usePlayerStore((s) => s.queue);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const reorderQueue = usePlayerStore((s) => s.reorderQueue);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);
  const tracks = useLibraryStore((s) => s.tracks);
  const reducedMotion = useReducedMotionPref();

  const trackMap = new Map(tracks.map((t) => [t.id, t]));
  const queuedTracks = queue
    .map((id, idx) => ({ track: trackMap.get(id), index: idx }))
    .filter((item): item is { track: NonNullable<typeof item.track>; index: number } =>
      Boolean(item.track)
    );

  return (
    <AnimatePresence>
      {isQueueOpen && (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[var(--z-drawer)] flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setQueueOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Playback Queue"
        >
          <motion.div
            initial={reducedMotion ? false : { y: 40 }}
            animate={{ y: 0 }}
            exit={reducedMotion ? undefined : { y: 40 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[82dvh] flex flex-col rounded-t-[22px] sm:rounded-[18px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-[var(--shadow-lg)] pb-[var(--safe-bottom)]"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
              <div>
                <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">Up Next</h2>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  {queuedTracks.length} {queuedTracks.length === 1 ? 'track' : 'tracks'} in queue
                </p>
              </div>
              <div className="flex items-center gap-2">
                {queuedTracks.length > 1 && (
                  <button
                    type="button"
                    onClick={clearQueue}
                    className="px-3 py-1.5 rounded-[8px] text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setQueueOpen(false)}
                  aria-label="Close queue"
                  className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
              {queuedTracks.length === 0 ? (
                <p className="text-center text-[13px] text-[var(--text-secondary)] py-10">
                  Your playback queue is empty.
                </p>
              ) : (
                queuedTracks.map(({ track, index }) => {
                  const isCurrent = track.id === currentTrackId;
                  return (
                    <div
                      key={`${track.id}-${index}`}
                      className={`flex items-center gap-3 px-2.5 py-2 rounded-[10px] ${
                        isCurrent
                          ? 'bg-[var(--bg-secondary)] border border-[var(--border-subtle)]'
                          : 'hover:bg-[var(--bg-secondary)]/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void playTrack(track.id, queue)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        <ArtworkImage
                          src={track.artworkUrl}
                          alt={track.title}
                          sizeClass="w-10 h-10"
                          roundedClass="rounded-[8px]"
                          iconSize={16}
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-[13px] font-medium truncate ${
                              isCurrent
                                ? 'text-[var(--accent-primary)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {track.title}
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)] truncate">
                            {track.artist} • {formatDuration(track.duration)}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => reorderQueue(index, index - 1)}
                          aria-label={`Move ${track.title} up`}
                          className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          disabled={index === queuedTracks.length - 1}
                          onClick={() => reorderQueue(index, index + 1)}
                          aria-label={`Move ${track.title} down`}
                          className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                        >
                          <ArrowDown size={15} />
                        </button>
                        {!isCurrent && (
                          <button
                            type="button"
                            onClick={() => removeFromQueue(index)}
                            aria-label={`Remove ${track.title} from queue`}
                            className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--danger)]"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
