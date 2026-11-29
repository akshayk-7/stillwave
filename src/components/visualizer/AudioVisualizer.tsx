import { useEffect, useRef } from 'react';
import { audioEngine } from '../../services/audio/audioEngine';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { useSettingsStore } from '../../store/settingsStore';

interface AudioVisualizerProps {
  isPlaying: boolean;
}

export function AudioVisualizer({ isPlaying }: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = useReducedMotionPref();
  const visualizerEnabled = useSettingsStore((s) => s.visualizerEnabled);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 300;
    const height = 56;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const drawStaticBaseline = () => {
      ctx.clearRect(0, 0, width, height);
      const barCount = 36;
      const gap = width / barCount;
      for (let i = 0; i < barCount; i++) {
        const x = i * gap + gap * 0.25;
        const barH = 3;
        const y = (height - barH) / 2;
        ctx.fillStyle = 'rgba(141, 153, 132, 0.35)';
        ctx.fillRect(x, y, Math.max(2, gap * 0.45), barH);
      }
    };

    if (!isPlaying || !visualizerEnabled || reducedMotion) {
      drawStaticBaseline();
      return;
    }

    let rafId = 0;
    const binCount = Math.max(audioEngine.getFrequencyBinCount(), 32);
    const data = new Uint8Array(new ArrayBuffer(binCount));
    const smoothed = new Float32Array(36);

    const renderFrame = () => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const hasRealData = audioEngine.getFrequencyData(data);
      ctx.clearRect(0, 0, width, height);

      const barCount = 36;
      const gap = width / barCount;
      const barWidth = Math.max(2, gap * 0.42);

      for (let i = 0; i < barCount; i++) {
        const binIndex = Math.min(
          data.length - 1,
          Math.floor((i / barCount) * (data.length * 0.75))
        );
        const raw = hasRealData ? data[binIndex] / 255 : 0.08;
        smoothed[i] = smoothed[i] * 0.72 + raw * 0.28;

        const barH = Math.max(3, smoothed[i] * (height - 8));
        const x = i * gap + (gap - barWidth) / 2;
        const y = (height - barH) / 2;

        // Restrained bronze-to-sage editorial palette
        ctx.fillStyle =
          smoothed[i] > 0.45
            ? 'rgba(177, 138, 90, 0.85)'
            : 'rgba(141, 153, 132, 0.58)';
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, visualizerEnabled, reducedMotion]);

  if (!visualizerEnabled) {
    return null;
  }

  return (
    <div className="w-full flex flex-col items-center">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="w-full max-w-[300px] h-[56px]"
      />
    </div>
  );
}

