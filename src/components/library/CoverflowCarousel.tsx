import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';

export interface CoverflowItem {
  id: string;
  title: string;
  subtitle: string;
  meta: string;
  artworkUrl?: string;
  onPlay: () => void;
  onOpen: () => void;
}

interface CoverflowCarouselProps {
  items: CoverflowItem[];
}

export function CoverflowCarousel({ items }: CoverflowCarouselProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const reducedMotion = useReducedMotionPref();

  const updateCardTransforms = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const centerX = containerRect.left + containerRect.width / 2;
    const stride = 172;

    let closestIdx = 0;
    let closestDist = Infinity;

    cardRefs.current.forEach((el, idx) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const dist = cardCenter - centerX;
      const absDist = Math.abs(dist);

      if (absDist < closestDist) {
        closestDist = absDist;
        closestIdx = idx;
      }

      const norm = Math.max(-2.2, Math.min(2.2, dist / stride));
      const absNorm = Math.min(1.4, Math.abs(norm));
      const scale = 1 - absNorm * 0.16;
      const opacity = Math.max(0.55, 1 - absNorm * 0.25);
      const rotateY = reducedMotion ? 0 : Math.max(-16, Math.min(16, -norm * 12));

      el.style.transform = `perspective(900px) rotateY(${rotateY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(20 - Math.round(absNorm * 10));
    });

    setActiveIndex(closestIdx);
  }, [reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateCardTransforms();
      });
    };

    updateCardTransforms();
    container.addEventListener('scroll', onScroll, { passive: true });
    const ro = new ResizeObserver(updateCardTransforms);
    ro.observe(container);

    return () => {
      container.removeEventListener('scroll', onScroll);
      ro.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [items.length, updateCardTransforms]);

  const scrollToIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, index));
    const el = cardRefs.current[clamped];
    const container = containerRef.current;
    if (!el || !container) return;

    const targetLeft =
      el.offsetLeft - container.clientWidth / 2 + el.clientWidth / 2;
    container.scrollTo({
      left: targetLeft,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  if (items.length === 0) return null;

  const activeItem = items[Math.min(activeIndex, items.length - 1)];
  const dotCount = Math.min(items.length, 5);
  const activeDot =
    items.length <= 5
      ? activeIndex
      : Math.round((activeIndex / Math.max(1, items.length - 1)) * 4);

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <div
          ref={containerRef}
          role="region"
          aria-label="Album Coverflow Carousel"
          onPointerDown={(e) => {
            if (e.pointerType === 'touch') return;
            const container = containerRef.current;
            if (!container) return;
            dragStateRef.current = {
              isDown: true,
              startX: e.clientX,
              scrollLeft: container.scrollLeft,
              moved: false,
            };
          }}
          onPointerMove={(e) => {
            if (!dragStateRef.current.isDown) return;
            const container = containerRef.current;
            if (!container) return;
            const dx = e.clientX - dragStateRef.current.startX;
            if (Math.abs(dx) > 6) {
              dragStateRef.current.moved = true;
            }
            container.scrollLeft = dragStateRef.current.scrollLeft - dx;
          }}
          onPointerUp={() => {
            dragStateRef.current.isDown = false;
          }}
          onPointerCancel={() => {
            dragStateRef.current.isDown = false;
          }}
          className="flex items-start gap-2.5 overflow-x-auto no-scrollbar snap-x snap-mandatory py-2 select-none cursor-grab active:cursor-grabbing"
          style={{
            paddingLeft: 'calc(50% - 80px)',
            paddingRight: 'calc(50% - 80px)',
            touchAction: 'pan-x pan-y',
          }}
        >
          {items.map((item, idx) => {
            const isCenter = idx === activeIndex;
            return (
              <div
                key={item.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className="snap-center shrink-0 w-[160px] flex flex-col items-center will-change-transform"
              >
                <div className="relative w-[160px] h-[160px]">
                  <button
                    type="button"
                    onClick={() => {
                      if (dragStateRef.current.moved) {
                        dragStateRef.current.moved = false;
                        return;
                      }
                      if (isCenter) {
                        item.onOpen();
                      } else {
                        scrollToIndex(idx);
                      }
                    }}
                    aria-label={`${item.title} by ${item.subtitle}`}
                    className={`w-[160px] h-[160px] rounded-[18px] overflow-hidden border bg-[var(--bg-card)] shadow-[var(--shadow-md)] block relative ${
                      isCenter
                        ? 'border-[var(--accent-primary)]/35'
                        : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    {item.artworkUrl ? (
                      <img
                        src={item.artworkUrl}
                        alt={item.title}
                        draggable={false}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[var(--bg-secondary)] flex flex-col items-center justify-center p-4">
                        <svg
                          width="52"
                          height="52"
                          viewBox="0 0 48 48"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle
                            cx="24"
                            cy="24"
                            r="18"
                            fill="var(--bg-card)"
                            stroke="var(--border-subtle)"
                            strokeWidth="1.5"
                          />
                          <path
                            d="M11 25C15 19 19 19 24 24C29 29 33 29 37 23"
                            stroke="var(--accent-primary)"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <circle cx="24" cy="24" r="3" fill="var(--accent-teal)" />
                        </svg>
                      </div>
                    )}
                  </button>

                  {isCenter && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        item.onPlay();
                      }}
                      aria-label={`Play ${item.title}`}
                      className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-[#172033]/85 text-white flex items-center justify-center shadow-[var(--shadow-md)] hover:bg-[var(--accent-primary)] active:scale-95 transition-all"
                    >
                      <Play size={14} fill="currentColor" className="ml-0.5" />
                    </button>
                  )}
                </div>

                {!isCenter && (
                  <p className="text-[11.5px] font-medium text-[var(--text-secondary)] truncate w-full text-center mt-1.5 px-1">
                    {item.title}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Desktop quick step arrows */}
        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Previous item in coverflow"
              className="hidden sm:flex absolute left-1 top-[78px] z-30 w-8 h-8 rounded-full bg-[var(--bg-elevated)]/95 border border-[var(--border-subtle)] items-center justify-center text-[var(--text-primary)] shadow-[var(--shadow-sm)] disabled:opacity-30 hover:border-[var(--accent-primary)]"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              disabled={activeIndex === items.length - 1}
              aria-label="Next item in coverflow"
              className="hidden sm:flex absolute right-1 top-[78px] z-30 w-8 h-8 rounded-full bg-[var(--bg-elevated)]/95 border border-[var(--border-subtle)] items-center justify-center text-[var(--text-primary)] shadow-[var(--shadow-sm)] disabled:opacity-30 hover:border-[var(--accent-primary)]"
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>

      {/* Centered Active Title, Meta & Dot Indicators (Matching Reference Image 2) */}
      {activeItem && (
        <div className="text-center space-y-1">
          <button type="button" onClick={activeItem.onOpen} className="max-w-full">
            <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate px-4">
              {activeItem.title}
            </p>
            <p className="text-[11.5px] text-[var(--text-secondary)] truncate px-4">
              {activeItem.subtitle} • {activeItem.meta}
            </p>
          </button>

          {items.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 pt-1" aria-hidden="true">
              {Array.from({ length: dotCount }, (_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-200 ${
                    i === activeDot
                      ? 'w-3.5 bg-[var(--accent-primary)]'
                      : 'w-1.5 bg-[var(--border-subtle)]'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
