import { Disc3 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useRef } from 'react';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';
import { formatDuration } from '../../utils/formatTime';

interface CircularProgressArtworkProps {
  artworkUrl?: string;
  title: string;
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
}

export function CircularProgressArtwork({
  artworkUrl,
  title,
  currentTime,
  duration,
  onSeek,
}: CircularProgressArtworkProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const reducedMotion = useReducedMotionPref();

  const size = 264;
  const strokeWidth = 3.5;
  const radius = 122;
  const cx = size / 2;
  const cy = size / 2;

  // 270-degree open arc at the bottom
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

  // Convert standard clock angle (0 = top) to our 270deg arc starting at 225deg (bottom-left)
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

    // Normalize relative to arcStartClock (225deg)
    let rel = angleDeg - arcStartClock;
    if (rel < 0) rel += 360;
    if (rel > sweepDeg) {
      // Snap to closest endpoint if user touches the bottom gap
      rel = rel - sweepDeg < (360 - sweepDeg) / 2 ? sweepDeg : 0;
    }

    const ratio = Math.min(1, Math.max(0, rel / sweepDeg));
    onSeek(ratio * duration);
  };

  return (
    <div className="relative flex flex-col items-center">
      <div className="relative w-[264px] h-[264px] flex items-center justify-center">
        <svg
          ref={svgRef}
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="absolute inset-0 touch-none cursor-pointer"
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
            stroke="#42483F"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          {activePath && (
            <path
              d={activePath}
              fill="none"
              stroke="#B18A5A"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
          )}
          <circle
            cx={thumbPos.x}
            cy={thumbPos.y}
            r={5.5}
            fill="#F0EEE6"
            stroke="#B18A5A"
            strokeWidth={2}
          />
        </svg>

        <div className="w-[212px] h-[212px] rounded-full overflow-hidden bg-[#1C211D] border border-[#343B34] shadow-[0_16px_40px_rgba(0,0,0,0.48)] flex items-center justify-center pointer-events-none">
          <AnimatePresence mode="wait">
            <motion.div
              key={artworkUrl ?? title}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="w-full h-full flex items-center justify-center"
            >
              {artworkUrl ? (
                <img
                  src={artworkUrl}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Disc3 size={56} strokeWidth={1.25} className="text-[#8D9984]" />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="w-[240px] flex items-center justify-between -mt-4 text-[12px] text-[#A6ADA2] tabular-nums">
        <span>{formatDuration(currentTime)}</span>
        <span>{formatDuration(duration)}</span>
      </div>
    </div>
  );
}
