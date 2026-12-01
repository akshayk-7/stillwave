interface BrandWordmarkProps {
  size?: 'sm' | 'md';
  showTagline?: boolean;
}

export function BrandWordmark({
  size = 'sm',
  showTagline = false,
}: BrandWordmarkProps) {
  const iconDim = size === 'md' ? 24 : 18;
  const textClass =
    size === 'md'
      ? 'text-[14px] font-bold tracking-[0.14em] text-[var(--text-primary)] leading-none'
      : 'text-[12px] font-bold tracking-[0.16em] text-[var(--accent-primary)] leading-none';

  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M2.5 14.5C5.8 8.2 9.4 8.2 13.5 14.5C17.6 20.8 21.2 20.8 25.5 13.2"
          stroke="var(--accent-primary)"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M2.5 17C6.8 20.5 10.6 19.8 14.5 14.2C18.2 9 21.8 9.5 25.5 15.2"
          stroke="var(--accent-teal)"
          strokeWidth="1.7"
          strokeLinecap="round"
          opacity="0.88"
        />
      </svg>
      <span className="inline-flex flex-col">
        <span className={textClass}>STILLWAVE</span>
        {showTagline && (
          <span className="text-[11px] text-[var(--text-secondary)] mt-0.5 tracking-normal leading-tight">
            Your music. Your space.
          </span>
        )}
      </span>
    </span>
  );
}
