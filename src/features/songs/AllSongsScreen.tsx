import { ArrowUpDown, FolderPlus, Heart, Search, Shuffle, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SortField, SortOrder, Track } from '../../types/music';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { pluralize } from '../../utils/formatTime';
import { EmptyLibraryState } from '../../components/common/EmptyLibraryState';
import { TrackRow } from '../../components/library/TrackRow';

interface AllSongsScreenProps {
  onImportClick: () => void;
  onSelectTrackMenu: (track: Track) => void;
  initialFavoritesOnly?: boolean;
  autoFocusSearch?: boolean;
}

export function AllSongsScreen({
  onImportClick,
  onSelectTrackMenu,
  initialFavoritesOnly = false,
  autoFocusSearch = false,
}: AllSongsScreenProps) {
  const tracks = useLibraryStore((s) => s.tracks);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const [query, setQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(initialFavoritesOnly);
  const [sortField, setSortField] = useState<SortField>('addedAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = tracks.filter((t) => {
      if (favoritesOnly && !t.isFavorite) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'addedAt') {
        cmp = a.addedAt - b.addedAt;
      } else {
        cmp = a[sortField].localeCompare(b[sortField]);
      }
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [tracks, query, favoritesOnly, sortField, sortOrder]);

  const handleShuffleAll = () => {
    if (filteredAndSorted.length === 0) return;
    const ids = filteredAndSorted.map((t) => t.id);
    const randomIdx = Math.floor(Math.random() * ids.length);
    if (!usePlayerStore.getState().shuffle) {
      usePlayerStore.getState().toggleShuffle();
    }
    void playTrack(ids[randomIdx], ids);
  };

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-[20px] font-semibold text-[#F0EEE6]">Songs</h1>
          <p className="text-[12px] text-[#A6ADA2]">
            {pluralize(filteredAndSorted.length, 'track')}
          </p>
        </div>
        <button
          type="button"
          onClick={onImportClick}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-[#252B25] border border-[#343B34] text-[13px] font-medium text-[#F0EEE6] hover:border-[#B18A5A] transition-colors"
        >
          <FolderPlus size={16} className="text-[#B18A5A]" />
          <span>Import</span>
        </button>
      </header>

      {tracks.length === 0 ? (
        <EmptyLibraryState onImportClick={onImportClick} />
      ) : (
        <>
          {/* Search Bar */}
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A6ADA2] pointer-events-none"
            />
            <input
              type="search"
              value={query}
              autoFocus={autoFocusSearch}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, artist, or album..."
              aria-label="Search songs"
              className="w-full pl-10 pr-9 py-2.5 rounded-[10px] bg-[#1C211D] border border-[#343B34] text-[14px] text-[#F0EEE6] placeholder:text-[#A6ADA2] focus:border-[#B18A5A] outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A6ADA2] hover:text-[#F0EEE6]"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Filter & Sort Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFavoritesOnly((v) => !v)}
                aria-pressed={favoritesOnly}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[12px] font-medium border transition-colors ${
                  favoritesOnly
                    ? 'bg-[#B18A5A]/15 border-[#B18A5A] text-[#B18A5A]'
                    : 'bg-[#1C211D] border-[#343B34] text-[#A6ADA2] hover:text-[#F0EEE6]'
                }`}
              >
                <Heart size={13} className={favoritesOnly ? 'fill-[#B18A5A]' : ''} />
                <span>Favourites</span>
              </button>

              <button
                type="button"
                onClick={handleShuffleAll}
                disabled={filteredAndSorted.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[12px] font-medium bg-[#1C211D] border border-[#343B34] text-[#F0EEE6] hover:border-[#B18A5A] disabled:opacity-40 transition-colors"
              >
                <Shuffle size={13} className="text-[#B18A5A]" />
                <span>Shuffle</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={sortField}
                onChange={(e) => setSortField(e.target.value as SortField)}
                aria-label="Sort songs by"
                className="px-2.5 py-1.5 rounded-[8px] bg-[#1C211D] border border-[#343B34] text-[12px] text-[#F0EEE6]"
              >
                <option value="addedAt">Recently Added</option>
                <option value="title">Title</option>
                <option value="artist">Artist</option>
                <option value="album">Album</option>
              </select>
              <button
                type="button"
                onClick={() => setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}
                aria-label={`Sort order: ${sortOrder}`}
                className="p-1.5 rounded-[8px] bg-[#1C211D] border border-[#343B34] text-[#A6ADA2] hover:text-[#F0EEE6]"
              >
                <ArrowUpDown size={14} />
              </button>
            </div>
          </div>

          {/* Track List */}
          {filteredAndSorted.length === 0 ? (
            <div className="py-12 text-center rounded-[12px] bg-[#1C211D] border border-[#343B34]">
              <p className="text-[14px] text-[#A6ADA2]">No matching tracks found.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredAndSorted.map((track) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  isActive={track.id === currentTrackId}
                  isPlaying={isPlaying}
                  onPlay={() =>
                    void playTrack(
                      track.id,
                      filteredAndSorted.map((t) => t.id)
                    )
                  }
                  onMore={() => onSelectTrackMenu(track)}
                  onToggleFavorite={() => void toggleFavorite(track.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

