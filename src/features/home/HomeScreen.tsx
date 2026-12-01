import {
  ChevronRight,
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
import { BrandWordmark } from '../../components/common/BrandWordmark';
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
  const continueTotal = isContinueActive ? duration : (continueTrack?.duration ?? 0);
  const continueElapsed = isContinueActive ? currentTime : 0;
  const continueProgress =
    continueTotal > 0 ? Math.min(100, (continueElapsed / continueTotal) * 100) : 0;

  const greeting = getTimeGreeting(now, Boolean(continueTrack), tracks.length);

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
        meta: pluralize(album.trackIds.length, 'song'),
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
    <div className="space-y-5">
      {/* Header: Wordmark + Tagline Left, Compact Outline Icons Right */}
      <header className="flex items-center justify-between gap-3 pt-1">
        <BrandWordmark size="md" showTagline />

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onImportClick}
            aria-label="Import music"
            title="Import music"
            className="w-9 h-9 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
          >
            <FolderPlus size={17} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search library"
            title="Search"
            className="w-9 h-9 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Search size={17} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ tab: 'settings' })}
            aria-label="Settings"
            title="Settings"
            className="w-9 h-9 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Settings size={17} strokeWidth={1.8} />
          </button>
        </div>
      </header>

      {/* Greeting Section */}
      <section aria-label="Greeting" className="relative">
        <h1 className="text-[24px] sm:text-[26px] font-bold tracking-tight text-[var(--text-primary)] leading-tight">
          {greeting.heading}
        </h1>
        <p className="text-[13.5px] text-[var(--text-secondary)] mt-0.5">
          {tracks.length > 0 ? 'Pick up where you left off.' : greeting.subtitle}
        </p>
      </section>

      {tracks.length === 0 ? (
        <EmptyLibraryState onImportClick={onImportClick} />
      ) : (
        <>
          {/* Continue Listening Card */}
          {continueTrack && (
            <motion.section
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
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
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                  >
                    <ArtworkImage
                      src={continueTrack.artworkUrl}
                      alt={continueTrack.title}
                      sizeClass="w-12 h-12"
                      roundedClass="rounded-[10px]"
                      iconSize={20}
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[var(--accent-primary)]">
                        Continue Listening
                      </p>
                      <p className="text-[14.5px] font-semibold text-[var(--text-primary)] truncate">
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
                    className="w-10 h-10 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] flex items-center justify-center shrink-0 shadow-[var(--shadow-sm)] active:scale-95 transition-transform"
                  >
                    {isContinueActive && isPlaying ? (
                      <Pause size={16} fill="currentColor" />
                    ) : (
                      <Play size={16} fill="currentColor" className="ml-0.5" />
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="relative flex-1 h-1.5 rounded-full bg-[var(--progress-track)] overflow-visible">
                    <div
                      className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-200"
                      style={{ width: `${continueProgress}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[var(--text-secondary)] tabular-nums shrink-0">
                    {formatDuration(continueElapsed)} / {formatDuration(continueTotal)}
                  </span>
                </div>
              </div>
            </motion.section>
          )}

          {/* In Rotation — Horizontal Coverflow */}
          {coverflowItems.length > 0 && (
            <section aria-label="In Rotation">
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                  In Rotation
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate({ tab: 'albums' })}
                  className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  <span>Browse Albums</span>
                  <ChevronRight size={14} />
                </button>
              </div>
              <CoverflowCarousel items={coverflowItems} />
            </section>
          )}

          {/* Library Shortcuts — 4 Compact Cards in One Row */}
          <section aria-label="Library Shortcuts">
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => onNavigate({ tab: 'songs' })}
                className="flex flex-col items-center justify-center py-3 px-1.5 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] hover:border-[var(--accent-primary)]/40 text-center transition-colors"
              >
                <span className="w-8 h-8 rounded-[10px] bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent-primary)] mb-1.5">
                  <Music size={16} />
                </span>
                <span className="text-[11.5px] font-semibold text-[var(--text-primary)] truncate w-full">
                  All Songs
                </span>
                <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {tracks.length}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenFavorites}
                className="flex flex-col items-center justify-center py-3 px-1.5 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] hover:border-[var(--accent-primary)]/40 text-center transition-colors"
              >
                <span className="w-8 h-8 rounded-[10px] bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--accent-warm)] mb-1.5">
                  <Heart size={16} fill="currentColor" />
                </span>
                <span className="text-[11.5px] font-semibold text-[var(--text-primary)] truncate w-full">
                  Favourites
                </span>
                <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {favoritesCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ tab: 'albums' })}
                className="flex flex-col items-center justify-center py-3 px-1.5 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] hover:border-[var(--accent-primary)]/40 text-center transition-colors"
              >
                <span className="w-8 h-8 rounded-[10px] bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent-primary)] mb-1.5">
                  <Disc3 size={16} />
                </span>
                <span className="text-[11.5px] font-semibold text-[var(--text-primary)] truncate w-full">
                  Albums
                </span>
                <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {albumCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ tab: 'artists' })}
                className="flex flex-col items-center justify-center py-3 px-1.5 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] hover:border-[var(--accent-primary)]/40 text-center transition-colors"
              >
                <span className="w-8 h-8 rounded-[10px] bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--accent-teal)] mb-1.5">
                  <Users size={16} />
                </span>
                <span className="text-[11.5px] font-semibold text-[var(--text-primary)] truncate w-full">
                  Artists
                </span>
                <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {artistCount}
                </span>
              </button>
            </div>
          </section>

          {/* Recently Added */}
          {recentlyAdded.length > 0 && (
            <section aria-label="Recently Added">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                  Recently Added
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate({ tab: 'songs' })}
                  className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  <span>See All</span>
                  <ChevronRight size={14} />
                </button>
              </div>
              <div
                className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1"
                style={{ touchAction: 'pan-x pan-y' }}
              >
                {recentlyAdded.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => void playTrack(track.id)}
                    className="w-[112px] shrink-0 text-left group"
                  >
                    <ArtworkImage
                      src={track.artworkUrl}
                      alt={track.title}
                      sizeClass="w-[112px] h-[112px]"
                      roundedClass="rounded-[12px]"
                      iconSize={24}
                    />
                    <p className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate mt-1.5 group-hover:text-[var(--accent-primary)] transition-colors">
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
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                My Playlists
              </h2>
              <button
                type="button"
                onClick={() => onNavigate({ tab: 'playlists' })}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-primary)] hover:underline"
              >
                <Plus size={14} />
                <span>Manage</span>
              </button>
            </div>

            {playlists.length === 0 ? (
              <div className="p-3.5 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] flex items-center justify-between">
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
                          <div className="w-11 h-11 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-primary)] shrink-0">
                            <ListMusic size={18} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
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
              <h2 className="text-[16px] font-bold text-[var(--text-primary)] mb-2">
                Recently Played
              </h2>
              <div className="rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] divide-y divide-[var(--border-subtle)] overflow-hidden">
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
