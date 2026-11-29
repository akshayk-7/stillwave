interface BrandWordmarkProps {
  size?: 'sm' | 'md';
  showTagline?: boolean;
}

export function BrandWordmark({
  size = 'sm',
  showTagline = false,
}: BrandWordmarkProps) {
  const iconDim = size === 'md' ? 20 : 16;
  const textClass =
    size === 'md'
      ? 'text-[14px] font-semibold tracking-[0.2em] text-[var(--text-primary)]'
      : 'text-[11px] font-semibold tracking-[0.18em] text-[var(--accent-primary)]';

  return (
    <span className="inline-flex flex-col">
      <span className="inline-flex items-center gap-2">
        <svg
          width={iconDim}
          height={iconDim}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M2.5 12.5C5.2 7.5 8.2 7.5 11.5 12.5C14.8 17.5 17.8 17.5 21.5 11.5"
            stroke="var(--accent-primary)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M2.5 14.5C6 17.5 9.2 17 12.5 12.2C15.6 7.8 18.6 8.2 21.5 13.2"
            stroke="var(--accent-secondary)"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.85"
          />
          <circle cx="18.2" cy="8.2" r="1.4" fill="var(--accent-warm)" />
        </svg>
        <span className={textClass}>STILLWAVE</span>
      </span>
      {showTagline && (
        <span className="text-[11px] text-[var(--text-secondary)] mt-0.5 tracking-normal">
          Your music. Your space.
        </span>
      )}
    </span>
  );
}

