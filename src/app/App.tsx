import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { ScreenRoute, Track } from '../types/music';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { useSettingsStore } from '../store/settingsStore';
import { useReducedMotionPref } from '../hooks/useReducedMotionPref';
import { ACCEPTED_AUDIO_EXTENSIONS } from '../utils/fileValidation';
import { ArtworkCropModal } from '../components/common/ArtworkCropModal';
import { ImportProgressBanner } from '../components/common/ImportProgressBanner';
import { PwaUpdatePrompt } from '../components/common/PwaUpdatePrompt';
import { TrackActionMenu } from '../components/common/TrackActionMenu';
import { BottomNav } from '../components/navigation/BottomNav';
import { MiniPlayer } from '../components/player/MiniPlayer';
import { NowPlayingModal } from '../components/player/NowPlayingModal';
import { QueueDrawer } from '../components/player/QueueDrawer';
import { AlbumsScreen } from '../features/albums/AlbumsScreen';
import { ArtistsScreen } from '../features/artists/ArtistsScreen';
import { HomeScreen } from '../features/home/HomeScreen';
import { PlaylistsScreen } from '../features/playlists/PlaylistsScreen';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { AllSongsScreen } from '../features/songs/AllSongsScreen';

export function App() {
  const [route, setRoute] = useState<ScreenRoute>({ tab: 'home' });
  const [songsFavoritesPreset, setSongsFavoritesPreset] = useState(false);
  const [songsAutoFocusSearch, setSongsAutoFocusSearch] = useState(false);
  const [selectedTrackMenu, setSelectedTrackMenu] = useState<Track | null>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotionPref();

  const hydrateSettings = useSettingsStore((s) => s.hydrate);
  const hydrateLibrary = useLibraryStore((s) => s.hydrate);
  const importFiles = useLibraryStore((s) => s.importFiles);
  const initPlayer = usePlayerStore((s) => s.initPlayer);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);

  useEffect(() => {
    const boot = async () => {
      await hydrateSettings();
      await hydrateLibrary();
      await initPlayer();
    };
    void boot();
  }, [hydrateSettings, hydrateLibrary, initPlayer]);

  // Global keyboard shortcuts (desktop)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        void usePlayerStore.getState().togglePlayPause();
      } else if (e.code === 'ArrowRight') {
        const st = usePlayerStore.getState();
        if (st.currentTrackId) st.seek(st.currentTime + 5);
      } else if (e.code === 'ArrowLeft') {
        const st = usePlayerStore.getState();
        if (st.currentTrackId) st.seek(st.currentTime - 5);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const triggerImportPicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void importFiles(e.target.files);
      e.target.value = '';
    }
  };

  const navigate = (nextRoute: ScreenRoute) => {
    setSongsFavoritesPreset(false);
    setSongsAutoFocusSearch(false);
    setRoute(nextRoute);
    scrollContainerRef.current?.scrollTo({ top: 0 });
  };

  const openSearch = () => {
    setSongsFavoritesPreset(false);
    setSongsAutoFocusSearch(true);
    setRoute({ tab: 'songs' });
    scrollContainerRef.current?.scrollTo({ top: 0 });
  };

  const openFavorites = () => {
    setSongsFavoritesPreset(true);
    setSongsAutoFocusSearch(false);
    setRoute({ tab: 'songs' });
    scrollContainerRef.current?.scrollTo({ top: 0 });
  };

  const bottomPaddingClass = currentTrackId
    ? 'pb-[calc(var(--bottom-nav-height)+var(--mini-player-height)+var(--safe-bottom)+56px)]'
    : 'pb-[calc(var(--bottom-nav-height)+var(--safe-bottom)+40px)]';

  const routeKey =
    route.tab +
    ('playlistId' in route && route.playlistId ? `-${route.playlistId}` : '') +
    ('albumKey' in route && route.albumKey ? `-${route.albumKey}` : '') +
    ('artistName' in route && route.artistName ? `-${route.artistName}` : '');

  return (
    <div
      className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[var(--bg-main)] text-[var(--text-primary)] relative"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFiles(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDraggingFiles(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFiles(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          void importFiles(e.dataTransfer.files);
        }
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={ACCEPTED_AUDIO_EXTENSIONS}
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />

      {isDraggingFiles && (
        <div className="fixed inset-0 z-[var(--z-toast)] bg-[var(--bg-main)]/92 border-2 border-dashed border-[var(--accent-primary)] flex items-center justify-center p-6 pointer-events-none">
          <div className="text-center">
            <p className="text-[18px] font-semibold text-[var(--text-primary)]">
              Drop audio files to import
            </p>
            <p className="text-[13px] text-[var(--text-secondary)] mt-1">
              Stored locally on your device in IndexedDB
            </p>
          </div>
        </div>
      )}

      <ImportProgressBanner />
      <PwaUpdatePrompt />

      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <main
          className={`max-w-3xl w-full mx-auto px-4 pt-[calc(var(--safe-top)+14px)] ${bottomPaddingClass}`}
        >
          <motion.div
            key={routeKey}
            initial={reducedMotion ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
              {route.tab === 'home' && (
                <HomeScreen
                  onImportClick={triggerImportPicker}
                  onNavigate={navigate}
                  onOpenSearch={openSearch}
                  onOpenFavorites={openFavorites}
                  onSelectTrackMenu={setSelectedTrackMenu}
                />
              )}

              {route.tab === 'songs' && (
                <AllSongsScreen
                  key={`songs-${songsFavoritesPreset}-${songsAutoFocusSearch}`}
                  onImportClick={triggerImportPicker}
                  onSelectTrackMenu={setSelectedTrackMenu}
                  initialFavoritesOnly={songsFavoritesPreset}
                  autoFocusSearch={songsAutoFocusSearch}
                />
              )}

              {route.tab === 'playlists' && (
                <PlaylistsScreen
                  selectedPlaylistId={route.playlistId}
                  onNavigate={navigate}
                  onSelectTrackMenu={setSelectedTrackMenu}
                />
              )}

              {route.tab === 'albums' && (
                <AlbumsScreen
                  selectedAlbumKey={route.albumKey}
                  onNavigate={navigate}
                  onSelectTrackMenu={setSelectedTrackMenu}
                />
              )}

              {route.tab === 'artists' && (
                <ArtistsScreen
                  selectedArtistName={route.artistName}
                  onNavigate={navigate}
                  onSelectTrackMenu={setSelectedTrackMenu}
                />
              )}

              {route.tab === 'settings' && (
                <SettingsScreen onImportClick={triggerImportPicker} />
              )}
          </motion.div>
        </main>
      </div>

      <MiniPlayer />
      <BottomNav activeTab={route.tab} onNavigate={navigate} />
      <NowPlayingModal />
      <QueueDrawer />
      <TrackActionMenu
        track={selectedTrackMenu}
        onClose={() => setSelectedTrackMenu(null)}
      />
      <ArtworkCropModal />
    </div>
  );
}

export default App;
