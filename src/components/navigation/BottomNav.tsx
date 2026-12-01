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
      className="fixed bottom-0 inset-x-0 z-[var(--z-dock)] px-4 pb-[calc(var(--safe-bottom)+10px)] pointer-events-none"
    >
      <div
        className="max-w-[312px] sm:max-w-[340px] mx-auto h-[58px] rounded-full border border-[var(--border-subtle)] shadow-[var(--shadow-md)] px-2 grid grid-cols-4 items-center pointer-events-auto backdrop-blur-md"
        style={{ backgroundColor: 'var(--dock-bg)' }}
      >
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = effectiveTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate({ tab: id })}
              aria-label={label}
              title={label}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex items-center justify-center h-[46px] rounded-full transition-colors"
            >
              {isActive && (
                <motion.span
                  layoutId="dock-active-circle"
                  transition={
                    reducedMotion
                      ? { duration: 0.01 }
                      : { type: 'spring', stiffness: 420, damping: 32 }
                  }
                  className="w-[42px] h-[42px] rounded-full bg-[var(--accent-soft)] absolute"
                />
              )}
              <motion.span
                animate={reducedMotion ? undefined : { scale: isActive ? 1.05 : 1 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className={`relative z-10 ${
                  isActive
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.1 : 1.75} />
              </motion.span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
