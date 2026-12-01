import { AnimatePresence, motion } from 'motion/react';
import { useRef } from 'react';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { useSettingsStore } from '../../store/settingsStore';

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
  const radius = 120;
  const cx = size / 2;
  const cy = size / 2;

  // Clean 280-degree outer progress arc starting near bottom-left
  const sweepDeg = 280;
  const arcStartClock = 220;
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
      <div className="relative w-[244px] h-[244px] md:w-[268px] md:h-[268px] flex items-center justify-center">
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
            r={5}
            fill="var(--accent-primary)"
            stroke="var(--bg-elevated)"
            strokeWidth={2}
          />
        </svg>

        <div
          className={`relative w-[212px] h-[212px] md:w-[234px] md:h-[234px] rounded-full overflow-hidden bg-[var(--bg-elevated)] border-4 border-[var(--bg-elevated)] shadow-[var(--shadow-lg)] flex items-center justify-center pointer-events-none ${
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
                    <circle cx="48" cy="48" r="5" fill="var(--bg-elevated)" stroke="var(--accent-warm)" strokeWidth="2.5" />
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
}
