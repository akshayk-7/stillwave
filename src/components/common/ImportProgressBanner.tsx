import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { useLibraryStore } from '../../store/libraryStore';

export function ImportProgressBanner() {
  const isImporting = useLibraryStore((s) => s.isImporting);
  const progress = useLibraryStore((s) => s.importProgress);
  const dismiss = useLibraryStore((s) => s.dismissImportProgress);

  if (!progress) return null;

  const pct = progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0;
  const importedCount = progress.completed - progress.skippedDuplicates - progress.errors.length;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-[calc(var(--safe-top)+12px)] left-1/2 -translate-x-1/2 z-[var(--z-toast)] w-[calc(100%-24px)] max-w-md rounded-[14px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-4 shadow-[var(--shadow-lg)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {isImporting ? (
            <Loader2 size={18} className="text-[var(--accent-primary)] animate-spin shrink-0" />
          ) : progress.errors.length > 0 ? (
            <AlertCircle size={18} className="text-[var(--danger)] shrink-0" />
          ) : (
            <CheckCircle2 size={18} className="text-[var(--accent-primary)] shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
              {isImporting
                ? `Importing ${progress.completed} of ${progress.total}...`
                : `Imported ${Math.max(0, importedCount)} track${importedCount === 1 ? '' : 's'}`}
            </p>
            <p className="text-[12px] text-[var(--text-secondary)] truncate">
              {isImporting
                ? progress.currentFile
                : [
                    progress.skippedDuplicates > 0
                      ? `${progress.skippedDuplicates} duplicate${progress.skippedDuplicates === 1 ? '' : 's'} skipped`
                      : null,
                    progress.errors.length > 0
                      ? `${progress.errors.length} failed`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' • ') || 'Stored locally in IndexedDB'}
            </p>
          </div>
        </div>
        {!isImporting && (
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss import status"
            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {isImporting && (
        <div className="mt-3 h-1.5 w-full rounded-full bg-[var(--progress-track)] overflow-hidden">
          <div
            className="h-full bg-[var(--accent-primary)] transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      {!isImporting && progress.errors.length > 0 && (
        <ul className="mt-2.5 max-h-24 overflow-y-auto space-y-1 border-t border-[var(--border-subtle)] pt-2">
          {progress.errors.map((err, i) => (
            <li key={`${err.fileName}-${i}`} className="text-[11px] text-[var(--danger)]">
              <span className="font-medium">{err.fileName}:</span> {err.reason}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
