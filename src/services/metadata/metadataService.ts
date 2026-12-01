import { parseBlob, selectCover } from 'music-metadata';
import type { AmbientPalette } from '../../types/music';
import { extractAmbientPaletteFromBlob } from '../../utils/colorMath';
import { stripFileExtension } from '../../utils/fileValidation';

export interface ExtractedMetadata {
  title: string;
  artist: string;
  album: string;
  duration: number;
  artworkBlob: Blob | null;
  dominantColor: string | null;
  ambientPalette: AmbientPalette | null;
}

async function probeAudioDuration(file: Blob): Promise<number> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<number>((resolve) => {
      const audio = new Audio();
      const cleanup = () => {
        audio.removeAttribute('src');
        audio.load();
      };
      audio.preload = 'metadata';
      audio.onloadedmetadata = () => {
        const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
        cleanup();
        resolve(dur);
      };
      audio.onerror = () => {
        cleanup();
        resolve(0);
      };
      audio.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function extractAudioMetadata(file: File): Promise<ExtractedMetadata> {
  let title = stripFileExtension(file.name);
  let artist = 'Unknown Artist';
  let album = 'Unknown Album';
  let duration = 0;
  let artworkBlob: Blob | null = null;
  let dominantColor: string | null = null;
  let ambientPalette: AmbientPalette | null = null;

  try {
    const metadata = await parseBlob(file, { duration: true, skipCovers: false });
    const { common, format } = metadata;

    if (common.title && common.title.trim()) {
      title = common.title.trim();
    }
    if (common.artist && common.artist.trim()) {
      artist = common.artist.trim();
    } else if (common.albumArtist && common.albumArtist.trim()) {
      artist = common.albumArtist.trim();
    }
    if (common.album && common.album.trim()) {
      album = common.album.trim();
    }
    if (format.duration && Number.isFinite(format.duration)) {
      duration = format.duration;
    }

    const cover = selectCover(common.picture);
    if (cover && cover.data && cover.data.length > 0) {
      const bytes = new Uint8Array(cover.data);
      artworkBlob = new Blob([bytes], { type: cover.format || 'image/jpeg' });
      const extracted = await extractAmbientPaletteFromBlob(artworkBlob);
      dominantColor = extracted.dominantColor;
      ambientPalette = extracted.palette;
    }
  } catch {
    // Graceful fallback to filename and HTMLAudioElement duration probe
  }

  if (duration <= 0) {
    duration = await probeAudioDuration(file);
  }

  return {
    title,
    artist,
    album,
    duration,
    artworkBlob,
    dominantColor,
    ambientPalette,
  };
}
