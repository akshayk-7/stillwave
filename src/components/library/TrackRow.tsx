import { Heart, MoreVertical, Volume2 } from 'lucide-react';
import type { Track } from '../../types/music';
import { formatDuration } from '../../utils/formatTime';
import { ArtworkImage } from '../common/ArtworkImage';

interface TrackRowProps {
  track: Track;
  isActive: boolean;
  isPlaying: boolean;
  onPlay: () => void;
  onMore: () => void;
  onToggleFavorite?: () => void;
  subtitle?: string;
}

export function TrackRow({
  track,
  isActive,
  isPlaying,
  onPlay,
  onMore,
  onToggleFavorite,
  subtitle,
}: TrackRowProps) {
  return (
    <div
      className={`group flex items-center gap-3 px-3 py-2.5 rounded-[12px] border transition-colors ${
        isActive
          ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)]/40 shadow-[var(--shadow-sm)]'
          : 'hover:bg-[var(--bg-card)] border-transparent'
      }`}
    >
      <button
        type="button"
        onClick={onPlay}
        className="flex items-center gap-3 min-w-0 flex-1 text-left"
        aria-label={`Play ${track.title} by ${track.artist}`}
      >
        <div className="relative shrink-0">
          <ArtworkImage
            src={track.artworkUrl}
            alt={track.title}
            sizeClass="w-11 h-11"
            roundedClass="rounded-[8px]"
            iconSize={18}
          />
          {isActive && (
            <div className="absolute inset-0 rounded-[8px] bg-black/45 flex items-center justify-center">
              <Volume2
                size={16}
                className={isPlaying ? 'text-[#FBFCF9]' : 'text-[#DCE2DB]'}
              />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p
            className={`text-[14px] font-medium truncate ${
              isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {track.title}
          </p>
          <p className="text-[12px] text-[var(--text-secondary)] truncate">
            {subtitle ?? track.artist}
          </p>
        </div>
      </button>

      <div className="flex items-center gap-1.5 shrink-0">
        {onToggleFavorite && (
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={track.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
            className="p-2 rounded-[8px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Heart
              size={15}
              className={
                track.isFavorite
                  ? 'text-[var(--accent-warm)] fill-[var(--accent-warm)]'
                  : ''
              }
            />
          </button>
        )}
        <span className="text-[12px] text-[var(--text-muted)] tabular-nums w-10 text-right">
          {formatDuration(track.duration)}
        </span>
        <button
          type="button"
          onClick={onMore}
          aria-label={`More options for ${track.title}`}
          className="p-2 rounded-[8px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <MoreVertical size={16} />
        </button>
      </div>
    </div>
  );
}
