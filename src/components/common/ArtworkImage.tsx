import { Disc3 } from 'lucide-react';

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
        className={`${sizeClass} ${roundedClass} object-cover shrink-0 bg-[#1C211D] border border-[#343B34]`}
      />
    );
  }

  return (
    <div
      aria-label={alt}
      className={`${sizeClass} ${roundedClass} shrink-0 bg-[#1C211D] border border-[#343B34] flex items-center justify-center text-[#8D9984]`}
    >
      <Disc3 size={iconSize} strokeWidth={1.5} />
    </div>
  );
}

