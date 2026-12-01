import { memo, useEffect, useRef } from 'react';
import { audioEngine } from '../../services/audio/audioEngine';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { useSettingsStore } from '../../store/settingsStore';

interface AudioVisualizerProps {
  isPlaying: boolean;
  height?: number;
  className?: string;
}

interface RibbonBundle {
  lines: number;
  frequency: number;
  speed: number;
  phaseOffset: number;
  ampScale: number;
  band: 'bass' | 'mid' | 'high';
  maxLineWidth: number;
  minLineWidth: number;
  maxAlpha: number;
  minAlpha: number;
  colors: [string, string, string];
  stops: [number, number, number];
}

// Reference Image 2 palette:
// Primary Teal #35C6C0 | Bright Blue #398CF7 | Soft Sky #85C9F2 | Pale Ice #BCE7F1 | Warm Orange #F2A34A
const BUNDLES: RibbonBundle[] = [
  // Bundle 1 (6 lines): Teal -> Bright Blue -> Soft Sky Blue
  {
    lines: 6,
    frequency: 1.55,
    speed: 0.015,
    phaseOffset: 0.2,
    ampScale: 1.0,
    band: 'bass',
    maxLineWidth: 1.5,
    minLineWidth: 0.75,
    maxAlpha: 0.88,
    minAlpha: 0.28,
    colors: ['53, 198, 192', '57, 140, 247', '133, 201, 242'],
    stops: [0.12, 0.52, 0.9],
  },
  // Bundle 2 (6 lines): Soft Sky Blue -> Warm Orange -> Pale Ice Blue
  {
    lines: 6,
    frequency: 1.85,
    speed: -0.012,
    phaseOffset: 2.35,
    ampScale: 0.86,
    band: 'mid',
    maxLineWidth: 1.4,
    minLineWidth: 0.7,
    maxAlpha: 0.82,
    minAlpha: 0.24,
    colors: ['133, 201, 242', '242, 163, 74', '188, 231, 241'],
    stops: [0.18, 0.64, 0.94],
  },
  // Bundle 3 (5 lines): Pale Ice Blue -> Teal -> Bright Blue (delicate ghost contour)
  {
    lines: 5,
    frequency: 2.45,
    speed: 0.018,
    phaseOffset: 4.2,
    ampScale: 0.64,
    band: 'high',
    maxLineWidth: 1.05,
    minLineWidth: 0.6,
    maxAlpha: 0.42,
    minAlpha: 0.14,
    colors: ['188, 231, 241', '53, 198, 192', '57, 140, 247'],
    stops: [0.1, 0.5, 0.88],
  },
];

const SAMPLE_STEPS = 44;

function avgRange(arr: Uint8Array<ArrayBuffer>, start: number, end: number): number {
  let sum = 0;
  const safeEnd = Math.min(arr.length, end);
  const safeStart = Math.max(0, start);
  const count = Math.max(1, safeEnd - safeStart);
  for (let i = safeStart; i < safeEnd; i++) {
    sum += arr[i];
  }
  return sum / (count * 255);
}

export const AudioVisualizer = memo(function AudioVisualizer({
  isPlaying,
  height = 104,
  className = '',
}: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = useReducedMotionPref();
  const visualizerEnabled = useSettingsStore((s) => s.visualizerEnabled);
  const visualizerMode = useSettingsStore((s) => s.visualizerMode);
  const resolvedTheme = useSettingsStore((s) => s.resolvedTheme);

  const phaseRef = useRef(0);
  const energyRef = useRef({ bass: 0.06, mid: 0.05, high: 0.04 });

  // Sync analyser smoothing when mode changes without rebuilding the canvas loop
  useEffect(() => {
    audioEngine.setAnalyserSmoothing(visualizerMode === 'responsive' ? 0.72 : 0.88);
  }, [visualizerMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let cssWidth = canvas.clientWidth || 360;
    const cssHeight = height;
    const alphaScale = resolvedTheme === 'dark' ? 1.0 : 0.92;

    // Pre-allocated typed buffers (zero per-frame allocations)
    const xCoords = new Float32Array(SAMPLE_STEPS + 1);
    const xNorms = new Float32Array(SAMPLE_STEPS + 1);
    const envelopes = new Float32Array(SAMPLE_STEPS + 1);
    const yPoints = new Float32Array(SAMPLE_STEPS + 1);

    // Pre-cached horizontal gradients per bundle line [bundleIdx][lineIdx]
    let cachedGradients: CanvasGradient[][] = [];
    let cachedLineWidths: number[][] = [];

    const rebuildLayoutAndGradients = () => {
      if (!canvas) return;
      cssWidth = canvas.clientWidth || 360;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(cssWidth * dpr));
      canvas.height = Math.floor(cssHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      for (let i = 0; i <= SAMPLE_STEPS; i++) {
        const xn = i / SAMPLE_STEPS;
        xNorms[i] = xn;
        xCoords[i] = xn * cssWidth;
        // Smooth raised-cosine edge taper so wave edges never clip
        const env = Math.sin(xn * Math.PI);
        envelopes[i] = env * Math.sqrt(env);
      }

      cachedGradients = BUNDLES.map((bundle) => {
        const grads: CanvasGradient[] = [];
        for (let l = 0; l < bundle.lines; l++) {
          const ratio = bundle.lines > 1 ? l / (bundle.lines - 1) : 0;
          const alpha =
            (bundle.maxAlpha - ratio * (bundle.maxAlpha - bundle.minAlpha)) * alphaScale;
          const edgeAlpha = (alpha * 0.12).toFixed(3);
          const bodyAlpha = alpha.toFixed(3);
          const grad = ctx.createLinearGradient(0, 0, cssWidth, 0);
          grad.addColorStop(0, `rgba(${bundle.colors[0]}, ${edgeAlpha})`);
          grad.addColorStop(bundle.stops[0], `rgba(${bundle.colors[0]}, ${bodyAlpha})`);
          grad.addColorStop(bundle.stops[1], `rgba(${bundle.colors[1]}, ${bodyAlpha})`);
          grad.addColorStop(bundle.stops[2], `rgba(${bundle.colors[2]}, ${bodyAlpha})`);
          grad.addColorStop(1, `rgba(${bundle.colors[2]}, ${edgeAlpha})`);
          grads.push(grad);
        }
        return grads;
      });

      cachedLineWidths = BUNDLES.map((bundle) => {
        const widths: number[] = [];
        for (let l = 0; l < bundle.lines; l++) {
          const ratio = bundle.lines > 1 ? l / (bundle.lines - 1) : 0;
          widths.push(
            bundle.maxLineWidth - ratio * (bundle.maxLineWidth - bundle.minLineWidth)
          );
        }
        return widths;
      });
    };

    rebuildLayoutAndGradients();
    const ro = new ResizeObserver(rebuildLayoutAndGradients);
    ro.observe(canvas);

    const binCount = Math.max(audioEngine.getFrequencyBinCount(), 512);
    const freqData = new Uint8Array(new ArrayBuffer(binCount));
    const timeData = new Uint8Array(new ArrayBuffer(binCount));

    const drawRibbonMesh = (t: number, tdAvailable: boolean) => {
      const w = cssWidth;
      const h = cssHeight;
      const midY = h * 0.5;
      ctx.clearRect(0, 0, w, h);

      const { bass, mid, high } = energyRef.current;

      for (let b = 0; b < BUNDLES.length; b++) {
        const bundle = BUNDLES[b];
        const bandEnergy =
          bundle.band === 'bass' ? bass : bundle.band === 'mid' ? mid : high;
        const maxAmp = h * 0.42 * bundle.ampScale * (0.22 + bandEnergy * 1.18);
        const grads = cachedGradients[b];
        const widths = cachedLineWidths[b];
        const baseFreqRad = Math.PI * 2 * bundle.frequency;
        const tPhase = t * bundle.speed * 60 + bundle.phaseOffset;

        for (let l = 0; l < bundle.lines; l++) {
          const threadRatio = bundle.lines > 1 ? l / (bundle.lines - 1) : 0;
          const threadPhase = l * 0.13;
          const threadScale = 1 - threadRatio * 0.24;
          const threadVerticalShift = (threadRatio - 0.5) * 4.5;

          for (let i = 0; i <= SAMPLE_STEPS; i++) {
            const xn = xNorms[i];
            const env = envelopes[i];
            const td = tdAvailable
              ? (timeData[Math.floor(xn * (timeData.length - 1))] - 128) / 128
              : 0;

            const w1 = Math.sin(xn * baseFreqRad + tPhase + threadPhase);
            const w2 = Math.cos(xn * baseFreqRad * 0.58 - tPhase * 0.6 + threadPhase * 0.7);
            const yDisp =
              (w1 * 0.72 + w2 * 0.28) * maxAmp * threadScale +
              td * maxAmp * 0.24 +
              threadVerticalShift;
            yPoints[i] = midY + env * yDisp;
          }

          ctx.beginPath();
          ctx.moveTo(xCoords[0], yPoints[0]);
          for (let i = 1; i < SAMPLE_STEPS; i++) {
            const xc = (xCoords[i] + xCoords[i + 1]) * 0.5;
            const yc = (yPoints[i] + yPoints[i + 1]) * 0.5;
            ctx.quadraticCurveTo(xCoords[i], yPoints[i], xc, yc);
          }
          ctx.lineTo(xCoords[SAMPLE_STEPS], yPoints[SAMPLE_STEPS]);

          ctx.strokeStyle = grads[l];
          ctx.lineWidth = widths[l];
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
      }
    };

    if (!visualizerEnabled) {
      ctx.clearRect(0, 0, cssWidth, cssHeight);
      return () => ro.disconnect();
    }

    if (reducedMotion) {
      energyRef.current = { bass: 0.14, mid: 0.11, high: 0.08 };
      drawRibbonMesh(phaseRef.current, false);
      return () => ro.disconnect();
    }

    let rafId = 0;
    let active = true;

    const tick = () => {
      if (!active || document.hidden) {
        rafId = 0;
        return;
      }

      let tdAvailable = false;
      if (isPlaying) {
        const hasFreq = audioEngine.getFrequencyData(freqData);
        tdAvailable = audioEngine.getTimeDomainData(timeData);

        // 512 bins (fftSize 1024): clean bass, mid, and high frequency separation
        const targetBass = hasFreq ? avgRange(freqData, 1, 18) : 0.18;
        const targetMid = hasFreq ? avgRange(freqData, 18, 86) : 0.14;
        const targetHigh = hasFreq ? avgRange(freqData, 86, 210) : 0.1;

        const lerpFactor = visualizerMode === 'responsive' ? 0.28 : 0.16;
        const keep = 1 - lerpFactor;
        energyRef.current.bass = energyRef.current.bass * keep + targetBass * lerpFactor;
        energyRef.current.mid = energyRef.current.mid * keep + targetMid * lerpFactor;
        energyRef.current.high = energyRef.current.high * keep + targetHigh * lerpFactor;
        phaseRef.current += 0.03 + energyRef.current.bass * 0.025;
      } else {
        energyRef.current.bass *= 0.9;
        energyRef.current.mid *= 0.9;
        energyRef.current.high *= 0.9;
        phaseRef.current += 0.008;
      }

      drawRibbonMesh(phaseRef.current, isPlaying && tdAvailable);

      const settled =
        !isPlaying &&
        energyRef.current.bass < 0.02 &&
        energyRef.current.mid < 0.02 &&
        energyRef.current.high < 0.02;

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
        energyRef.current = { bass: 0.04, mid: 0.03, high: 0.02 };
        drawRibbonMesh(phaseRef.current, false);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (active && !rafId && isPlaying) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    if (!document.hidden) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      active = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
      ro.disconnect();
    };
  }, [isPlaying, visualizerEnabled, visualizerMode, reducedMotion, resolvedTheme, height]);

  if (!visualizerEnabled) return null;

  return (
    <div className={`w-full overflow-hidden pointer-events-none ${className}`}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="w-full block"
        style={{ height: `${height}px` }}
      />
    </div>
  );
});
