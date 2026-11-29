import { Disc3, FolderPlus } from 'lucide-react';

interface EmptyLibraryStateProps {
  onImportClick: () => void;
  title?: string;
  description?: string;
}

export function EmptyLibraryState({
  onImportClick,
  title = 'Your personal library is empty',
  description = 'Import local audio files from your device to listen offline. Supported formats include MP3, M4A/AAC, WAV, OGG, and FLAC where supported by your browser.',
}: EmptyLibraryStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-14 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]">
      <div className="w-16 h-16 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-primary)] mb-5">
        <Disc3 size={28} strokeWidth={1.5} />
      </div>
      <h2 className="text-[18px] font-semibold text-[var(--text-primary)] tracking-tight mb-2">
        {title}
      </h2>
      <p className="text-[14px] text-[var(--text-secondary)] max-w-sm leading-relaxed mb-6">
        {description}
      </p>
      <button
        type="button"
        onClick={onImportClick}
        className="inline-flex items-center gap-2.5 px-5 py-3 rounded-[12px] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-[14px] shadow-[var(--shadow-sm)] hover:brightness-105 active:scale-[0.98] transition-all"
      >
        <FolderPlus size={18} />
        <span>Import Music</span>
      </button>
    </div>
  );
}
