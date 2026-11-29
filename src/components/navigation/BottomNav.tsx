import { Home, ListMusic, Music, Settings } from 'lucide-react';
import type { ScreenRoute } from '../../types/music';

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
  const effectiveTab =
    activeTab === 'albums' || activeTab === 'artists' ? 'songs' : activeTab;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 z-30 bg-[#1C211D]/95 backdrop-blur-md border-t border-[#343B34] pb-[var(--safe-bottom)]"
    >
      <div className="max-w-3xl mx-auto h-[64px] grid grid-cols-4">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = effectiveTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate({ tab: id })}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                isActive ? 'text-[#B18A5A]' : 'text-[#A6ADA2] hover:text-[#F0EEE6]'
              }`}
            >
              <Icon size={20} strokeWidth={isActive ? 2.1 : 1.75} />
              <span className="text-[11px] font-medium tracking-wide">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

