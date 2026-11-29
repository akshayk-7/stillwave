import { ChevronLeft, ChevronRight, Disc3, Play } from 'lucide-react';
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
    const stride = 192;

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
      const scale = 1 - absNorm * 0.14;
      const opacity = Math.max(0.45, 1 - absNorm * 0.28);
      const rotateY = reducedMotion ? 0 : Math.max(-20, Math.min(20, -norm * 16));
      const translateZ = reducedMotion ? 0 : -absNorm * 28;

      el.style.transform = `perspective(900px) translateZ(${translateZ.toFixed(1)}px) rotateY(${rotateY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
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

  return (
    <div className="space-y-3">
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
          className="flex items-center gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory py-3 select-none cursor-grab active:cursor-grabbing touch-pan-x"
          style={{
            paddingLeft: 'calc(50% - 90px)',
            paddingRight: 'calc(50% - 90px)',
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
                className="snap-center shrink-0 w-[180px] transition-[border-color] duration-200 will-change-transform"
              >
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
                  className={`w-[180px] h-[180px] rounded-[16px] overflow-hidden border bg-[var(--bg-elevated)] shadow-[var(--shadow-md)] block relative ${isCenter
                      ? 'border-[var(--accent-primary)]'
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
                    <div className="w-full h-full bg-[var(--bg-secondary)] flex flex-col items-center justify-center p-4 text-[var(--accent-primary)]">
                      <Disc3 size={40} strokeWidth={1.35} />
                      <span className="mt-2 text-[11px] font-medium text-[var(--text-secondary)] line-clamp-2 text-center">
                        {item.title}
                      </span>
                    </div>
                  )}
                </button>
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
              className="hidden sm:flex absolute left-1 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full bg-[var(--bg-elevated)]/90 border border-[var(--border-subtle)] items-center justify-center text-[var(--text-primary)] shadow-[var(--shadow-sm)] disabled:opacity-30 hover:border-[var(--accent-primary)]"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              disabled={activeIndex === items.length - 1}
              aria-label="Next item in coverflow"
              className="hidden sm:flex absolute right-1 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full bg-[var(--bg-elevated)]/90 border border-[var(--border-subtle)] items-center justify-center text-[var(--text-primary)] shadow-[var(--shadow-sm)] disabled:opacity-30 hover:border-[var(--accent-primary)]"
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>

      {/* Active Centered Item Summary & Action */}
      {activeItem && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]">
          <button
            type="button"
            onClick={activeItem.onOpen}
            className="min-w-0 flex-1 text-left"
          >
            <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
              {activeItem.title}
            </p>
            <p className="text-[12px] text-[var(--text-secondary)] truncate">
              {activeItem.subtitle} • {activeItem.meta}
            </p>
          </button>
          <button
            type="button"
            onClick={activeItem.onPlay}
            aria-label={`Play ${activeItem.title}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-[12px] font-semibold shrink-0 active:scale-[0.97] transition-transform"
          >
            <Play size={14} fill="currentColor" />
            <span>Play</span>
          </button>
        </div>
      )}
    </div>
  );
}

