export const designStyles = ['Material 3 Expressive', 'Material 3', 'Material You', 'Expressive candidate', 'Unclassified'] as const;

export type DesignStyle = (typeof designStyles)[number];
export type ImageKind = 'screen' | 'promo' | 'unreviewed';
export type Region = { element: string; x: number; y: number; width: number; height: number };

export function designFor(tag: string | null, verified: boolean): DesignStyle {
  if (verified) return 'Material 3 Expressive';
  if (tag === 'MD3E') return 'Expressive candidate';
  if (tag === 'MY' || tag === 'MDY') return 'Material You';
  if (tag === 'MD') return 'Material 3';
  return 'Unclassified';
}

export function classifyImage({ origin, source }: { origin?: string; source: string }, reviewed?: ImageKind): ImageKind {
  if (reviewed) return reviewed;
  if (origin === 'emulator' || origin === 'publisher-render') return 'screen';
  return URL.canParse(source) && new URL(source).hostname === 'play.google.com' ? 'promo' : 'unreviewed';
}

export function validRegion({ x, y, width, height }: Region) {
  return [x, y, width, height].every(Number.isFinite) && x >= 0 && y >= 0 &&
    width > 0 && height > 0 && x + width <= 1 && y + height <= 1 && width * height <= 0.75;
}
