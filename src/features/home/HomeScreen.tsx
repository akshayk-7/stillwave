import {
  Disc3,
  FolderPlus,
  Heart,
  ListMusic,
  Music,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import type { ScreenRoute, Track } from '../../types/music';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { formatDuration, pluralize } from '../../utils/formatTime';
import { getTimeGreeting } from '../../utils/greeting';
import { ArtworkImage } from '../../components/common/ArtworkImage';
import { EmptyLibraryState } from '../../components/common/EmptyLibraryState';
import {
  CoverflowCarousel,
  type CoverflowItem,
} from '../../components/library/CoverflowCarousel';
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
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const setNowPlayingOpen = usePlayerStore((s) => s.setNowPlayingOpen);
  const reducedMotion = useReducedMotionPref();

  const [now, setNow] = useState(() => new Date());

  // Keep greeting accurate if app stays open across a time-of-day boundary
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const favoritesCount = tracks.filter((t) => t.isFavorite).length;
  const albumCount = new Set(tracks.map((t) => `${t.album}::${t.artist}`)).size;
  const artistCount = new Set(tracks.map((t) => t.artist)).size;

  const recentlyAdded = useMemo(
    () => [...tracks].sort((a, b) => b.addedAt - a.addedAt).slice(0, 8),
    [tracks]
  );

  const recentlyPlayed = useMemo(
    () =>
      tracks
        .filter((t) => t.lastPlayedAt !== null)
        .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))
        .slice(0, 5),
    [tracks]
  );

  const continueTrack =
    tracks.find((t) => t.id === currentTrackId) ?? recentlyPlayed[0] ?? null;

  const isContinueActive = continueTrack?.id === currentTrackId;
  const continueProgress =
    isContinueActive && duration > 0
      ? Math.min(100, (currentTime / duration) * 100)
      : 0;

  const greeting = getTimeGreeting(now, Boolean(continueTrack), tracks.length);

  // Build real-library items for 3D Coverflow (Albums first, fallback to Tracks if single album)
  const coverflowItems = useMemo<CoverflowItem[]>(() => {
    const albumMap = new Map<
      string,
      { title: string; artist: string; artworkUrl?: string; trackIds: string[] }
    >();

    for (const track of tracks) {
      const key = `${track.album}::${track.artist}`;
      const existing = albumMap.get(key);
      if (existing) {
        existing.trackIds.push(track.id);
        if (!existing.artworkUrl && track.artworkUrl) {
          existing.artworkUrl = track.artworkUrl;
        }
      } else {
        albumMap.set(key, {
          title: track.album || 'Unknown Album',
          artist: track.artist || 'Unknown Artist',
          artworkUrl: track.artworkUrl,
          trackIds: [track.id],
        });
      }
    }

    if (albumMap.size >= 2) {
      return Array.from(albumMap.entries()).map(([key, album]) => ({
        id: `album-${key}`,
        title: album.title,
        subtitle: album.artist,
        meta: pluralize(album.trackIds.length, 'track'),
        artworkUrl: album.artworkUrl,
        onPlay: () => void playTrack(album.trackIds[0], album.trackIds),
        onOpen: () => onNavigate({ tab: 'albums', albumKey: key }),
      }));
    }

    return tracks.slice(0, 12).map((t) => ({
      id: `track-${t.id}`,
      title: t.title,
      subtitle: t.artist,
      meta: formatDuration(t.duration),
      artworkUrl: t.artworkUrl,
      onPlay: () => void playTrack(t.id),
      onOpen: () => {
        if (t.id === currentTrackId) {
          setNowPlayingOpen(true);
        } else {
          void playTrack(t.id);
        }
      },
    }));
  }, [tracks, currentTrackId, onNavigate, playTrack, setNowPlayingOpen]);

  return (
    <div className="space-y-6">
      {/* A. Compact Greeting Header */}
      <header className="flex items-start justify-between gap-3 pt-1">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-primary)]">
              Analog Afterhours
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">•</span>
            <span className="text-[11px] text-[var(--text-secondary)]">
              {pluralize(tracks.length, 'song')}
            </span>
          </div>
          <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-tight text-[var(--text-primary)] leading-snug">
            {greeting.heading}
          </h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            {greeting.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 pt-1">
          <button
            type="button"
            onClick={onImportClick}
            aria-label="Import music"
            className="w-9 h-9 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] flex items-center justify-center text-[var(--accent-primary)] hover:border-[var(--accent-primary)] transition-colors"
          >
            <FolderPlus size={17} />
          </button>
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search library"
            className="w-9 h-9 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Search size={17} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ tab: 'settings' })}
            aria-label="Settings"
            className="w-9 h-9 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Settings size={17} />
          </button>
        </div>
      </header>

      {tracks.length === 0 ? (
        <EmptyLibraryState onImportClick={onImportClick} />
      ) : (
        <>
          {/* B. Continue Listening */}
          {continueTrack && (
            <motion.section
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              aria-label="Continue Listening"
            >
              <div className="p-3.5 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (isContinueActive) {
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
                      sizeClass="w-13 h-13"
                      roundedClass="rounded-[12px]"
                      iconSize={22}
                    />
                    <div className="min-w-0">
                      <p className="text-[10.5px] uppercase tracking-wider text-[var(--accent-primary)] font-semibold">
                        Continue Listening
                      </p>
                      <p className="text-[15px] font-semibold text-[var(--text-primary)] truncate mt-0.5">
                        {continueTrack.title}
                      </p>
                      <p className="text-[12px] text-[var(--text-secondary)] truncate">
                        {continueTrack.artist}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (isContinueActive) {
                        void togglePlayPause();
                      } else {
                        void playTrack(continueTrack.id);
                      }
                    }}
                    aria-label={
                      isContinueActive && isPlaying
                        ? `Pause ${continueTrack.title}`
                        : `Play ${continueTrack.title}`
                    }
                    className="w-11 h-11 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] flex items-center justify-center shrink-0 shadow-[var(--shadow-sm)] active:scale-95 transition-transform"
                  >
                    {isContinueActive && isPlaying ? (
                      <Pause size={17} fill="currentColor" />
                    ) : (
                      <Play size={17} fill="currentColor" className="ml-0.5" />
                    )}
                  </button>
                </div>

                {isContinueActive && (
                  <div className="flex items-center gap-2.5">
                    <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
                      {formatDuration(currentTime)}
                    </span>
                    <div className="flex-1 h-1 rounded-full bg-[var(--progress-track)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--accent-primary)] transition-[width] duration-200"
                        style={{ width: `${continueProgress}%` }}
                      />
                    </div>
                    <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
                      {formatDuration(duration)}
                    </span>
                  </div>
                )}
              </div>
            </motion.section>
          )}

          {/* C. Music Discovery — Horizontal 3D Coverflow Carousel */}
          {coverflowItems.length > 0 && (
            <section aria-label="Discover Library">
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                  In Rotation
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate({ tab: 'albums' })}
                  className="text-[12px] font-medium text-[var(--accent-primary)] hover:underline"
                >
                  Browse Albums
                </button>
              </div>
              <CoverflowCarousel items={coverflowItems} />
            </section>
          )}

          {/* D. Library Overview */}
          <section aria-label="Library Overview">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate({ tab: 'songs' })}
                className="flex flex-col items-start p-3.5 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] hover:border-[var(--accent-primary)]/40 text-left transition-colors"
              >
                <Music size={18} className="text-[var(--accent-primary)] mb-2" />
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                  All Songs
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {tracks.length}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenFavorites}
                className="flex flex-col items-start p-3.5 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] hover:border-[var(--accent-primary)]/40 text-left transition-colors"
              >
                <Heart size={18} className="text-[var(--accent-warm)] mb-2" />
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                  Favourites
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {favoritesCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ tab: 'albums' })}
                className="flex flex-col items-start p-3.5 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] hover:border-[var(--accent-primary)]/40 text-left transition-colors"
              >
                <Disc3 size={18} className="text-[var(--accent-secondary)] mb-2" />
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                  Albums
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {albumCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ tab: 'artists' })}
                className="flex flex-col items-start p-3.5 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] hover:border-[var(--accent-primary)]/40 text-left transition-colors"
              >
                <Users size={18} className="text-[var(--accent-secondary)] mb-2" />
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                  Artists
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {artistCount}
                </span>
              </button>
            </div>
          </section>

          {/* E. Recently Added */}
          {recentlyAdded.length > 0 && (
            <section aria-label="Recently Added">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                  Recently Added
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate({ tab: 'songs' })}
                  className="text-[12px] font-medium text-[var(--accent-primary)] hover:underline"
                >
                  See All
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
                {recentlyAdded.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => void playTrack(track.id)}
                    className="w-[122px] shrink-0 text-left group"
                  >
                    <ArtworkImage
                      src={track.artworkUrl}
                      alt={track.title}
                      sizeClass="w-[122px] h-[122px]"
                      roundedClass="rounded-[12px]"
                      iconSize={26}
                    />
                    <p className="text-[13px] font-medium text-[var(--text-primary)] truncate mt-2 group-hover:text-[var(--accent-primary)] transition-colors">
                      {track.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      {track.artist}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* My Playlists */}
          <section aria-label="My Playlists">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                My Playlists
              </h2>
              <button
                type="button"
                onClick={() => onNavigate({ tab: 'playlists' })}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent-primary)] hover:underline"
              >
                <Plus size={14} />
                <span>Manage</span>
              </button>
            </div>

            {playlists.length === 0 ? (
              <div className="p-4 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] flex items-center justify-between">
                <p className="text-[13px] text-[var(--text-secondary)]">
                  No playlists created yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ tab: 'playlists' })}
                  className="text-[12px] font-semibold text-[var(--accent-primary)]"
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
                      className="flex items-center gap-3 p-2.5 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]"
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
                            roundedClass="rounded-[10px]"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-secondary)] shrink-0">
                            <ListMusic size={18} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-[var(--text-primary)] truncate">
                            {pl.name}
                          </p>
                          <p className="text-[12px] text-[var(--text-secondary)]">
                            {pluralize(pl.trackIds.length, 'song')}
                          </p>
                        </div>
                      </button>
                      {pl.trackIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => void playTrack(pl.trackIds[0], pl.trackIds)}
                          aria-label={`Play ${pl.name}`}
                          className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                        >
                          <Play size={14} className="ml-0.5" />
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
              <h2 className="text-[15px] font-semibold text-[var(--text-primary)] mb-2">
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
