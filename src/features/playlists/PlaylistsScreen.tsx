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
            className="inline-flex items-center gap-1.5 text-[13px] text-[#A6ADA2] hover:text-[#F0EEE6]"
          >
            <ArrowLeft size={16} />
            <span>Playlists</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditingName(activePlaylist.name)}
              aria-label="Rename playlist"
              className="p-2 rounded-[8px] bg-[#1C211D] border border-[#343B34] text-[#A6ADA2] hover:text-[#F0EEE6]"
            >
              <Edit3 size={15} />
            </button>
            <button
              type="button"
              onClick={() => void handleDeletePlaylist()}
              aria-label="Delete playlist"
              className="p-2 rounded-[8px] bg-[#1C211D] border border-[#343B34] text-[#A6ADA2] hover:text-[#B86B5E]"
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
            <div className="w-20 h-20 rounded-[14px] bg-[#1C211D] border border-[#343B34] flex items-center justify-center text-[#8D9984] shrink-0">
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
                  className="w-full px-2.5 py-1.5 rounded-[8px] bg-[#1C211D] border border-[#B18A5A] text-[15px] text-[#F0EEE6]"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveRename()}
                  aria-label="Save name"
                  className="p-2 rounded-[8px] bg-[#B18A5A] text-[#141714]"
                >
                  <Check size={15} />
                </button>
              </div>
            ) : (
              <h1 className="text-[20px] font-semibold text-[#F0EEE6] truncate">
                {activePlaylist.name}
              </h1>
            )}
            <p className="text-[13px] text-[#A6ADA2] mt-0.5">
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
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#B18A5A] text-[#141714] font-semibold text-[13px] disabled:opacity-40"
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
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#252B25] border border-[#343B34] text-[#F0EEE6] font-medium text-[13px] disabled:opacity-40"
          >
            <Shuffle size={15} className="text-[#B18A5A]" />
            <span>Shuffle</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddSongsModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#1C211D] border border-[#343B34] text-[#F0EEE6] font-medium text-[13px] hover:border-[#B18A5A]"
          >
            <Plus size={15} />
            <span>Add Songs</span>
          </button>
        </div>

        {playlistTracks.length === 0 ? (
          <div className="py-10 text-center rounded-[12px] bg-[#1C211D] border border-[#343B34]">
            <p className="text-[13px] text-[#A6ADA2]">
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
                  className="p-2 text-[#A6ADA2] hover:text-[#B86B5E]"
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
            className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setShowAddSongsModal(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md max-h-[75dvh] flex flex-col rounded-t-[20px] sm:rounded-[16px] bg-[#252B25] border border-[#343B34] p-4 pb-[calc(16px+var(--safe-bottom))]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#343B34]">
                <h2 className="text-[15px] font-semibold text-[#F0EEE6]">
                  Add Songs to {activePlaylist.name}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddSongsModal(false)}
                  className="p-1 text-[#A6ADA2] hover:text-[#F0EEE6]"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto mt-2 space-y-1">
                {tracks.length === 0 ? (
                  <p className="text-[13px] text-[#A6ADA2] py-8 text-center">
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
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-[10px] text-left hover:bg-[#292F29] disabled:opacity-45"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-[#F0EEE6] truncate">
                            {track.title}
                          </p>
                          <p className="text-[11px] text-[#A6ADA2] truncate">
                            {track.artist}
                          </p>
                        </div>
                        <span className="text-[11px] font-medium text-[#B18A5A] shrink-0">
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
          <h1 className="text-[20px] font-semibold text-[#F0EEE6]">Playlists</h1>
          <p className="text-[12px] text-[#A6ADA2]">
            {pluralize(playlists.length, 'playlist')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreating((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#B18A5A] text-[#141714] font-semibold text-[13px]"
        >
          <Plus size={16} />
          <span>New Playlist</span>
        </button>
      </header>

      {isCreating && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="flex gap-2 p-3 rounded-[12px] bg-[#1C211D] border border-[#343B34]"
        >
          <input
            type="text"
            value={newName}
            autoFocus
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Playlist name..."
            className="flex-1 px-3 py-2 rounded-[8px] bg-[#141714] border border-[#343B34] text-[14px] text-[#F0EEE6] placeholder:text-[#A6ADA2]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-[8px] bg-[#B18A5A] text-[#141714] font-semibold text-[13px]"
          >
            Create
          </button>
        </form>
      )}

      {playlists.length === 0 ? (
        <div className="py-12 text-center rounded-[14px] bg-[#1C211D] border border-[#343B34] px-6">
          <ListMusic size={28} className="mx-auto text-[#8D9984] mb-3" />
          <p className="text-[15px] font-medium text-[#F0EEE6]">No playlists yet</p>
          <p className="text-[13px] text-[#A6ADA2] mt-1">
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
                className="flex items-center gap-3 p-3 rounded-[12px] bg-[#1C211D] border border-[#343B34]"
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
                    <div className="w-12 h-12 rounded-[10px] bg-[#252B25] border border-[#343B34] flex items-center justify-center text-[#8D9984] shrink-0">
                      <ListMusic size={20} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#F0EEE6] truncate">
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
                    className="w-10 h-10 rounded-full bg-[#252B25] border border-[#343B34] flex items-center justify-center text-[#F0EEE6] hover:border-[#B18A5A]"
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

