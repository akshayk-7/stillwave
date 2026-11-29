import { useEffect, useRef } from 'react';
import { audioEngine } from '../../services/audio/audioEngine';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { useSettingsStore } from '../../store/settingsStore';

interface AudioVisualizerProps {
  isPlaying: boolean;
  height?: number;
  className?: string;
}

interface WaveRibbonConfig {
  amplitudeScale: number;
  frequency: number;
  speed: number;
  phaseOffset: number;
  lineWidth: number;
  alpha: number;
  colorType: 'primary' | 'secondary' | 'waveform' | 'warm';
  band: 'bass' | 'mid' | 'high';
}

const RIBBONS: WaveRibbonConfig[] = [
  {
    amplitudeScale: 1.0,
    frequency: 1.85,
    speed: 0.016,
    phaseOffset: 0,
    lineWidth: 2.0,
    alpha: 0.72,
    colorType: 'primary',
    band: 'bass',
  },
  {
    amplitudeScale: 0.82,
    frequency: 2.4,
    speed: -0.012,
    phaseOffset: 1.3,
    lineWidth: 1.6,
    alpha: 0.58,
    colorType: 'waveform',
    band: 'mid',
  },
  {
    amplitudeScale: 0.65,
    frequency: 3.1,
    speed: 0.02,
    phaseOffset: 2.5,
    lineWidth: 1.25,
    alpha: 0.45,
    colorType: 'secondary',
    band: 'mid',
  },
  {
    amplitudeScale: 0.5,
    frequency: 3.85,
    speed: -0.018,
    phaseOffset: 3.9,
    lineWidth: 1.1,
    alpha: 0.34,
    colorType: 'waveform',
    band: 'high',
  },
  {
    amplitudeScale: 0.42,
    frequency: 1.35,
    speed: 0.01,
    phaseOffset: 5.1,
    lineWidth: 1.15,
    alpha: 0.28,
    colorType: 'warm',
    band: 'bass',
  },
];

interface Particle {
  xRatio: number;
  phase: number;
  speed: number;
  radius: number;
  ySpread: number;
}

const PARTICLES: Particle[] = Array.from({ length: 14 }, (_, i) => ({
  xRatio: (i + 0.5) / 14,
  phase: i * 0.9,
  speed: 0.008 + (i % 4) * 0.003,
  radius: i % 3 === 0 ? 1.8 : 1.2,
  ySpread: ((i % 5) - 2) * 5,
}));

export function AudioVisualizer({
  isPlaying,
  height = 128,
  className = '',
}: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = useReducedMotionPref();
  const visualizerEnabled = useSettingsStore((s) => s.visualizerEnabled);
  const theme = useSettingsStore((s) => s.theme);

  // Persistent phase & smoothed energy across track transitions/pause
  const phaseRef = useRef(0);
  const energyRef = useRef({ bass: 0.05, mid: 0.04, high: 0.03 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssWidth = canvas.clientWidth || 360;
    const cssHeight = height;

    const resizeCanvas = () => {
      if (!canvas) return;
      cssWidth = canvas.clientWidth || 360;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(cssWidth * dpr));
      canvas.height = Math.floor(cssHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(canvas);

    const palette =
      theme === 'dark'
        ? {
            primary: '109, 148, 145',
            secondary: '140, 168, 165',
            waveform: '136, 168, 165',
            warm: '196, 150, 100',
          }
        : {
            primary: '88, 122, 120',
            secondary: '140, 168, 165',
            waveform: '156, 184, 182',
            warm: '184, 139, 91',
          };

    const binCount = Math.max(audioEngine.getFrequencyBinCount(), 64);
    const freqData = new Uint8Array(new ArrayBuffer(binCount));
    const timeData = new Uint8Array(new ArrayBuffer(binCount));

    const drawWaves = (t: number, tdAvailable: boolean) => {
      const w = cssWidth;
      const h = cssHeight;
      const midY = h / 2;
      ctx.clearRect(0, 0, w, h);

      const { bass, mid, high } = energyRef.current;

      for (const ribbon of RIBBONS) {
        const bandEnergy =
          ribbon.band === 'bass' ? bass : ribbon.band === 'mid' ? mid : high;
        const maxAmp = (h * 0.36) * ribbon.amplitudeScale * (0.14 + bandEnergy * 1.15);
        const rgb = palette[ribbon.colorType];

        ctx.beginPath();
        const steps = 48;
        for (let i = 0; i <= steps; i++) {
          const xNorm = i / steps;
          const x = xNorm * w;
          // Soft envelope tapers waves cleanly at screen edges
          const edgeEnvelope = Math.sin(xNorm * Math.PI);
          const timeSample = tdAvailable
            ? (timeData[Math.floor(xNorm * (timeData.length - 1))] - 128) / 128
            : 0;

          const waveA = Math.sin(
            xNorm * Math.PI * 2 * ribbon.frequency + t * ribbon.speed * 60 + ribbon.phaseOffset
          );
          const waveB = Math.cos(
            xNorm * Math.PI * 2 * (ribbon.frequency * 0.55) - t * ribbon.speed * 35
          );
          const y =
            midY +
            edgeEnvelope *
              (waveA * maxAmp * 0.72 + waveB * maxAmp * 0.28 + timeSample * maxAmp * 0.35);

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        ctx.strokeStyle = `rgba(${rgb}, ${ribbon.alpha})`;
        ctx.lineWidth = ribbon.lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }

      // Subtle floating mist particles along the waves
      if (!reducedMotion) {
        for (const p of PARTICLES) {
          const xNorm = (p.xRatio + t * p.speed) % 1;
          const x = xNorm * w;
          const env = Math.sin(xNorm * Math.PI);
          const y =
            midY +
            env *
              (Math.sin(xNorm * Math.PI * 3.5 + p.phase + t * 0.6) *
                (h * 0.22) *
                (0.2 + high * 1.1) +
                p.ySpread * (0.4 + mid));
          const alpha = env * (0.2 + high * 0.45);
          ctx.fillStyle = `rgba(${palette.primary}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    if (!visualizerEnabled) {
      ctx.clearRect(0, 0, cssWidth, cssHeight);
      return () => ro.disconnect();
    }

    if (reducedMotion) {
      energyRef.current = { bass: 0.08, mid: 0.06, high: 0.04 };
      drawWaves(phaseRef.current, false);
      return () => ro.disconnect();
    }

    let rafId = 0;
    let active = true;

    const avgRange = (arr: Uint8Array<ArrayBuffer>, start: number, end: number) => {
      let sum = 0;
      const safeEnd = Math.min(arr.length, end);
      const safeStart = Math.max(0, start);
      const count = Math.max(1, safeEnd - safeStart);
      for (let i = safeStart; i < safeEnd; i++) {
        sum += arr[i];
      }
      return sum / (count * 255);
    };

    const tick = () => {
      if (!active) return;

      if (document.hidden) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      let tdAvailable = false;
      if (isPlaying) {
        const hasFreq = audioEngine.getFrequencyData(freqData);
        tdAvailable = audioEngine.getTimeDomainData(timeData);

        const targetBass = hasFreq ? avgRange(freqData, 0, 8) : 0.12;
        const targetMid = hasFreq ? avgRange(freqData, 8, 28) : 0.09;
        const targetHigh = hasFreq ? avgRange(freqData, 28, 56) : 0.06;

        energyRef.current.bass = energyRef.current.bass * 0.82 + targetBass * 0.18;
        energyRef.current.mid = energyRef.current.mid * 0.84 + targetMid * 0.16;
        energyRef.current.high = energyRef.current.high * 0.85 + targetHigh * 0.15;
        phaseRef.current += 0.032 + energyRef.current.bass * 0.03;
      } else {
        // Settle smoothly to a calm resting wave, then stop the loop
        energyRef.current.bass *= 0.9;
        energyRef.current.mid *= 0.9;
        energyRef.current.high *= 0.9;
        phaseRef.current += 0.008;
      }

      drawWaves(phaseRef.current, isPlaying && tdAvailable);

      const settled =
        !isPlaying &&
        energyRef.current.bass < 0.015 &&
        energyRef.current.mid < 0.015 &&
        energyRef.current.high < 0.015;

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        energyRef.current = { bass: 0.02, mid: 0.02, high: 0.01 };
        drawWaves(phaseRef.current, false);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [isPlaying, visualizerEnabled, reducedMotion, theme, height]);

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
}
