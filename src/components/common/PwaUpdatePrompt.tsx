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
      className="fixed top-[calc(var(--safe-top)+12px)] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-md rounded-[12px] bg-[#292F29] border border-[#B18A5A]/60 px-4 py-3 shadow-[0_16px_40px_rgba(0,0,0,0.48)] flex items-center justify-between gap-3"
    >
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-[#F0EEE6]">Update available</p>
        <p className="text-[11px] text-[#A6ADA2]">
          Reload to apply the latest offline version.
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => void updateServiceWorker(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#B18A5A] text-[#141714] text-[12px] font-semibold"
        >
          <RefreshCw size={13} />
          <span>Reload</span>
        </button>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          aria-label="Dismiss update notification"
          className="p-1.5 text-[#A6ADA2] hover:text-[#F0EEE6]"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}

