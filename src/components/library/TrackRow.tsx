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
      className={`group flex items-center gap-3 px-3 py-2.5 rounded-[12px] transition-colors ${
        isActive
          ? 'bg-[#252B25] border border-[#343B34]'
          : 'hover:bg-[#1C211D] border border-transparent'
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
                className={isPlaying ? 'text-[#B18A5A]' : 'text-[#F0EEE6]'}
              />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p
            className={`text-[14px] font-medium truncate ${
              isActive ? 'text-[#B18A5A]' : 'text-[#F0EEE6]'
            }`}
          >
            {track.title}
          </p>
          <p className="text-[12px] text-[#A6ADA2] truncate">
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
            className="p-2 rounded-[8px] text-[#A6ADA2] hover:text-[#F0EEE6] transition-colors"
          >
            <Heart
              size={15}
              className={track.isFavorite ? 'text-[#B18A5A] fill-[#B18A5A]' : ''}
            />
          </button>
        )}
        <span className="text-[12px] text-[#A6ADA2] tabular-nums w-10 text-right">
          {formatDuration(track.duration)}
        </span>
        <button
          type="button"
          onClick={onMore}
          aria-label={`More options for ${track.title}`}
          className="p-2 rounded-[8px] text-[#A6ADA2] hover:text-[#F0EEE6] transition-colors"
        >
          <MoreVertical size={16} />
        </button>
      </div>
    </div>
  );
}

