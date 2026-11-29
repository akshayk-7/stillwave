import { ArrowLeft, Play, Users } from 'lucide-react';
import { useMemo } from 'react';
import type { ArtistSummary, ScreenRoute, Track } from '../../types/music';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { pluralize } from '../../utils/formatTime';
import { ArtworkImage } from '../../components/common/ArtworkImage';
import { TrackRow } from '../../components/library/TrackRow';

interface ArtistsScreenProps {
  selectedArtistName?: string;
  onNavigate: (route: ScreenRoute) => void;
  onSelectTrackMenu: (track: Track) => void;
}

export function ArtistsScreen({
  selectedArtistName,
  onNavigate,
  onSelectTrackMenu,
}: ArtistsScreenProps) {
  const tracks = useLibraryStore((s) => s.tracks);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const artists = useMemo<ArtistSummary[]>(() => {
    const map = new Map<
      string,
      { trackIds: string[]; albums: Set<string>; artworkUrl?: string }
    >();

    for (const track of tracks) {
      const name = track.artist || 'Unknown Artist';
      const entry = map.get(name);
      if (entry) {
        entry.trackIds.push(track.id);
        entry.albums.add(track.album);
        if (!entry.artworkUrl && track.artworkUrl) {
          entry.artworkUrl = track.artworkUrl;
        }
      } else {
        map.set(name, {
          trackIds: [track.id],
          albums: new Set([track.album]),
          artworkUrl: track.artworkUrl,
        });
      }
    }

    return Array.from(map.entries())
      .map(([name, data]) => ({
        name,
        trackIds: data.trackIds,
        albumCount: data.albums.size,
        artworkUrl: data.artworkUrl,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [tracks]);

  const activeArtist = selectedArtistName
    ? artists.find((a) => a.name === selectedArtistName)
    : undefined;

  if (activeArtist) {
    const trackMap = new Map(tracks.map((t) => [t.id, t]));
    const artistTracks = activeArtist.trackIds
      .map((id) => trackMap.get(id))
      .filter((t): t is Track => Boolean(t));

    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => onNavigate({ tab: 'artists' })}
          className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft size={16} />
          <span>Artists</span>
        </button>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <ArtworkImage
              src={activeArtist.artworkUrl}
              alt={activeArtist.name}
              sizeClass="w-16 h-16"
              roundedClass="rounded-full"
              iconSize={24}
            />
            <div className="min-w-0">
              <h1 className="text-[20px] font-semibold text-[var(--text-primary)] truncate">
                {activeArtist.name}
              </h1>
              <p className="text-[12px] text-[var(--text-secondary)]">
                {pluralize(artistTracks.length, 'song')} •{' '}
                {pluralize(activeArtist.albumCount, 'album')}
              </p>
            </div>
          </div>

          {artistTracks.length > 0 && (
            <button
              type="button"
              onClick={() =>
                void playTrack(artistTracks[0].id, activeArtist.trackIds)
              }
              aria-label={`Play ${activeArtist.name}`}
              className="w-11 h-11 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] flex items-center justify-center shrink-0 shadow-[var(--shadow-sm)]"
            >
              <Play size={18} fill="currentColor" className="ml-0.5" />
            </button>
          )}
        </div>

        <div className="space-y-1">
          {artistTracks.map((track) => (
            <TrackRow
              key={track.id}
              track={track}
              isActive={track.id === currentTrackId}
              isPlaying={isPlaying}
              subtitle={track.album}
              onPlay={() => void playTrack(track.id, activeArtist.trackIds)}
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
      <header className="pt-1">
        <button
          type="button"
          onClick={() => onNavigate({ tab: 'home' })}
          className="inline-flex items-center gap-1 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-1"
        >
          <ArrowLeft size={14} />
          <span>Home</span>
        </button>
        <h1 className="text-[20px] font-semibold text-[var(--text-primary)]">Artists</h1>
        <p className="text-[12px] text-[var(--text-secondary)]">
          {pluralize(artists.length, 'artist')}
        </p>
      </header>

      {artists.length === 0 ? (
        <div className="py-12 text-center rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]">
          <Users size={28} className="mx-auto text-[var(--accent-secondary)] mb-3" />
          <p className="text-[14px] text-[var(--text-secondary)]">
            No artists in your library yet.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {artists.map((artist) => (
            <button
              key={artist.name}
              type="button"
              onClick={() => onNavigate({ tab: 'artists', artistName: artist.name })}
              className="w-full flex items-center gap-3 p-3 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/40 text-left shadow-[var(--shadow-sm)] transition-colors"
            >
              <ArtworkImage
                src={artist.artworkUrl}
                alt={artist.name}
                sizeClass="w-12 h-12"
                roundedClass="rounded-full"
                iconSize={18}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
                  {artist.name}
                </p>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  {pluralize(artist.trackIds.length, 'song')} •{' '}
                  {pluralize(artist.albumCount, 'album')}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
