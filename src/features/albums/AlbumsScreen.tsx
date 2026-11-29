import { ArrowLeft, Disc3, Play } from 'lucide-react';
import { useMemo } from 'react';
import type { AlbumSummary, ScreenRoute, Track } from '../../types/music';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { pluralize } from '../../utils/formatTime';
import { ArtworkImage } from '../../components/common/ArtworkImage';
import { TrackRow } from '../../components/library/TrackRow';

interface AlbumsScreenProps {
  selectedAlbumKey?: string;
  onNavigate: (route: ScreenRoute) => void;
  onSelectTrackMenu: (track: Track) => void;
}

export function AlbumsScreen({
  selectedAlbumKey,
  onNavigate,
  onSelectTrackMenu,
}: AlbumsScreenProps) {
  const tracks = useLibraryStore((s) => s.tracks);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const albums = useMemo<AlbumSummary[]>(() => {
    const map = new Map<string, AlbumSummary>();
    for (const track of tracks) {
      const key = `${track.album}::${track.artist}`;
      const existing = map.get(key);
      if (existing) {
        existing.trackIds.push(track.id);
        if (!existing.artworkUrl && track.artworkUrl) {
          existing.artworkUrl = track.artworkUrl;
        }
      } else {
        map.set(key, {
          key,
          title: track.album || 'Unknown Album',
          artist: track.artist || 'Unknown Artist',
          artworkUrl: track.artworkUrl,
          trackIds: [track.id],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.title.localeCompare(b.title));
  }, [tracks]);

  const activeAlbum = selectedAlbumKey
    ? albums.find((a) => a.key === selectedAlbumKey)
    : undefined;

  if (activeAlbum) {
    const trackMap = new Map(tracks.map((t) => [t.id, t]));
    const albumTracks = activeAlbum.trackIds
      .map((id) => trackMap.get(id))
      .filter((t): t is Track => Boolean(t));

    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => onNavigate({ tab: 'albums' })}
          className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft size={16} />
          <span>Albums</span>
        </button>

        <div className="flex items-center gap-4">
          <ArtworkImage
            src={activeAlbum.artworkUrl}
            alt={activeAlbum.title}
            sizeClass="w-20 h-20"
            roundedClass="rounded-[14px]"
            iconSize={28}
          />
          <div className="min-w-0 flex-1">
            <h1 className="text-[20px] font-semibold text-[var(--text-primary)] truncate">
              {activeAlbum.title}
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)] truncate">
              {activeAlbum.artist}
            </p>
            <p className="text-[12px] text-[var(--accent-primary)] mt-0.5">
              {pluralize(albumTracks.length, 'track')}
            </p>
          </div>
          {albumTracks.length > 0 && (
            <button
              type="button"
              onClick={() => void playTrack(albumTracks[0].id, activeAlbum.trackIds)}
              aria-label={`Play ${activeAlbum.title}`}
              className="w-11 h-11 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] flex items-center justify-center shrink-0 shadow-[var(--shadow-sm)]"
            >
              <Play size={18} fill="currentColor" className="ml-0.5" />
            </button>
          )}
        </div>

        <div className="space-y-1">
          {albumTracks.map((track) => (
            <TrackRow
              key={track.id}
              track={track}
              isActive={track.id === currentTrackId}
              isPlaying={isPlaying}
              onPlay={() => void playTrack(track.id, activeAlbum.trackIds)}
              onMore={() => onSelectTrackMenu(track)}
              onToggleFavorite={() => void toggleFavorite(track.id)}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between pt-1">
        <div>
          <button
            type="button"
            onClick={() => onNavigate({ tab: 'home' })}
            className="inline-flex items-center gap-1 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-1"
          >
            <ArrowLeft size={14} />
            <span>Home</span>
          </button>
          <h1 className="text-[20px] font-semibold text-[var(--text-primary)]">Albums</h1>
          <p className="text-[12px] text-[var(--text-secondary)]">
            {pluralize(albums.length, 'album')}
          </p>
        </div>
      </header>

      {albums.length === 0 ? (
        <div className="py-12 text-center rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]">
          <Disc3 size={28} className="mx-auto text-[var(--accent-secondary)] mb-3" />
          <p className="text-[14px] text-[var(--text-secondary)]">
            No albums in your library yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
          {albums.map((album) => (
            <button
              key={album.key}
              type="button"
              onClick={() => onNavigate({ tab: 'albums', albumKey: album.key })}
              className="text-left p-2.5 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/40 shadow-[var(--shadow-sm)] transition-colors"
            >
              <ArtworkImage
                src={album.artworkUrl}
                alt={album.title}
                sizeClass="w-full aspect-square"
                roundedClass="rounded-[10px]"
                iconSize={30}
              />
              <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate mt-2.5">
                {album.title}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {album.artist}
              </p>
              <p className="text-[11px] text-[var(--accent-primary)] mt-0.5">
                {pluralize(album.trackIds.length, 'track')}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
