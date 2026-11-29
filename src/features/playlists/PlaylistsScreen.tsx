import {
  ArrowLeft,
  Check,
  Edit3,
  ListMusic,
  Play,
  Plus,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { ScreenRoute, Track } from '../../types/music';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { pluralize } from '../../utils/formatTime';
import { ArtworkImage } from '../../components/common/ArtworkImage';
import { TrackRow } from '../../components/library/TrackRow';

interface PlaylistsScreenProps {
  selectedPlaylistId?: string;
  onNavigate: (route: ScreenRoute) => void;
  onSelectTrackMenu: (track: Track) => void;
}

export function PlaylistsScreen({
  selectedPlaylistId,
  onNavigate,
  onSelectTrackMenu,
}: PlaylistsScreenProps) {
  const tracks = useLibraryStore((s) => s.tracks);
  const playlists = useLibraryStore((s) => s.playlists);
  const createPlaylist = useLibraryStore((s) => s.createPlaylist);
  const renamePlaylist = useLibraryStore((s) => s.renamePlaylist);
  const deletePlaylist = useLibraryStore((s) => s.deletePlaylist);
  const addTrackToPlaylist = useLibraryStore((s) => s.addTrackToPlaylist);
  const removeTrackFromPlaylist = useLibraryStore((s) => s.removeTrackFromPlaylist);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);

  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const [newName, setNewName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [showAddSongsModal, setShowAddSongsModal] = useState(false);

  const trackMap = new Map(tracks.map((t) => [t.id, t]));
  const activePlaylist = selectedPlaylistId
    ? playlists.find((p) => p.id === selectedPlaylistId)
    : undefined;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = await createPlaylist(newName);
    setNewName('');
    setIsCreating(false);
    onNavigate({ tab: 'playlists', playlistId: created.id });
  };

  if (activePlaylist) {
    const playlistTracks = activePlaylist.trackIds
      .map((id) => trackMap.get(id))
      .filter((t): t is Track => Boolean(t));

    const handleSaveRename = async () => {
      if (editingName && editingName.trim()) {
        await renamePlaylist(activePlaylist.id, editingName);
      }
      setEditingName(null);
    };

    const handleDeletePlaylist = async () => {
      await deletePlaylist(activePlaylist.id);
      onNavigate({ tab: 'playlists' });
    };

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate({ tab: 'playlists' })}
            className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft size={16} />
            <span>Playlists</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditingName(activePlaylist.name)}
              aria-label="Rename playlist"
              className="p-2 rounded-[8px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Edit3 size={15} />
            </button>
            <button
              type="button"
              onClick={() => void handleDeletePlaylist()}
              aria-label="Delete playlist"
              className="p-2 rounded-[8px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--danger)]"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {playlistTracks[0]?.artworkUrl ? (
            <ArtworkImage
              src={playlistTracks[0].artworkUrl}
              alt={activePlaylist.name}
              sizeClass="w-20 h-20"
              roundedClass="rounded-[14px]"
              iconSize={28}
            />
          ) : (
            <div className="w-20 h-20 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-secondary)] shrink-0">
              <ListMusic size={28} />
            </div>
          )}

          <div className="min-w-0 flex-1">
            {editingName !== null ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-[8px] bg-[var(--bg-card)] border border-[var(--accent-primary)] text-[15px] text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveRename()}
                  aria-label="Save name"
                  className="p-2 rounded-[8px] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                >
                  <Check size={15} />
                </button>
              </div>
            ) : (
              <h1 className="text-[20px] font-semibold text-[var(--text-primary)] truncate">
                {activePlaylist.name}
              </h1>
            )}
            <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
              {pluralize(playlistTracks.length, 'song')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={playlistTracks.length === 0}
            onClick={() =>
              void playTrack(
                playlistTracks[0].id,
                playlistTracks.map((t) => t.id)
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-[13px] disabled:opacity-40 shadow-[var(--shadow-sm)]"
          >
            <Play size={15} fill="currentColor" />
            <span>Play All</span>
          </button>

          <button
            type="button"
            disabled={playlistTracks.length === 0}
            onClick={() => {
              if (!usePlayerStore.getState().shuffle) {
                usePlayerStore.getState().toggleShuffle();
              }
              const idx = Math.floor(Math.random() * playlistTracks.length);
              void playTrack(
                playlistTracks[idx].id,
                playlistTracks.map((t) => t.id)
              );
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-medium text-[13px] disabled:opacity-40"
          >
            <Shuffle size={15} className="text-[var(--accent-primary)]" />
            <span>Shuffle</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddSongsModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-medium text-[13px] hover:border-[var(--accent-primary)]"
          >
            <Plus size={15} />
            <span>Add Songs</span>
          </button>
        </div>

        {playlistTracks.length === 0 ? (
          <div className="py-10 text-center rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            <p className="text-[13px] text-[var(--text-secondary)]">
              This playlist has no songs yet.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {playlistTracks.map((track) => (
              <div key={track.id} className="flex items-center gap-1">
                <div className="flex-1 min-w-0">
                  <TrackRow
                    track={track}
                    isActive={track.id === currentTrackId}
                    isPlaying={isPlaying}
                    onPlay={() =>
                      void playTrack(
                        track.id,
                        playlistTracks.map((t) => t.id)
                      )
                    }
                    onMore={() => onSelectTrackMenu(track)}
                    onToggleFavorite={() => void toggleFavorite(track.id)}
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void removeTrackFromPlaylist(activePlaylist.id, track.id)
                  }
                  aria-label={`Remove ${track.title} from playlist`}
                  className="p-2 text-[var(--text-secondary)] hover:text-[var(--danger)]"
                >
                  <X size={15} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Add Songs Modal */}
        {showAddSongsModal && (
          <div
            className="fixed inset-0 z-[var(--z-drawer)] flex items-end sm:items-center justify-center p-0 sm:p-4"
            style={{ backgroundColor: 'var(--scrim)' }}
            onClick={() => setShowAddSongsModal(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md max-h-[75dvh] flex flex-col rounded-t-[22px] sm:rounded-[18px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-4 pb-[calc(16px+var(--safe-bottom))] shadow-[var(--shadow-lg)]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
                <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                  Add Songs to {activePlaylist.name}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddSongsModal(false)}
                  className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto mt-2 space-y-1">
                {tracks.length === 0 ? (
                  <p className="text-[13px] text-[var(--text-secondary)] py-8 text-center">
                    Import music first to add tracks.
                  </p>
                ) : (
                  tracks.map((track) => {
                    const inPlaylist = activePlaylist.trackIds.includes(track.id);
                    return (
                      <button
                        key={track.id}
                        type="button"
                        disabled={inPlaylist}
                        onClick={() =>
                          void addTrackToPlaylist(activePlaylist.id, track.id)
                        }
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-[10px] text-left hover:bg-[var(--bg-secondary)] disabled:opacity-45"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                            {track.title}
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)] truncate">
                            {track.artist}
                          </p>
                        </div>
                        <span className="text-[11px] font-medium text-[var(--accent-primary)] shrink-0">
                          {inPlaylist ? 'Added' : '+ Add'}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-[20px] font-semibold text-[var(--text-primary)]">
            Playlists
          </h1>
          <p className="text-[12px] text-[var(--text-secondary)]">
            {pluralize(playlists.length, 'playlist')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreating((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-[13px] shadow-[var(--shadow-sm)]"
        >
          <Plus size={16} />
          <span>New Playlist</span>
        </button>
      </header>

      {isCreating && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="flex gap-2 p-3 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]"
        >
          <input
            type="text"
            value={newName}
            autoFocus
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Playlist name..."
            className="flex-1 px-3 py-2 rounded-[8px] bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-[8px] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-[13px]"
          >
            Create
          </button>
        </form>
      )}

      {playlists.length === 0 ? (
        <div className="py-12 text-center rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-subtle)] px-6 shadow-[var(--shadow-sm)]">
          <ListMusic size={28} className="mx-auto text-[var(--accent-secondary)] mb-3" />
          <p className="text-[15px] font-medium text-[var(--text-primary)]">
            No playlists yet
          </p>
          <p className="text-[13px] text-[var(--text-secondary)] mt-1">
            Create a playlist to organize your local tracks.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {playlists.map((pl) => {
            const firstTrack = trackMap.get(pl.trackIds[0]);
            return (
              <div
                key={pl.id}
                className="flex items-center gap-3 p-3 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]"
              >
                <button
                  type="button"
                  onClick={() => onNavigate({ tab: 'playlists', playlistId: pl.id })}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  {firstTrack?.artworkUrl ? (
                    <ArtworkImage
                      src={firstTrack.artworkUrl}
                      alt={pl.name}
                      sizeClass="w-12 h-12"
                      roundedClass="rounded-[10px]"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-secondary)] shrink-0">
                      <ListMusic size={20} />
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
                    className="w-10 h-10 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  >
                    <Play size={16} className="ml-0.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
