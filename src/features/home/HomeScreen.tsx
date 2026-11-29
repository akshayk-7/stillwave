import {
  Disc3,
  FolderPlus,
  Heart,
  ListMusic,
  Music,
  Play,
  Plus,
  Search,
  Settings,
  Users,
} from 'lucide-react';
import type { ScreenRoute, Track } from '../../types/music';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { pluralize } from '../../utils/formatTime';
import { ArtworkImage } from '../../components/common/ArtworkImage';
import { EmptyLibraryState } from '../../components/common/EmptyLibraryState';
import { TrackRow } from '../../components/library/TrackRow';

interface HomeScreenProps {
  onImportClick: () => void;
  onNavigate: (route: ScreenRoute) => void;
  onOpenSearch: () => void;
  onOpenFavorites: () => void;
  onSelectTrackMenu: (track: Track) => void;
}

export function HomeScreen({
  onImportClick,
  onNavigate,
  onOpenSearch,
  onOpenFavorites,
  onSelectTrackMenu,
}: HomeScreenProps) {
  const tracks = useLibraryStore((s) => s.tracks);
  const playlists = useLibraryStore((s) => s.playlists);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const setNowPlayingOpen = usePlayerStore((s) => s.setNowPlayingOpen);

  const favoritesCount = tracks.filter((t) => t.isFavorite).length;
  const albumCount = new Set(tracks.map((t) => `${t.album}::${t.artist}`)).size;
  const artistCount = new Set(tracks.map((t) => t.artist)).size;

  const recentlyAdded = [...tracks]
    .sort((a, b) => b.addedAt - a.addedAt)
    .slice(0, 8);

  const recentlyPlayed = tracks
    .filter((t) => t.lastPlayedAt !== null)
    .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))
    .slice(0, 5);

  const continueTrack =
    tracks.find((t) => t.id === currentTrackId) ?? recentlyPlayed[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight text-[#F0EEE6]">
            Analog Afterhours
          </h1>
          <p className="text-[12px] text-[#8D9984] flex items-center gap-1.5 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#8D9984]" />
            <span>Offline • {pluralize(tracks.length, 'song')}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onImportClick}
            aria-label="Import music"
            className="w-10 h-10 rounded-[10px] bg-[#1C211D] border border-[#343B34] flex items-center justify-center text-[#B18A5A] hover:border-[#B18A5A] transition-colors"
          >
            <FolderPlus size={18} />
          </button>
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search library"
            className="w-10 h-10 rounded-[10px] bg-[#1C211D] border border-[#343B34] flex items-center justify-center text-[#A6ADA2] hover:text-[#F0EEE6] transition-colors"
          >
            <Search size={18} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ tab: 'settings' })}
            aria-label="Settings"
            className="w-10 h-10 rounded-[10px] bg-[#1C211D] border border-[#343B34] flex items-center justify-center text-[#A6ADA2] hover:text-[#F0EEE6] transition-colors"
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      {tracks.length === 0 ? (
        <EmptyLibraryState onImportClick={onImportClick} />
      ) : (
        <>
          {/* Continue Listening */}
          {continueTrack && (
            <section aria-label="Continue Listening">
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-[14px] bg-[#1C211D] border border-[#343B34]">
                <button
                  type="button"
                  onClick={() => {
                    if (continueTrack.id === currentTrackId) {
                      setNowPlayingOpen(true);
                    } else {
                      void playTrack(continueTrack.id);
                    }
                  }}
                  className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                >
                  <ArtworkImage
                    src={continueTrack.artworkUrl}
                    alt={continueTrack.title}
                    sizeClass="w-14 h-14"
                    roundedClass="rounded-[10px]"
                    iconSize={22}
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-[#B18A5A] font-medium">
                      Continue Listening
                    </p>
                    <p className="text-[15px] font-semibold text-[#F0EEE6] truncate mt-0.5">
                      {continueTrack.title}
                    </p>
                    <p className="text-[12px] text-[#A6ADA2] truncate">
                      {continueTrack.artist}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void playTrack(continueTrack.id)}
                  aria-label={`Resume ${continueTrack.title}`}
                  className="w-11 h-11 rounded-full bg-[#B18A5A] text-[#141714] flex items-center justify-center shrink-0 active:scale-95 transition-transform"
                >
                  <Play size={18} fill="currentColor" className="ml-0.5" />
                </button>
              </div>
            </section>
          )}

          {/* Quick Access */}
          <section aria-label="Quick Access">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate({ tab: 'songs' })}
                className="flex flex-col items-start p-3.5 rounded-[12px] bg-[#252B25] border border-[#343B34] hover:border-[#42483F] text-left transition-colors"
              >
                <Music size={18} className="text-[#B18A5A] mb-2" />
                <span className="text-[13px] font-semibold text-[#F0EEE6]">All Songs</span>
                <span className="text-[11px] text-[#A6ADA2]">{tracks.length}</span>
              </button>

              <button
                type="button"
                onClick={onOpenFavorites}
                className="flex flex-col items-start p-3.5 rounded-[12px] bg-[#252B25] border border-[#343B34] hover:border-[#42483F] text-left transition-colors"
              >
                <Heart size={18} className="text-[#B18A5A] mb-2" />
                <span className="text-[13px] font-semibold text-[#F0EEE6]">Favourites</span>
                <span className="text-[11px] text-[#A6ADA2]">{favoritesCount}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ tab: 'albums' })}
                className="flex flex-col items-start p-3.5 rounded-[12px] bg-[#252B25] border border-[#343B34] hover:border-[#42483F] text-left transition-colors"
              >
                <Disc3 size={18} className="text-[#8D9984] mb-2" />
                <span className="text-[13px] font-semibold text-[#F0EEE6]">Albums</span>
                <span className="text-[11px] text-[#A6ADA2]">{albumCount}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ tab: 'artists' })}
                className="flex flex-col items-start p-3.5 rounded-[12px] bg-[#252B25] border border-[#343B34] hover:border-[#42483F] text-left transition-colors"
              >
                <Users size={18} className="text-[#8D9984] mb-2" />
                <span className="text-[13px] font-semibold text-[#F0EEE6]">Artists</span>
                <span className="text-[11px] text-[#A6ADA2]">{artistCount}</span>
              </button>
            </div>
          </section>

          {/* Recently Added */}
          {recentlyAdded.length > 0 && (
            <section aria-label="Recently Added">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[15px] font-semibold text-[#F0EEE6]">Recently Added</h2>
                <button
                  type="button"
                  onClick={() => onNavigate({ tab: 'songs' })}
                  className="text-[12px] text-[#B18A5A] hover:underline"
                >
                  See all
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
                {recentlyAdded.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => void playTrack(track.id)}
                    className="w-[124px] shrink-0 text-left group"
                  >
                    <ArtworkImage
                      src={track.artworkUrl}
                      alt={track.title}
                      sizeClass="w-[124px] h-[124px]"
                      roundedClass="rounded-[12px]"
                      iconSize={28}
                    />
                    <p className="text-[13px] font-medium text-[#F0EEE6] truncate mt-2 group-hover:text-[#B18A5A] transition-colors">
                      {track.title}
                    </p>
                    <p className="text-[11px] text-[#A6ADA2] truncate">{track.artist}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* My Playlists */}
          <section aria-label="My Playlists">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[15px] font-semibold text-[#F0EEE6]">My Playlists</h2>
              <button
                type="button"
                onClick={() => onNavigate({ tab: 'playlists' })}
                className="inline-flex items-center gap-1 text-[12px] text-[#B18A5A] hover:underline"
              >
                <Plus size={14} />
                <span>Manage</span>
              </button>
            </div>

            {playlists.length === 0 ? (
              <div className="p-4 rounded-[12px] bg-[#1C211D] border border-[#343B34] flex items-center justify-between">
                <p className="text-[13px] text-[#A6ADA2]">No playlists created yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate({ tab: 'playlists' })}
                  className="text-[12px] font-medium text-[#B18A5A]"
                >
                  Create one
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {playlists.slice(0, 4).map((pl) => {
                  const firstTrack = tracks.find((t) => t.id === pl.trackIds[0]);
                  return (
                    <div
                      key={pl.id}
                      className="flex items-center gap-3 p-2.5 rounded-[12px] bg-[#1C211D] border border-[#343B34]"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ tab: 'playlists', playlistId: pl.id })
                        }
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        {firstTrack?.artworkUrl ? (
                          <ArtworkImage
                            src={firstTrack.artworkUrl}
                            alt={pl.name}
                            sizeClass="w-11 h-11"
                            roundedClass="rounded-[8px]"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-[8px] bg-[#252B25] border border-[#343B34] flex items-center justify-center text-[#8D9984] shrink-0">
                            <ListMusic size={18} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-[#F0EEE6] truncate">
                            {pl.name}
                          </p>
                          <p className="text-[12px] text-[#A6ADA2]">
                            {pluralize(pl.trackIds.length, 'song')}
                          </p>
                        </div>
                      </button>
                      {pl.trackIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => void playTrack(pl.trackIds[0], pl.trackIds)}
                          aria-label={`Play ${pl.name}`}
                          className="w-9 h-9 rounded-full bg-[#252B25] border border-[#343B34] flex items-center justify-center text-[#F0EEE6] hover:border-[#B18A5A]"
                        >
                          <Play size={15} className="ml-0.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recently Played */}
          {recentlyPlayed.length > 0 && (
            <section aria-label="Recently Played">
              <h2 className="text-[15px] font-semibold text-[#F0EEE6] mb-2">
                Recently Played
              </h2>
              <div className="space-y-1">
                {recentlyPlayed.map((track) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    isActive={track.id === currentTrackId}
                    isPlaying={isPlaying}
                    onPlay={() => void playTrack(track.id)}
                    onMore={() => onSelectTrackMenu(track)}
                    onToggleFavorite={() => void toggleFavorite(track.id)}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

