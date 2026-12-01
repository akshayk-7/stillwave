interface ArtworkImageProps {
  src?: string;
  alt: string;
  sizeClass?: string;
  roundedClass?: string;
  iconSize?: number;
}

export function ArtworkImage({
  src,
  alt,
  sizeClass = 'w-12 h-12',
  roundedClass = 'rounded-[10px]',
  iconSize = 20,
}: ArtworkImageProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={`${sizeClass} ${roundedClass} object-cover shrink-0 bg-[var(--bg-secondary)] border border-[var(--border-subtle)]`}
      />
    );
  }

  return (
    <div
      aria-label={alt}
      className={`${sizeClass} ${roundedClass} shrink-0 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex items-center justify-center overflow-hidden relative`}
    >
      <svg
        width={Math.max(iconSize, 20)}
        height={Math.max(iconSize, 20)}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="24"
          cy="24"
          r="17"
          stroke="var(--border-subtle)"
          strokeWidth="1.8"
          fill="var(--bg-card)"
        />
        <circle
          cx="24"
          cy="24"
          r="11.5"
          stroke="var(--accent-primary)"
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />
        <path
          d="M11 25C15 19 19 19 24 24C29 29 33 29 37 23"
          stroke="var(--accent-primary)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="24" cy="24" r="2.6" fill="var(--accent-teal)" />
      </svg>
    </div>
  );
}
