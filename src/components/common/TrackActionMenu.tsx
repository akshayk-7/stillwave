import {
  Heart,
  ImagePlus,
  ListMusic,
  ListPlus,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { Track } from '../../types/music';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { ArtworkImage } from './ArtworkImage';

interface TrackActionMenuProps {
  track: Track | null;
  onClose: () => void;
}

export function TrackActionMenu({ track, onClose }: TrackActionMenuProps) {
  const playlists = useLibraryStore((s) => s.playlists);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const deleteTrack = useLibraryStore((s) => s.deleteTrack);
  const addTrackToPlaylist = useLibraryStore((s) => s.addTrackToPlaylist);
  const createPlaylist = useLibraryStore((s) => s.createPlaylist);
  const openArtworkCropper = useLibraryStore((s) => s.openArtworkCropper);
  const restoreOriginalArtwork = useLibraryStore((s) => s.restoreOriginalArtwork);

  const playTrack = usePlayerStore((s) => s.playTrack);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const removeDeletedTrack = usePlayerStore((s) => s.removeDeletedTrack);

  const [showPlaylists, setShowPlaylists] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  if (!track) return null;

  const isManualArt =
    track.artworkSource === 'manual-track' || track.artworkSource === 'manual-album';

  const handleDelete = async () => {
    removeDeletedTrack(track.id);
    await deleteTrack(track.id);
    onClose();
  };

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    await createPlaylist(newPlaylistName, [track.id]);
    setNewPlaylistName('');
    setShowPlaylists(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[var(--z-drawer)] flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'var(--scrim)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Actions for ${track.title}`}
    >
      <div
        className="w-full sm:max-w-sm rounded-t-[22px] sm:rounded-[18px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-4 pb-[calc(16px+var(--safe-bottom))] shadow-[var(--shadow-lg)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <ArtworkImage src={track.artworkUrl} alt={track.title} sizeClass="w-11 h-11" />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
              {track.title}
            </p>
            <p className="text-[12px] text-[var(--text-secondary)] truncate">
              {track.artist}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X size={18} />
          </button>
        </div>

        {!showPlaylists ? (
          <div className="mt-2 space-y-1">
            <button
              type="button"
              onClick={() => {
                void playTrack(track.id);
                onClose();
              }}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-[10px] text-[14px] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
            >
              <Play size={17} className="text-[var(--accent-primary)]" />
              <span>Play Now</span>
            </button>

            <button
              type="button"
              onClick={() => {
                addToQueue(track.id);
                onClose();
              }}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-[10px] text-[14px] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
            >
              <ListPlus size={17} className="text-[var(--text-secondary)]" />
              <span>Add to Queue</span>
            </button>

            <button
              type="button"
              onClick={() => {
                void toggleFavorite(track.id);
                onClose();
              }}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-[10px] text-[14px] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
            >
              <Heart
                size={17}
                className={
                  track.isFavorite
                    ? 'text-[var(--accent-warm)] fill-[var(--accent-warm)]'
                    : 'text-[var(--text-secondary)]'
                }
              />
              <span>{track.isFavorite ? 'Remove from Favourites' : 'Add to Favourites'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPlaylists(true)}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-[10px] text-[14px] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
            >
              <ListMusic size={17} className="text-[var(--text-secondary)]" />
              <span>Add to Playlist</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                openArtworkCropper(track);
              }}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-[10px] text-[14px] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
            >
              <ImagePlus size={17} className="text-[var(--accent-primary)]" />
              <span>Change Artwork</span>
            </button>

            {isManualArt && (
              <button
                type="button"
                onClick={() => {
                  void restoreOriginalArtwork(track.id);
                  onClose();
                }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-[10px] text-[14px] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
              >
                <RotateCcw size={17} className="text-[var(--text-secondary)]" />
                <span>Restore Original Artwork</span>
              </button>
            )}

            <div className="my-1 border-t border-[var(--border-subtle)]" />

            <button
              type="button"
              onClick={() => void handleDelete()}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-[10px] text-[14px] text-[var(--danger)] hover:bg-[var(--bg-secondary)] transition-colors"
            >
              <Trash2 size={17} />
              <span>Delete from Library</span>
            </button>
          </div>
        ) : (
          <div className="mt-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                Select a playlist
              </p>
              <button
                type="button"
                onClick={() => setShowPlaylists(false)}
                className="text-[12px] text-[var(--accent-primary)] font-medium"
              >
                Back
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateAndAdd(e)} className="flex gap-2 mb-3">
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="New playlist name..."
                className="flex-1 px-3 py-2 rounded-[8px] bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <button
                type="submit"
                aria-label="Create playlist"
                className="px-3 py-2 rounded-[8px] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-[13px] inline-flex items-center gap-1"
              >
                <Plus size={15} />
              </button>
            </form>

            <div className="max-h-48 overflow-y-auto space-y-1">
              {playlists.length === 0 ? (
                <p className="text-[12px] text-[var(--text-secondary)] py-3 text-center">
                  No playlists yet. Create one above.
                </p>
              ) : (
                playlists.map((pl) => {
                  const alreadyIn = pl.trackIds.includes(track.id);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      disabled={alreadyIn}
                      onClick={() => {
                        void addTrackToPlaylist(pl.id, track.id);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-[8px] text-left text-[13px] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] disabled:opacity-50"
                    >
                      <span className="truncate">{pl.name}</span>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        {alreadyIn ? 'Added' : `${pl.trackIds.length} songs`}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
