import {
  ArrowUpDown,
  CircleDot,
  FolderPlus,
  Heart,
  List,
  Search,
  Shuffle,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SortField, SortOrder, Track } from '../../types/music';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { useSettingsStore } from '../../store/settingsStore';
import { pluralize } from '../../utils/formatTime';
import { EmptyLibraryState } from '../../components/common/EmptyLibraryState';
import { CurvedSongCarousel } from '../../components/library/CurvedSongCarousel';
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

  const songsViewMode = useSettingsStore((s) => s.songsViewMode);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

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
          <h1 className="text-[24px] font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            Songs
          </h1>
          <p className="text-[12.5px] text-[var(--text-secondary)]">
            {pluralize(filteredAndSorted.length, 'track')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {tracks.length > 0 && (
            <div
              role="group"
              aria-label="Songs view mode"
              className="inline-flex rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-0.5"
            >
              <button
                type="button"
                onClick={() => void updateSettings({ songsViewMode: 'list' })}
                aria-pressed={songsViewMode === 'list'}
                title="Standard List"
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-[8px] text-[12px] font-medium transition-colors ${
                  songsViewMode === 'list'
                    ? 'bg-[var(--bg-card)] text-[var(--accent-primary)] shadow-[var(--shadow-sm)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <List size={14} />
              </button>
              <button
                type="button"
                onClick={() => void updateSettings({ songsViewMode: 'curved' })}
                aria-pressed={songsViewMode === 'curved'}
                title="Curved Carousel View"
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-[8px] text-[12px] font-medium transition-colors ${
                  songsViewMode === 'curved'
                    ? 'bg-[var(--bg-card)] text-[var(--accent-primary)] shadow-[var(--shadow-sm)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <CircleDot size={14} />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onImportClick}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[13px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors shadow-[var(--shadow-sm)]"
          >
            <FolderPlus size={15} className="text-[var(--accent-primary)]" />
            <span>Import</span>
          </button>
        </div>
      </header>

      {tracks.length === 0 ? (
        <EmptyLibraryState onImportClick={onImportClick} />
      ) : (
        <>
          {/* Search Bar */}
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
            />
            <input
              type="search"
              value={query}
              autoFocus={autoFocusSearch}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, artist, or album..."
              aria-label="Search songs"
              className="w-full pl-10 pr-9 py-2.5 rounded-[12px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] outline-none shadow-[var(--shadow-sm)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-[12px] font-semibold border transition-colors ${
                  favoritesOnly
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Heart
                  size={13}
                  className={
                    favoritesOnly
                      ? 'text-[var(--accent-warm)] fill-[var(--accent-warm)]'
                      : ''
                  }
                />
                <span>Favourites</span>
              </button>

              <button
                type="button"
                onClick={handleShuffleAll}
                disabled={filteredAndSorted.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-[12px] font-semibold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-40 transition-colors"
              >
                <Shuffle size={13} className="text-[var(--accent-primary)]" />
                <span>Shuffle</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={sortField}
                onChange={(e) => setSortField(e.target.value as SortField)}
                aria-label="Sort songs by"
                className="px-2.5 py-1.5 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[12px] font-medium text-[var(--text-primary)]"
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
                className="p-2 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <ArrowUpDown size={14} />
              </button>
            </div>
          </div>

          {/* Track View: Standard List (Default, Ref 2) or Curved Carousel */}
          {filteredAndSorted.length === 0 ? (
            <div className="py-12 text-center rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-subtle)]">
              <p className="text-[14px] text-[var(--text-secondary)]">
                No matching tracks found.
              </p>
            </div>
          ) : songsViewMode === 'curved' ? (
            <CurvedSongCarousel
              tracks={filteredAndSorted}
              currentTrackId={currentTrackId}
              isPlaying={isPlaying}
              onPlayTrack={(track) =>
                void playTrack(
                  track.id,
                  filteredAndSorted.map((t) => t.id)
                )
              }
              onMoreTrack={onSelectTrackMenu}
              onToggleFavorite={(track) => void toggleFavorite(track.id)}
            />
          ) : (
            <div className="rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] divide-y divide-[var(--border-subtle)] overflow-hidden">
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
