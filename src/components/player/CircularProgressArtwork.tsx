import { Disc3 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useRef } from 'react';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { useSettingsStore } from '../../store/settingsStore';
import { formatDuration } from '../../utils/formatTime';

interface CircularProgressArtworkProps {
  artworkUrl?: string;
  title: string;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  onSeek: (seconds: number) => void;
}

export function CircularProgressArtwork({
  artworkUrl,
  title,
  currentTime,
  duration,
  isPlaying,
  onSeek,
}: CircularProgressArtworkProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const reducedMotion = useReducedMotionPref();
  const vinylPresentation = useSettingsStore((s) => s.vinylPresentation);

  const size = 256;
  const strokeWidth = 3.5;
  const radius = 118;
  const cx = size / 2;
  const cy = size / 2;

  const sweepDeg = 270;
  const progress = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  const polarToCartesian = (angleDeg: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const describeArc = (startDeg: number, endDeg: number) => {
    const start = polarToCartesian(endDeg);
    const end = polarToCartesian(startDeg);
    const largeArcFlag = endDeg - startDeg <= 180 ? '0' : '1';
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
  };

  const arcStartClock = 225;
  const arcEndClock = arcStartClock + sweepDeg;
  const currentClock = arcStartClock + sweepDeg * progress;

  const trackPath = describeArc(arcStartClock, arcEndClock);
  const activePath = progress > 0.002 ? describeArc(arcStartClock, currentClock) : '';
  const thumbPos = polarToCartesian(currentClock);

  const handlePointerSeek = (clientX: number, clientY: number) => {
    if (!svgRef.current || duration <= 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (angleDeg < 0) angleDeg += 360;

    let rel = angleDeg - arcStartClock;
    if (rel < 0) rel += 360;
    if (rel > sweepDeg) {
      rel = rel - sweepDeg < (360 - sweepDeg) / 2 ? sweepDeg : 0;
    }

    const ratio = Math.min(1, Math.max(0, rel / sweepDeg));
    onSeek(ratio * duration);
  };

  const shouldSpin = vinylPresentation && !reducedMotion;

  return (
    <div className="relative flex flex-col items-center">
      <div className="relative w-[256px] h-[256px] md:w-[276px] md:h-[276px] flex items-center justify-center">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${size} ${size}`}
          className="absolute inset-0 w-full h-full touch-none cursor-pointer z-10"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            handlePointerSeek(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0) {
              handlePointerSeek(e.clientX, e.clientY);
            }
          }}
          aria-label="Circular playback progress"
          role="slider"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
        >
          <path
            d={trackPath}
            fill="none"
            stroke="var(--progress-track)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          {activePath && (
            <path
              d={activePath}
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
          )}
          <circle
            cx={thumbPos.x}
            cy={thumbPos.y}
            r={5.5}
            fill="var(--bg-elevated)"
            stroke="var(--accent-warm)"
            strokeWidth={2.2}
          />
        </svg>

        <div
          className={`relative w-[204px] h-[204px] md:w-[220px] md:h-[220px] rounded-full overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-[var(--shadow-lg)] flex items-center justify-center pointer-events-none ${
            shouldSpin
              ? `aa-vinyl-spin ${isPlaying ? '' : 'aa-vinyl-paused'}`
              : ''
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={artworkUrl ?? title}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full flex items-center justify-center"
            >
              {artworkUrl ? (
                <img
                  src={artworkUrl}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Disc3 size={56} strokeWidth={1.25} className="text-[var(--accent-secondary)]" />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Optional subtle vinyl edge grooves & center spindle */}
          {vinylPresentation && (
            <>
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full pointer-events-none"
                style={{
                  boxShadow:
                    'inset 0 0 0 6px rgba(32, 39, 34, 0.16), inset 0 0 0 12px rgba(255, 255, 255, 0.04)',
                }}
              />
              <div
                aria-hidden="true"
                className="absolute w-7 h-7 rounded-full bg-[var(--bg-main)]/85 border border-[var(--border-subtle)] flex items-center justify-center shadow-sm"
              >
                <div className="w-2.5 h-2.5 rounded-full bg-[var(--dark-contrast)]" />
              </div>
            </>
          )}
        </div>
      </div>

      <div className="w-[232px] md:w-[250px] flex items-center justify-between -mt-3 text-[12px] text-[var(--text-secondary)] tabular-nums">
        <span>{formatDuration(currentTime)}</span>
        <span>{formatDuration(duration)}</span>
      </div>
    </div>
  );
}
