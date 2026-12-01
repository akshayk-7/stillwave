export interface AudioEngineCallbacks {
  onTimeUpdate: (currentTime: number) => void;
  onDurationChange: (duration: number) => void;
  onPlayStateChange: (isPlaying: boolean) => void;
  onEnded: () => void;
  onError: (message: string) => void;
}

class AudioEngine {
  private audio: HTMLAudioElement;
  private currentObjectUrl: string | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private webAudioFailed = false;
  private callbacks: AudioEngineCallbacks | null = null;
  private pendingSeekTime: number | null = null;
  private smoothingConstant = 0.87;

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'metadata';
    this.bindEvents();
  }

  private bindEvents(): void {
    this.audio.addEventListener('timeupdate', () => {
      this.callbacks?.onTimeUpdate(this.audio.currentTime);
    });

    this.audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(this.audio.duration)) {
        this.callbacks?.onDurationChange(this.audio.duration);
      }
      if (this.pendingSeekTime !== null) {
        const target = Math.min(
          Math.max(0, this.pendingSeekTime),
          Number.isFinite(this.audio.duration) ? this.audio.duration : this.pendingSeekTime
        );
        this.audio.currentTime = target;
        this.pendingSeekTime = null;
      }
    });

    this.audio.addEventListener('durationchange', () => {
      if (Number.isFinite(this.audio.duration)) {
        this.callbacks?.onDurationChange(this.audio.duration);
      }
    });

    this.audio.addEventListener('play', () => {
      this.callbacks?.onPlayStateChange(true);
    });

    this.audio.addEventListener('pause', () => {
      this.callbacks?.onPlayStateChange(false);
    });

    this.audio.addEventListener('ended', () => {
      this.callbacks?.onEnded();
    });

    this.audio.addEventListener('error', () => {
      const code = this.audio.error?.code;
      let message = 'Unable to play this audio file.';
      if (code === MediaError.MEDIA_ERR_DECODE) {
        message = 'Audio file appears corrupted or uses an unsupported codec.';
      } else if (code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) {
        message = 'This audio format is not supported by your browser.';
      }
      this.callbacks?.onPlayStateChange(false);
      this.callbacks?.onError(message);
    });
  }

  setCallbacks(callbacks: AudioEngineCallbacks): void {
    this.callbacks = callbacks;
  }

  private ensureWebAudioGraph(): void {
    if (this.webAudioFailed || this.analyser) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        this.webAudioFailed = true;
        return;
      }
      if (!this.audioContext) {
        this.audioContext = new AudioCtx();
      }
      if (!this.sourceNode) {
        // Connect once to prevent InvalidStateError on repeated calls
        this.sourceNode = this.audioContext.createMediaElementSource(this.audio);
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 1024;
        this.analyser.smoothingTimeConstant = this.smoothingConstant;
        this.sourceNode.connect(this.analyser);
        this.analyser.connect(this.audioContext.destination);
      }
    } catch {
      this.webAudioFailed = true;
    }
  }

  async resumeAudioContext(): Promise<void> {
    this.ensureWebAudioGraph();
    if (this.audioContext && this.audioContext.state === 'suspended') {
      try {
        await this.audioContext.resume();
      } catch {
        // Ignore resume failure if not triggered by user gesture
      }
    }
  }

  loadBlob(blob: Blob, initialPosition = 0): void {
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    this.pendingSeekTime = initialPosition > 0 ? initialPosition : null;
    this.currentObjectUrl = URL.createObjectURL(blob);
    this.audio.src = this.currentObjectUrl;
    this.audio.load();
  }

  clearSource(): void {
    this.audio.pause();
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    this.audio.removeAttribute('src');
    this.audio.load();
  }

  async play(): Promise<void> {
    await this.resumeAudioContext();
    await this.audio.play();
  }

  pause(): void {
    this.audio.pause();
  }

  seek(seconds: number): void {
    if (!Number.isFinite(seconds)) return;
    const clamped = Math.max(
      0,
      Number.isFinite(this.audio.duration) ? Math.min(seconds, this.audio.duration) : seconds
    );
    if (this.audio.readyState >= 1) {
      this.audio.currentTime = clamped;
    } else {
      this.pendingSeekTime = clamped;
    }
    this.callbacks?.onTimeUpdate(clamped);
  }

  setVolume(volume: number): void {
    this.audio.volume = Math.min(1, Math.max(0, volume));
  }

  setPlaybackRate(rate: number): void {
    this.audio.playbackRate = Math.min(2, Math.max(0.5, rate));
  }

  setAnalyserSmoothing(value: number): void {
    const clamped = Math.min(0.95, Math.max(0.5, value));
    this.smoothingConstant = clamped;
    if (this.analyser) {
      this.analyser.smoothingTimeConstant = clamped;
    }
  }

  getFrequencyBinCount(): number {
    return this.analyser ? this.analyser.frequencyBinCount : 0;
  }

  getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  getTimeDomainData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteTimeDomainData(target);
    return true;
  }

  isWebAudioActive(): boolean {
    return Boolean(this.analyser && this.audioContext?.state === 'running');
  }
}

export const audioEngine = new AudioEngine();

