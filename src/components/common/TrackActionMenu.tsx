import { Heart, ListMusic, ListPlus, Play, Plus, Trash2, X } from 'lucide-react';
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

  const playTrack = usePlayerStore((s) => s.playTrack);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const removeDeletedTrack = usePlayerStore((s) => s.removeDeletedTrack);

  const [showPlaylists, setShowPlaylists] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  if (!track) return null;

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
      className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Actions for ${track.title}`}
    >
      <div
        className="w-full sm:max-w-sm rounded-t-[20px] sm:rounded-[16px] bg-[#252B25] border border-[#343B34] p-4 pb-[calc(16px+var(--safe-bottom))] shadow-[0_16px_40px_rgba(0,0,0,0.48)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 pb-3 border-b border-[#343B34]">
          <ArtworkImage src={track.artworkUrl} alt={track.title} sizeClass="w-11 h-11" />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-[#F0EEE6] truncate">{track.title}</p>
            <p className="text-[12px] text-[#A6ADA2] truncate">{track.artist}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="p-2 text-[#A6ADA2] hover:text-[#F0EEE6]"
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
              className="w-full flex items-center gap-3 px-3 py-3 rounded-[10px] text-[14px] text-[#F0EEE6] hover:bg-[#292F29] transition-colors"
            >
              <Play size={17} className="text-[#B18A5A]" />
              <span>Play Now</span>
            </button>

            <button
              type="button"
              onClick={() => {
                addToQueue(track.id);
                onClose();
              }}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-[10px] text-[14px] text-[#F0EEE6] hover:bg-[#292F29] transition-colors"
            >
              <ListPlus size={17} className="text-[#A6ADA2]" />
              <span>Add to Queue</span>
            </button>

            <button
              type="button"
              onClick={() => {
                void toggleFavorite(track.id);
                onClose();
              }}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-[10px] text-[14px] text-[#F0EEE6] hover:bg-[#292F29] transition-colors"
            >
              <Heart
                size={17}
                className={track.isFavorite ? 'text-[#B18A5A] fill-[#B18A5A]' : 'text-[#A6ADA2]'}
              />
              <span>{track.isFavorite ? 'Remove from Favourites' : 'Add to Favourites'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPlaylists(true)}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-[10px] text-[14px] text-[#F0EEE6] hover:bg-[#292F29] transition-colors"
            >
              <ListMusic size={17} className="text-[#A6ADA2]" />
              <span>Add to Playlist</span>
            </button>

            <div className="my-1 border-t border-[#343B34]" />

            <button
              type="button"
              onClick={() => void handleDelete()}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-[10px] text-[14px] text-[#B86B5E] hover:bg-[#292F29] transition-colors"
            >
              <Trash2 size={17} />
              <span>Delete from Library</span>
            </button>
          </div>
        ) : (
          <div className="mt-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[13px] font-medium text-[#A6ADA2]">Select a playlist</p>
              <button
                type="button"
                onClick={() => setShowPlaylists(false)}
                className="text-[12px] text-[#B18A5A]"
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
                className="flex-1 px-3 py-2 rounded-[8px] bg-[#1C211D] border border-[#343B34] text-[13px] text-[#F0EEE6] placeholder:text-[#A6ADA2]"
              />
              <button
                type="submit"
                aria-label="Create playlist"
                className="px-3 py-2 rounded-[8px] bg-[#B18A5A] text-[#141714] font-semibold text-[13px] inline-flex items-center gap-1"
              >
                <Plus size={15} />
              </button>
            </form>

            <div className="max-h-48 overflow-y-auto space-y-1">
              {playlists.length === 0 ? (
                <p className="text-[12px] text-[#A6ADA2] py-3 text-center">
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
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-[8px] text-left text-[13px] text-[#F0EEE6] hover:bg-[#292F29] disabled:opacity-50"
                    >
                      <span className="truncate">{pl.name}</span>
                      <span className="text-[11px] text-[#A6ADA2]">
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

