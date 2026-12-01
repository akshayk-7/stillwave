import { AnimatePresence, motion } from 'motion/react';
import { memo, useRef } from 'react';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { usePlayerStore } from '../../store/playerStore';
import { useSettingsStore } from '../../store/settingsStore';

interface CircularProgressArtworkProps {
  artworkUrl?: string;
  title: string;
  isPlaying: boolean;
}

const SIZE = 256;
const STROKE_WIDTH = 3.5;
const RADIUS = 120;
const CX = SIZE / 2;
const CY = SIZE / 2;
const SWEEP_DEG = 280;
const ARC_START_CLOCK = 220;

function polarToCartesian(angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: CX + RADIUS * Math.cos(rad),
    y: CY + RADIUS * Math.sin(rad),
  };
}

function describeArc(startDeg: number, endDeg: number) {
  const start = polarToCartesian(endDeg);
  const end = polarToCartesian(startDeg);
  const largeArcFlag = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${RADIUS} ${RADIUS} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}

const TRACK_PATH = describeArc(ARC_START_CLOCK, ARC_START_CLOCK + SWEEP_DEG);

export const CircularProgressArtwork = memo(function CircularProgressArtwork({
  artworkUrl,
  title,
  isPlaying,
}: CircularProgressArtworkProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const seek = usePlayerStore((s) => s.seek);
  const reducedMotion = useReducedMotionPref();
  const vinylPresentation = useSettingsStore((s) => s.vinylPresentation);

  const progress = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;
  const currentClock = ARC_START_CLOCK + SWEEP_DEG * progress;
  const activePath = progress > 0.002 ? describeArc(ARC_START_CLOCK, currentClock) : '';
  const thumbPos = polarToCartesian(currentClock);

  const handlePointerSeek = (clientX: number, clientY: number) => {
    if (!svgRef.current || duration <= 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (angleDeg < 0) angleDeg += 360;

    let rel = angleDeg - ARC_START_CLOCK;
    if (rel < 0) rel += 360;
    if (rel > SWEEP_DEG) {
      rel = rel - SWEEP_DEG < (360 - SWEEP_DEG) / 2 ? SWEEP_DEG : 0;
    }

    const ratio = Math.min(1, Math.max(0, rel / SWEEP_DEG));
    seek(ratio * duration);
  };

  const shouldSpin = vinylPresentation && !reducedMotion;

  return (
    <div className="relative flex flex-col items-center">
      <div className="relative w-[240px] h-[240px] md:w-[264px] md:h-[264px] flex items-center justify-center">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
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
            d={TRACK_PATH}
            fill="none"
            stroke="var(--progress-track)"
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
          />
          {activePath && (
            <path
              d={activePath}
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth={STROKE_WIDTH}
              strokeLinecap="round"
            />
          )}
          <circle
            cx={thumbPos.x}
            cy={thumbPos.y}
            r={5}
            fill="var(--accent-primary)"
            stroke="var(--bg-elevated)"
            strokeWidth={2}
          />
        </svg>

        <div
          className={`relative w-[208px] h-[208px] md:w-[230px] md:h-[230px] rounded-full overflow-hidden bg-[var(--bg-elevated)] border-4 border-[var(--bg-elevated)] shadow-[var(--shadow-lg)] flex items-center justify-center pointer-events-none ${
            shouldSpin
              ? `aa-vinyl-spin ${isPlaying ? '' : 'aa-vinyl-paused'}`
              : ''
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={artworkUrl ?? title}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full flex items-center justify-center"
            >
              {artworkUrl ? (
                <img
                  src={artworkUrl}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-[var(--bg-secondary)] flex items-center justify-center">
                  <svg
                    width="96"
                    height="96"
                    viewBox="0 0 96 96"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="48"
                      cy="48"
                      r="40"
                      fill="var(--bg-card)"
                      stroke="var(--border-subtle)"
                      strokeWidth="2"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r="27"
                      stroke="var(--accent-primary)"
                      strokeOpacity="0.25"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M18 50C26 36 36 36 48 48C60 60 70 60 78 46"
                      stroke="var(--accent-primary)"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <path
                      d="M18 54C28 62 38 60 48 48C58 36 68 38 78 52"
                      stroke="var(--accent-teal)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      opacity="0.85"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r="5"
                      fill="var(--bg-elevated)"
                      stroke="var(--accent-warm)"
                      strokeWidth="2.5"
                    />
                  </svg>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {vinylPresentation && (
            <>
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full pointer-events-none"
                style={{
                  boxShadow:
                    'inset 0 0 0 6px rgba(23, 32, 51, 0.14), inset 0 0 0 12px rgba(255, 255, 255, 0.06)',
                }}
              />
              <div
                aria-hidden="true"
                className="absolute w-7 h-7 rounded-full bg-[var(--bg-elevated)]/90 border border-[var(--border-subtle)] flex items-center justify-center shadow-sm"
              >
                <div className="w-2.5 h-2.5 rounded-full bg-[var(--dark-contrast)]" />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
});
