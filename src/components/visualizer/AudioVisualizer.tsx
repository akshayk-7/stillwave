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
  colorKey: 'blue' | 'teal' | 'warm';
  band: 'bass' | 'mid' | 'high';
}

const RIBBONS: WaveRibbonConfig[] = [
  {
    amplitudeScale: 1.0,
    frequency: 1.75,
    speed: 0.017,
    phaseOffset: 0,
    lineWidth: 2.0,
    alpha: 0.85,
    colorKey: 'blue',
    band: 'bass',
  },
  {
    amplitudeScale: 0.88,
    frequency: 2.25,
    speed: -0.013,
    phaseOffset: 1.15,
    lineWidth: 1.7,
    alpha: 0.78,
    colorKey: 'teal',
    band: 'mid',
  },
  {
    amplitudeScale: 0.74,
    frequency: 2.75,
    speed: 0.02,
    phaseOffset: 2.35,
    lineWidth: 1.5,
    alpha: 0.72,
    colorKey: 'warm',
    band: 'mid',
  },
  {
    amplitudeScale: 0.62,
    frequency: 3.3,
    speed: -0.016,
    phaseOffset: 3.45,
    lineWidth: 1.15,
    alpha: 0.5,
    colorKey: 'blue',
    band: 'high',
  },
  {
    amplitudeScale: 0.52,
    frequency: 1.45,
    speed: 0.011,
    phaseOffset: 4.65,
    lineWidth: 1.1,
    alpha: 0.45,
    colorKey: 'teal',
    band: 'bass',
  },
  {
    amplitudeScale: 0.44,
    frequency: 3.9,
    speed: -0.021,
    phaseOffset: 5.5,
    lineWidth: 1.0,
    alpha: 0.4,
    colorKey: 'warm',
    band: 'high',
  },
];

export function AudioVisualizer({
  isPlaying,
  height = 76,
  className = '',
}: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = useReducedMotionPref();
  const visualizerEnabled = useSettingsStore((s) => s.visualizerEnabled);
  const resolvedTheme = useSettingsStore((s) => s.resolvedTheme);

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

    // Three complementary colours: Primary Blue, Secondary Teal, Warm Orange
    const palette =
      resolvedTheme === 'dark'
        ? {
            blue: '120, 169, 255', // #78A9FF
            teal: '87, 189, 181',  // #57BDB5
            warm: '233, 161, 111', // #E9A16F
          }
        : {
            blue: '52, 120, 246',  // #3478F6
            teal: '37, 166, 161',  // #25A6A1
            warm: '241, 154, 98',  // #F19A62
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
        const maxAmp = (h * 0.42) * ribbon.amplitudeScale * (0.16 + bandEnergy * 1.15);
        const rgb = palette[ribbon.colorKey];

        ctx.beginPath();
        const steps = 56;
        for (let i = 0; i <= steps; i++) {
          const xNorm = i / steps;
          const x = xNorm * w;
          const edgeEnvelope = Math.sin(xNorm * Math.PI);
          const timeSample = tdAvailable
            ? (timeData[Math.floor(xNorm * (timeData.length - 1))] - 128) / 128
            : 0;

          const waveA = Math.sin(
            xNorm * Math.PI * 2 * ribbon.frequency + t * ribbon.speed * 60 + ribbon.phaseOffset
          );
          const waveB = Math.cos(
            xNorm * Math.PI * 2 * (ribbon.frequency * 0.6) - t * ribbon.speed * 36
          );
          const y =
            midY +
            edgeEnvelope *
              (waveA * maxAmp * 0.72 + waveB * maxAmp * 0.28 + timeSample * maxAmp * 0.32);

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        // Subtle horizontal fade at far edges
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, `rgba(${rgb}, 0.08)`);
        grad.addColorStop(0.18, `rgba(${rgb}, ${ribbon.alpha})`);
        grad.addColorStop(0.82, `rgba(${rgb}, ${ribbon.alpha})`);
        grad.addColorStop(1, `rgba(${rgb}, 0.08)`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = ribbon.lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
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

        const targetBass = hasFreq ? avgRange(freqData, 0, 8) : 0.14;
        const targetMid = hasFreq ? avgRange(freqData, 8, 28) : 0.1;
        const targetHigh = hasFreq ? avgRange(freqData, 28, 56) : 0.07;

        energyRef.current.bass = energyRef.current.bass * 0.8 + targetBass * 0.2;
        energyRef.current.mid = energyRef.current.mid * 0.82 + targetMid * 0.18;
        energyRef.current.high = energyRef.current.high * 0.84 + targetHigh * 0.16;
        phaseRef.current += 0.032 + energyRef.current.bass * 0.028;
      } else {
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
  }, [isPlaying, visualizerEnabled, reducedMotion, resolvedTheme, height]);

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
