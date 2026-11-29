import { RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div
      role="alert"
      className="fixed top-[calc(var(--safe-top)+12px)] left-1/2 -translate-x-1/2 z-[var(--z-toast)] w-[calc(100%-24px)] max-w-md rounded-[14px] bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/40 px-4 py-3 shadow-[var(--shadow-lg)] flex items-center justify-between gap-3"
    >
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-[var(--text-primary)]">Update available</p>
        <p className="text-[11px] text-[var(--text-secondary)]">
          Reload to apply the latest offline version.
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => void updateServiceWorker(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-[12px] font-semibold"
        >
          <RefreshCw size={13} />
          <span>Reload</span>
        </button>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          aria-label="Dismiss update notification"
          className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
