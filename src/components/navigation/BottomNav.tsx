import { Home, ListMusic, Music, Settings } from 'lucide-react';
import { motion } from 'motion/react';
import type { ScreenRoute } from '../../types/music';
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref';

interface BottomNavProps {
  activeTab: ScreenRoute['tab'];
  onNavigate: (route: ScreenRoute) => void;
}

const NAV_ITEMS: Array<{
  id: 'home' | 'songs' | 'playlists' | 'settings';
  label: string;
  Icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'songs', label: 'Songs', Icon: Music },
  { id: 'playlists', label: 'Playlists', Icon: ListMusic },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export function BottomNav({ activeTab, onNavigate }: BottomNavProps) {
  const reducedMotion = useReducedMotionPref();
  const effectiveTab =
    activeTab === 'albums' || activeTab === 'artists' ? 'songs' : activeTab;

  return (
    <nav
      aria-label="Primary dock navigation"
      className="fixed bottom-0 inset-x-0 z-[var(--z-dock)] px-3 pb-[calc(var(--safe-bottom)+10px)] pointer-events-none"
    >
      <div
        className="max-w-md mx-auto h-[62px] rounded-[22px] border border-[var(--border-subtle)] shadow-[var(--shadow-md)] px-1.5 grid grid-cols-4 items-center pointer-events-auto backdrop-blur-md"
        style={{ backgroundColor: 'var(--dock-bg)' }}
      >
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = effectiveTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate({ tab: id })}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex flex-col items-center justify-center gap-0.5 h-[48px] rounded-[16px] transition-colors"
            >
              {isActive && (
                <motion.span
                  layoutId="dock-active-pill"
                  transition={
                    reducedMotion
                      ? { duration: 0.01 }
                      : { type: 'spring', stiffness: 420, damping: 32 }
                  }
                  className="absolute inset-0.5 rounded-[15px] bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/20"
                />
              )}
              <motion.span
                animate={
                  reducedMotion
                    ? undefined
                    : { scale: isActive ? 1.06 : 1, y: isActive ? -0.5 : 0 }
                }
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className={`relative z-10 ${
                  isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon size={19} strokeWidth={isActive ? 2.2 : 1.75} />
              </motion.span>
              <span
                className={`relative z-10 text-[10.5px] tracking-wide transition-colors ${
                  isActive
                    ? 'font-semibold text-[var(--text-primary)]'
                    : 'font-medium text-[var(--text-muted)]'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
