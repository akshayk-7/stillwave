import {
  AlertCircle,
  Check,
  Disc,
  ImagePlus,
  Loader2,
  Move,
  Music,
  X,
  ZoomIn,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { db } from '../../services/database/db';
import { useLibraryStore } from '../../store/libraryStore';
import type { Track } from '../../types/music';

const PREVIEW_SIZE = 240;
const OUTPUT_SIZE = 512;

type PreviewLoadState = 'idle' | 'loading' | 'loaded' | 'error';

interface CropperBodyProps {
  track: Track;
  initialFile?: File;
  onClose: () => void;
}

function validateImageFile(file: File): string | null {
  if (!file || file.size === 0) {
    return 'The selected file is empty or unreadable.';
  }
  const hasImageMime = file.type.startsWith('image/');
  const hasImageExt = /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name);
  if (!hasImageMime && !hasImageExt) {
    return 'Please select a valid image file (JPG, PNG, or WEBP).';
  }
  return null;
}

function CropperBody({ track, initialFile, onClose }: CropperBodyProps) {
  const assignManualArtwork = useLibraryStore((s) => s.assignManualArtwork);

  const initialValidation = initialFile ? validateImageFile(initialFile) : null;

  const [sourceBlob, setSourceBlob] = useState<Blob | null>(
    initialFile && !initialValidation ? initialFile : null
  );
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<PreviewLoadState>(
    initialValidation
      ? 'error'
      : initialFile || track.artworkId
        ? 'loading'
        : 'idle'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(initialValidation);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scope, setScope] = useState<'track' | 'album'>(
    track.album && track.album !== 'Unknown Album' ? 'album' : 'track'
  );
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const activeUrlRef = useRef<string | null>(null);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const hasNamedAlbum = Boolean(track.album && track.album !== 'Unknown Album');

  // Revoke whichever preview object URL is still active when the modal unmounts
  useEffect(() => {
    return () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
        activeUrlRef.current = null;
      }
    };
  }, []);

  // Load persisted track artwork Blob from IndexedDB when opening without an explicit File
  useEffect(() => {
    if (initialFile || !track.artworkId) return;

    let cancelled = false;
    void db.artworks
      .get(track.artworkId)
      .then((record) => {
        if (cancelled) return;
        if (record?.blob) {
          setErrorMessage(null);
          setLoadState('loading');
          setSourceBlob(record.blob);
        } else {
          setSourceBlob(null);
          setLoadState('idle');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setSourceBlob(null);
        setLoadState('error');
        setErrorMessage('Could not load saved artwork from local storage.');
      });

    return () => {
      cancelled = true;
    };
  }, [initialFile, track.artworkId]);

  // Create and decode object URLs safely under React StrictMode and during image replacement
  useEffect(() => {
    if (!sourceBlob) return;

    let cancelled = false;
    const nextUrl = URL.createObjectURL(sourceBlob);
    const probe = new Image();

    probe.onload = () => {
      if (cancelled) {
        URL.revokeObjectURL(nextUrl);
        return;
      }
      const prevUrl = activeUrlRef.current;
      activeUrlRef.current = nextUrl;
      setNaturalSize({
        w: probe.naturalWidth || 1,
        h: probe.naturalHeight || 1,
      });
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setErrorMessage(null);
      setImageUrl(nextUrl);
      setLoadState('loaded');

      // Revoke the previous preview URL only after the replacement has decoded cleanly
      if (prevUrl && prevUrl !== nextUrl) {
        URL.revokeObjectURL(prevUrl);
      }
    };

    probe.onerror = () => {
      URL.revokeObjectURL(nextUrl);
      if (cancelled) return;
      setLoadState('error');
      setErrorMessage(
        'Could not display this image. Please choose a valid JPG, PNG, or WEBP file.'
      );
    };

    probe.src = nextUrl;

    return () => {
      cancelled = true;
      if (activeUrlRef.current !== nextUrl) {
        URL.revokeObjectURL(nextUrl);
      }
    };
  }, [sourceBlob]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;

    const validationError = validateImageFile(picked);
    if (validationError) {
      setLoadState('error');
      setErrorMessage(validationError);
      return;
    }

    setErrorMessage(null);
    setLoadState('loading');
    setSourceBlob(picked);
  };

  const baseScale = Math.max(
    PREVIEW_SIZE / Math.max(1, naturalSize.w),
    PREVIEW_SIZE / Math.max(1, naturalSize.h)
  );
  const effectiveScale = baseScale * zoom;
  const renderedW = naturalSize.w * effectiveScale;
  const renderedH = naturalSize.h * effectiveScale;
  const maxOffsetX = Math.max(0, (renderedW - PREVIEW_SIZE) / 2);
  const maxOffsetY = Math.max(0, (renderedH - PREVIEW_SIZE) / 2);

  const clampOffset = (nx: number, ny: number) => ({
    x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nx)),
    y: Math.max(-maxOffsetY, Math.min(maxOffsetY, ny)),
  });

  const canApply = loadState === 'loaded' && Boolean(imageUrl) && !isSaving;

  const handleApply = async () => {
    if (!canApply || !imgRef.current) return;
    setIsSaving(true);
    setErrorMessage(null);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas unavailable');
      }

      const ratio = OUTPUT_SIZE / PREVIEW_SIZE;
      const drawW = renderedW * ratio;
      const drawH = renderedH * ratio;
      const clamped = clampOffset(offset.x, offset.y);
      const drawX = (OUTPUT_SIZE - drawW) / 2 + clamped.x * ratio;
      const drawY = (OUTPUT_SIZE - drawH) / 2 + clamped.y * ratio;

      ctx.drawImage(imgRef.current, drawX, drawY, drawW, drawH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.88)
      );
      if (!blob) {
        throw new Error('Image encoding failed');
      }

      await assignManualArtwork(track.id, blob, hasNamedAlbum ? scope : 'track');
    } catch {
      setErrorMessage('Failed to save cropped artwork. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const clamped = clampOffset(offset.x, offset.y);

  return (
    <div
      className="fixed inset-0 z-[var(--z-toast)] flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--scrim)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Crop and assign artwork"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-[20px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-[var(--shadow-lg)] p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Adjust Artwork
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)] truncate max-w-[240px]">
              {track.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel artwork edit"
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X size={18} />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          onChange={handleFileChange}
          aria-label="Select artwork image file"
          className="hidden"
        />

        <div className="flex flex-col items-center gap-2">
          <div
            className={`relative w-[240px] h-[240px] rounded-[16px] overflow-hidden bg-[var(--bg-secondary)] border border-[var(--border-subtle)] select-none flex items-center justify-center ${
              loadState === 'loaded' ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
            }`}
            style={{ touchAction: 'none' }}
            onClick={() => {
              if (loadState !== 'loaded') {
                fileInputRef.current?.click();
              }
            }}
            onPointerDown={(e) => {
              if (loadState !== 'loaded') return;
              e.currentTarget.setPointerCapture(e.pointerId);
              dragRef.current = {
                active: true,
                startX: e.clientX,
                startY: e.clientY,
                origX: clamped.x,
                origY: clamped.y,
              };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active || loadState !== 'loaded') return;
              const dx = e.clientX - dragRef.current.startX;
              const dy = e.clientY - dragRef.current.startY;
              setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy));
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
            }}
            onPointerCancel={() => {
              dragRef.current.active = false;
            }}
          >
            {loadState === 'loaded' && imageUrl && (
              <>
                <img
                  ref={imgRef}
                  src={imageUrl}
                  alt="Artwork crop preview"
                  draggable={false}
                  onError={() => {
                    setLoadState('error');
                    setErrorMessage(
                      'Could not display this image. Please choose a valid JPG, PNG, or WEBP file.'
                    );
                  }}
                  className="absolute max-w-none pointer-events-none"
                  style={{
                    width: `${renderedW}px`,
                    height: `${renderedH}px`,
                    left: `${(PREVIEW_SIZE - renderedW) / 2 + clamped.x}px`,
                    top: `${(PREVIEW_SIZE - renderedH) / 2 + clamped.y}px`,
                  }}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-1 rounded-full border border-white/50 pointer-events-none"
                  style={{ boxShadow: '0 0 0 999px rgba(0,0,0,0.16)' }}
                />
              </>
            )}

            {loadState === 'loading' && (
              <div className="flex flex-col items-center gap-2 text-[var(--text-secondary)] px-4 text-center">
                <Loader2 size={24} className="animate-spin text-[var(--accent-primary)]" />
                <span className="text-[12px] font-medium">Loading preview...</span>
              </div>
            )}

            {loadState === 'idle' && (
              <div className="flex flex-col items-center gap-2 text-[var(--text-secondary)] px-5 text-center">
                <div className="w-11 h-11 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-primary)]">
                  <ImagePlus size={20} />
                </div>
                <span className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                  Select cover image
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  JPG, PNG, or WEBP
                </span>
              </div>
            )}

            {loadState === 'error' && (
              <div className="flex flex-col items-center gap-2 px-5 text-center">
                <div className="w-11 h-11 rounded-full bg-[var(--danger)]/10 border border-[var(--danger)]/30 flex items-center justify-center text-[var(--danger)]">
                  <AlertCircle size={20} />
                </div>
                <span className="text-[12px] font-semibold text-[var(--text-primary)]">
                  Preview unavailable
                </span>
                <span className="text-[11px] text-[var(--accent-primary)] font-medium">
                  Tap to choose another image
                </span>
              </div>
            )}
          </div>

          <div className="w-full flex items-center justify-between px-1">
            <p className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-1">
              <Move size={12} />
              <span>{loadState === 'loaded' ? 'Drag to reposition' : 'Square crop preview'}</span>
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--accent-primary)] hover:underline"
            >
              <ImagePlus size={13} />
              <span>{imageUrl ? 'Replace Image' : 'Choose Image'}</span>
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[10px] px-3 py-2 bg-[var(--danger)]/10 border border-[var(--danger)]/30 text-[12px] text-[var(--danger)]"
          >
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex items-center gap-2.5 px-1">
          <ZoomIn size={15} className="text-[var(--text-secondary)] shrink-0" />
          <input
            type="range"
            min={1}
            max={2.5}
            step={0.05}
            value={zoom}
            disabled={loadState !== 'loaded'}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom artwork"
            className="aa-range w-full disabled:opacity-40"
          />
          <span className="text-[11px] text-[var(--text-secondary)] tabular-nums w-8 text-right">
            {zoom.toFixed(1)}x
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setScope('track')}
            aria-pressed={scope === 'track'}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-[10px] border text-[12px] font-semibold transition-colors ${
              scope === 'track'
                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <Music size={14} />
            <span>This Song</span>
          </button>

          <button
            type="button"
            disabled={!hasNamedAlbum}
            onClick={() => setScope('album')}
            aria-pressed={scope === 'album'}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-[10px] border text-[12px] font-semibold transition-colors disabled:opacity-40 ${
              scope === 'album' && hasNamedAlbum
                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <Disc size={14} />
            <span>Entire Album</span>
          </button>
        </div>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[13px] font-semibold text-[var(--text-primary)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canApply}
            onClick={() => void handleApply()}
            className="flex-1 py-2.5 rounded-[10px] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Check size={15} />
            <span>{isSaving ? 'Saving...' : 'Apply Artwork'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function ArtworkCropModal() {
  const pending = useLibraryStore((s) => s.pendingArtworkFile);
  const close = useLibraryStore((s) => s.closeArtworkCropper);

  if (!pending) return null;

  return (
    <CropperBody
      key={`${pending.track.id}-${
        pending.file
          ? `${pending.file.name}-${pending.file.lastModified}`
          : pending.track.artworkId ?? 'empty'
      }`}
      track={pending.track}
      initialFile={pending.file}
      onClose={close}
    />
  );
}
