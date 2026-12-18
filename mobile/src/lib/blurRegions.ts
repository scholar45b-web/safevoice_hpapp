import type { BlurRegion } from '@/db/types';

/** Boxes smaller than this share of the photo's width or height are taken as a slip of the finger. */
export const MIN_BOX = 0.04;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Read media.blur_regions. Anything that isn't a list of boxes reads as no boxes. */
export function parseRegions(json: string | null | undefined): BlurRegion[] {
  if (!json) return [];
  try {
    const raw: unknown = JSON.parse(json);
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (r): r is BlurRegion => !!r && ['x', 'y', 'w', 'h'].every((k) => typeof (r as Record<string, unknown>)[k] === 'number'),
    );
  } catch {
    return [];
  }
}

/**
 * A box from a drag on a photo shown `width` x `height` on screen, as fractions of the photo.
 * The drag can go any direction and is clipped to the photo. Returns null for a box too small to be a face.
 */
export function boxFromDrag(
  start: { x: number; y: number },
  end: { x: number; y: number },
  width: number,
  height: number,
): BlurRegion | null {
  if (width <= 0 || height <= 0) return null;
  const x1 = clamp(Math.min(start.x, end.x) / width);
  const y1 = clamp(Math.min(start.y, end.y) / height);
  const x2 = clamp(Math.max(start.x, end.x) / width);
  const y2 = clamp(Math.max(start.y, end.y) / height);
  if (x2 - x1 < MIN_BOX || y2 - y1 < MIN_BOX) return null;
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

/** How a photo is shown in the app: boxes blurred, the whole photo blurred, or as taken. */
export function blurMode(m: { kind: string; blur_faces: number; blur_regions: string | null }): 'regions' | 'whole' | 'none' {
  if (m.kind === 'DOCUMENT' || !m.blur_faces) return 'none';
  return parseRegions(m.blur_regions).length ? 'regions' : 'whole';
}

/** The largest size a photo of shape `ratio` (width / height) can be drawn at inside an area, without cropping. */
export function fitPhoto(ratio: number, areaW: number, areaH: number): { width: number; height: number } {
  if (ratio <= 0 || areaW <= 0 || areaH <= 0) return { width: 0, height: 0 };
  return areaW / areaH > ratio ? { width: areaH * ratio, height: areaH } : { width: areaW, height: areaW / ratio };
}
