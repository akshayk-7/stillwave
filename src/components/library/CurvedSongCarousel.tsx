import { Heart, MoreVertical, Play, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Track } from '../../types/music';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { formatDuration } from '../../utils/formatTime';
import { ArtworkImage } from '../common/ArtworkImage';

interface CurvedSongCarouselProps {
  tracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track) => void;
  onMoreTrack: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
}

export function CurvedSongCarousel({
  tracks,
  currentTrackId,
  isPlaying,
  onPlayTrack,
  onMoreTrack,
  onToggleFavorite,
}: CurvedSongCarouselProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [centeredIndex, setCenteredIndex] = useState(0);
  const reducedMotion = useReducedMotionPref();

  const updateArcTransforms = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const centerY = containerRect.top + containerRect.height / 2;
    const itemStride = 68;

    let closestIdx = 0;
    let closestDist = Infinity;

    itemRefs.current.forEach((el, idx) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const itemCenter = rect.top + rect.height / 2;
      const dist = itemCenter - centerY;
      const absDist = Math.abs(dist);

      if (absDist < closestDist) {
        closestDist = absDist;
        closestIdx = idx;
      }

      const norm = dist / itemStride;
      const absNorm = Math.min(3.2, Math.abs(norm));
      const scale = Math.max(0.8, 1 - absNorm * 0.075);
      const opacity = Math.max(0.32, 1 - absNorm * 0.22);
      const translateX = reducedMotion ? 0 : Math.pow(absNorm, 1.4) * 14;
      const rotateX = reducedMotion ? 0 : Math.max(-16, Math.min(16, -norm * 5));

      el.style.transform = `perspective(700px) translateX(${translateX.toFixed(1)}px) rotateX(${rotateX.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
    });

    setCenteredIndex(closestIdx);
  }, [reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateArcTransforms();
      });
    };

    updateArcTransforms();
    container.addEventListener('scroll', onScroll, { passive: true });
    const ro = new ResizeObserver(updateArcTransforms);
    ro.observe(container);

    return () => {
      container.removeEventListener('scroll', onScroll);
      ro.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [tracks.length, updateArcTransforms]);

  const scrollToIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(tracks.length - 1, index));
    const el = itemRefs.current[clamped];
    const container = containerRef.current;
    if (!el || !container) return;

    const targetTop =
      el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
    container.scrollTo({
      top: targetTop,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  if (tracks.length === 0) return null;

  const focusedTrack = tracks[Math.min(centeredIndex, tracks.length - 1)];

  return (
    <div className="space-y-3">
      <div className="relative rounded-[16px] bg-[var(--bg-secondary)]/70 border border-[var(--border-subtle)] overflow-hidden">
        {/* Subtle horizontal center guide */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 h-[66px] rounded-[12px] border border-[var(--accent-primary)]/25 bg-[var(--bg-elevated)]/40"
        />

        <div
          ref={containerRef}
          tabIndex={0}
          role="listbox"
          aria-label="Curved song selector"
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              scrollToIndex(centeredIndex + 1);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              scrollToIndex(centeredIndex - 1);
            } else if (e.key === 'Enter' && focusedTrack) {
              e.preventDefault();
              onPlayTrack(focusedTrack);
            }
          }}
          className="relative h-[400px] sm:h-[440px] overflow-y-auto no-scrollbar snap-y snap-mandatory px-3 sm:px-5 outline-none"
          style={{
            paddingTop: '168px',
            paddingBottom: '168px',
          }}
        >
          {tracks.map((track, idx) => {
            const isCentered = idx === centeredIndex;
            const isActiveTrack = track.id === currentTrackId;
            return (
              <div
                key={track.id}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                role="option"
                aria-selected={isCentered}
                className="snap-center h-[64px] my-1 flex items-center origin-left will-change-transform"
              >
                <div
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-[12px] border transition-colors ${isCentered
                      ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)] shadow-[var(--shadow-sm)]'
                      : 'bg-[var(--bg-card)]/80 border-[var(--border-subtle)]'
                    }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isCentered) {
                        onPlayTrack(track);
                      } else {
                        scrollToIndex(idx);
                      }
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                  >
                    <div className="relative shrink-0">
                      <ArtworkImage
                        src={track.artworkUrl}
                        alt={track.title}
                        sizeClass="w-10 h-10"
                        roundedClass="rounded-[8px]"
                        iconSize={16}
                      />
                      {isActiveTrack && (
                        <div className="absolute inset-0 rounded-[8px] bg-[#03195B]/75 flex items-center justify-center">
                          <Volume2
                            size={15}
                            className={
                              isPlaying
                                ? 'text-[var(--accent-ice)]'
                                : 'text-[var(--text-secondary)]'
                            }
                          />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[14px] font-semibold truncate ${
                          isActiveTrack
                            ? 'text-[var(--accent-secondary)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="text-[12px] text-[var(--text-secondary)] truncate">
                        {track.artist}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {isCentered && (
                      <button
                        type="button"
                        onClick={() => onPlayTrack(track)}
                        aria-label={`Play ${track.title}`}
                        className="w-8 h-8 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] flex items-center justify-center"
                      >
                        <Play size={13} fill="currentColor" className="ml-0.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(track)}
                      aria-label={
                        track.isFavorite ? 'Remove from favourites' : 'Add to favourites'
                      }
                      className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <Heart
                        size={14}
                        className={
                          track.isFavorite
                            ? 'text-[var(--accent-warm)] fill-[var(--accent-warm)]'
                            : ''
                        }
                      />
                    </button>
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums w-9 text-right hidden sm:inline">
                      {formatDuration(track.duration)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onMoreTrack(track)}
                      aria-label={`More options for ${track.title}`}
                      className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <MoreVertical size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-[11px] text-center text-[var(--text-muted)]">
        Scroll vertically or use ↑ ↓ keys • Tap centered track to play
      </p>
    </div>
  );
}

