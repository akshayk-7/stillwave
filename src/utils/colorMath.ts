import type { AmbientIntensity, AmbientPalette, ResolvedTheme } from '../types/music';

const FALLBACK_RGB = '52, 120, 246';

export const DEFAULT_AMBIENT_PALETTE: AmbientPalette = {
  primaryRgb: '52, 120, 246',
  secondaryRgb: '37, 166, 161',
  accentRgb: '241, 154, 98',
};

const paletteCache = new Map<string, AmbientPalette>();

export function getCachedPalette(artworkId: string | null | undefined): AmbientPalette | null {
  if (!artworkId) return null;
  return paletteCache.get(artworkId) ?? null;
}

export function setCachedPalette(artworkId: string | null | undefined, palette: AmbientPalette): void {
  if (!artworkId) return;
  paletteCache.set(artworkId, palette);
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return [h, s * 100, l * 100];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;

  if (h < 60) {
    rp = c; gp = x; bp = 0;
  } else if (h < 120) {
    rp = x; gp = c; bp = 0;
  } else if (h < 180) {
    rp = 0; gp = c; bp = x;
  } else if (h < 240) {
    rp = 0; gp = x; bp = c;
  } else if (h < 300) {
    rp = x; gp = 0; bp = c;
  } else {
    rp = c; gp = 0; bp = x;
  }

  return [
    Math.round((rp + m) * 255),
    Math.round((gp + m) * 255),
    Math.round((bp + m) * 255),
  ];
}

/**
 * Restrains any sampled RGB triplet into a balanced ambient tone:
 * - Preserves warm sunsets, coastal blues, and forest greens naturally.
 * - Caps saturation to prevent neon spikes and shifts harsh magenta/violet slightly.
 */
export function restrainRgbForTint(r: number, g: number, b: number): string {
  let [h, s, l] = rgbToHsl(r, g, b);

  // Softly tame neon magenta/violet into muted slate-blue or warm dusk
  if (h >= 275 && h <= 335 && s > 35) {
    h = h < 305 ? 232 : 18;
  }

  const clampedS = Math.min(52, Math.max(18, s * 0.62));
  const clampedL = Math.min(62, Math.max(34, l * 0.8));
  const [rr, gg, bb] = hslToRgb(h, clampedS, clampedL);
  return `${rr}, ${gg}, ${bb}`;
}

export function formatTintForTheme(
  storedColor: string | null | undefined,
  theme: ResolvedTheme
): string {
  const alpha = theme === 'light' ? 0.1 : 0.18;
  if (!storedColor) return `rgba(${FALLBACK_RGB}, ${alpha})`;

  const match = storedColor.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (!match) return `rgba(${FALLBACK_RGB}, ${alpha})`;

  const rgb = restrainRgbForTint(Number(match[1]), Number(match[2]), Number(match[3]));
  return `rgba(${rgb}, ${alpha})`;
}

export async function extractAmbientPaletteFromBlob(
  blob: Blob,
  cacheKey?: string | null
): Promise<{ dominantColor: string; palette: AmbientPalette }> {
  if (cacheKey && paletteCache.has(cacheKey)) {
    const cached = paletteCache.get(cacheKey)!;
    return { dominantColor: cached.primaryRgb, palette: cached };
  }

  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load artwork image'));
      image.src = url;
    });

    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { dominantColor: FALLBACK_RGB, palette: DEFAULT_AMBIENT_PALETTE };
    }

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    // 12 hue buckets (30deg each) + neutral bucket
    const buckets = Array.from({ length: 13 }, () => ({
      r: 0,
      g: 0,
      b: 0,
      weight: 0,
    }));

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 128) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = (r + g + b) / 3;
      if (lum < 14 || lum > 242) continue;

      const [h, s] = rgbToHsl(r, g, b);
      const bucketIdx = s < 12 ? 12 : Math.floor(h / 30) % 12;
      const weight = s < 12 ? 0.5 : 1 + s / 100;

      buckets[bucketIdx].r += r * weight;
      buckets[bucketIdx].g += g * weight;
      buckets[bucketIdx].b += b * weight;
      buckets[bucketIdx].weight += weight;
    }

    const sorted = buckets
      .filter((b) => b.weight > 0)
      .sort((a, b) => b.weight - a.weight);

    if (sorted.length === 0) {
      return { dominantColor: FALLBACK_RGB, palette: DEFAULT_AMBIENT_PALETTE };
    }

    const toRgb = (b: { r: number; g: number; b: number; weight: number }) =>
      restrainRgbForTint(
        Math.round(b.r / b.weight),
        Math.round(b.g / b.weight),
        Math.round(b.b / b.weight)
      );

    const primaryRgb = toRgb(sorted[0]);
    const secondaryRgb = sorted[1] ? toRgb(sorted[1]) : primaryRgb;
    const accentRgb = sorted[2] ? toRgb(sorted[2]) : secondaryRgb;

    const palette: AmbientPalette = { primaryRgb, secondaryRgb, accentRgb };
    if (cacheKey) {
      paletteCache.set(cacheKey, palette);
    }
    return { dominantColor: primaryRgb, palette };
  } catch {
    return { dominantColor: FALLBACK_RGB, palette: DEFAULT_AMBIENT_PALETTE };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function extractDominantColorFromBlob(blob: Blob): Promise<string> {
  const { dominantColor } = await extractAmbientPaletteFromBlob(blob);
  return dominantColor;
}

export function buildAmbientBackgroundGradient(
  palette: AmbientPalette | null | undefined,
  theme: ResolvedTheme,
  intensity: AmbientIntensity
): string {
  const p = palette ?? DEFAULT_AMBIENT_PALETTE;

  const alphaMap: Record<ResolvedTheme, Record<AmbientIntensity, [number, number, number]>> = {
    light: {
      subtle: [0.09, 0.06, 0.05],
      balanced: [0.15, 0.11, 0.08],
      strong: [0.22, 0.16, 0.12],
    },
    dark: {
      subtle: [0.16, 0.11, 0.08],
      balanced: [0.24, 0.17, 0.12],
      strong: [0.32, 0.23, 0.16],
    },
  };

  const [a1, a2, a3] = alphaMap[theme][intensity];

  return [
    `radial-gradient(circle at 50% 22%, rgba(${p.primaryRgb}, ${a1}) 0%, transparent 62%)`,
    `radial-gradient(circle at 18% 42%, rgba(${p.secondaryRgb}, ${a2}) 0%, transparent 56%)`,
    `radial-gradient(circle at 84% 38%, rgba(${p.accentRgb}, ${a3}) 0%, transparent 56%)`,
  ].join(', ');
}
