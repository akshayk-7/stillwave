const FALLBACK_RGB = '88, 122, 120';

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
 * Returns an RGB triplet string ("r, g, b") restrained into our editorial palette:
 * - Shifts purple/violet/magenta hues (245deg - 335deg) toward warm amber or muted teal.
 * - Keeps saturation gentle so it never turns neon.
 */
export function restrainRgbForTint(r: number, g: number, b: number): string {
  let [h, s, l] = rgbToHsl(r, g, b);

  if (h >= 245 && h <= 335) {
    h = 176; // Shift to muted teal
  }

  const clampedS = Math.min(30, Math.max(12, s * 0.48));
  const clampedL = Math.min(54, Math.max(36, l * 0.75));
  const [rr, gg, bb] = hslToRgb(h, clampedS, clampedL);
  return `${rr}, ${gg}, ${bb}`;
}

/**
 * Normalizes legacy stored "rgba(...)" or "r, g, b" strings into theme-aware rgba().
 */
export function formatTintForTheme(
  storedColor: string | null | undefined,
  theme: 'light' | 'dark'
): string {
  const alpha = theme === 'light' ? 0.14 : 0.2;
  if (!storedColor) return `rgba(${FALLBACK_RGB}, ${alpha})`;

  const match = storedColor.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (!match) return `rgba(${FALLBACK_RGB}, ${alpha})`;

  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const rgb = restrainRgbForTint(r, g, b);
  return `rgba(${rgb}, ${alpha})`;
}

export async function extractDominantColorFromBlob(blob: Blob): Promise<string> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load artwork image'));
      image.src = url;
    });

    const size = 24;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return FALLBACK_RGB;

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 128) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const brightness = (r + g + b) / 3;
      if (brightness < 18 || brightness > 240) continue;

      rSum += r;
      gSum += g;
      bSum += b;
      count++;
    }

    if (count === 0) return FALLBACK_RGB;
    return restrainRgbForTint(
      Math.round(rSum / count),
      Math.round(gSum / count),
      Math.round(bSum / count)
    );
  } catch {
    return FALLBACK_RGB;
  } finally {
    URL.revokeObjectURL(url);
  }
}
