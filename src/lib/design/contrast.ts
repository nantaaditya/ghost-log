/** WCAG contrast for the oklch() colours used by the design tokens in globals.css. */

export interface Oklch {
  l: number;
  c: number;
  h: number;
  alpha: number;
}

const OKLCH_PATTERN = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+)(%?))?\s*\)$/;

export function parseOklch(value: string): Oklch {
  const match = OKLCH_PATTERN.exec(value.trim());
  if (!match) throw new Error(`Not an oklch() colour: ${value}`);
  const [, l, c, h, alpha, percent] = match;
  const alphaValue = alpha === undefined ? 1 : percent ? Number(alpha) / 100 : Number(alpha);
  return { l: Number(l), c: Number(c), h: Number(h), alpha: alphaValue };
}

function toOklab({ l, c, h }: Oklch): { l: number; a: number; b: number } {
  const radians = (h * Math.PI) / 180;
  return { l, a: c * Math.cos(radians), b: c * Math.sin(radians) };
}

function fromOklab(l: number, a: number, b: number): Oklch {
  const c = Math.hypot(a, b);
  const h = c < 1e-9 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return { l, c, h, alpha: 1 };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function relativeLuminance(color: Oklch): number {
  const { l, a, b } = toOklab(color);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;

  const r = clamp01(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_);
  const g = clamp01(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_);
  const blue = clamp01(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_);

  return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
}

/** WCAG 2 contrast ratio between two opaque colours (1 to 21). */
export function contrastRatio(first: Oklch, second: Oklch): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * The colour a translucent foreground appears as over an opaque surface. Blended in OKLab, which is
 * close to (not identical with) how a browser composites; keep a small margin on any threshold.
 */
export function compositeOver(foreground: Oklch, surface: Oklch): Oklch {
  if (foreground.alpha >= 1) return foreground;
  const top = toOklab(foreground);
  const bottom = toOklab(surface);
  const mix = (above: number, below: number) => foreground.alpha * above + (1 - foreground.alpha) * below;
  return fromOklab(mix(top.l, bottom.l), mix(top.a, bottom.a), mix(top.b, bottom.b));
}
