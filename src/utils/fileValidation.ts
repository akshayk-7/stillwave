const EXTENSION_MIME_MAP: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/opus',
  flac: 'audio/flac',
  webm: 'audio/webm',
};

let probeAudio: HTMLAudioElement | null = null;

function getProbeAudio(): HTMLAudioElement {
  if (!probeAudio) {
    probeAudio = document.createElement('audio');
  }
  return probeAudio;
}

export function inferAudioMimeType(file: File): string {
  if (file.type && file.type.startsWith('audio/')) {
    return file.type;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return EXTENSION_MIME_MAP[ext] ?? '';
}

export function isSupportedAudioFile(file: File): { supported: boolean; mimeType: string; reason?: string } {
  const mimeType = inferAudioMimeType(file);
  if (!mimeType) {
    return {
      supported: false,
      mimeType: '',
      reason: 'Unrecognized audio format. Supported: MP3, M4A/AAC, WAV, OGG, FLAC.',
    };
  }

  const audio = getProbeAudio();
  const canPlay = audio.canPlayType(mimeType);
  if (canPlay === '') {
    // Fallback check for m4a/mp4 container variations
    if (mimeType === 'audio/mp4' && audio.canPlayType('audio/aac') !== '') {
      return { supported: true, mimeType };
    }
    return {
      supported: false,
      mimeType,
      reason: `This browser cannot decode ${mimeType} files.`,
    };
  }

  return { supported: true, mimeType };
}

export function stripFileExtension(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '').trim() || 'Untitled Track';
}

export const ACCEPTED_AUDIO_EXTENSIONS =
  '.mp3,.wav,.m4a,.aac,.ogg,.oga,.opus,.flac,.webm,audio/*';

