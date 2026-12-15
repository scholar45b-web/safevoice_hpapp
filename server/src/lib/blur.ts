import { rename } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';

/** A box on the photo as fractions of its width and height (0..1), as the phone marks it. */
export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

const regionSchema = z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() });
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Read blur_regions JSON from the phone. Bad entries are dropped; boxes are clipped to the photo. */
export function parseRegions(json: unknown): Region[] {
  let raw: unknown = json;
  if (typeof json === 'string') {
    try {
      raw = JSON.parse(json);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(raw)) return [];
  const out: Region[] = [];
  for (const item of raw) {
    const r = regionSchema.safeParse(item);
    if (!r.success) continue;
    const x = clamp(r.data.x);
    const y = clamp(r.data.y);
    const w = clamp(r.data.x + r.data.w) - x;
    const h = clamp(r.data.y + r.data.h) - y;
    if (w > 0.005 && h > 0.005) out.push({ x, y, w, h });
  }
  return out.slice(0, 50);
}

/** Pixel box for a region, at least 1 px and inside the image. */
export function toPixels(r: Region, width: number, height: number) {
  const left = Math.min(width - 1, Math.max(0, Math.round(r.x * width)));
  const top = Math.min(height - 1, Math.max(0, Math.round(r.y * height)));
  return {
    left,
    top,
    width: Math.max(1, Math.min(width - left, Math.round(r.w * width))),
    height: Math.max(1, Math.min(height - top, Math.round(r.h * height))),
  };
}

/**
 * Burn a heavy blur into each region of the photo at `file`, replacing the file.
 * The photo is turned upright first (the phone marks what it shows on screen), and the saved copy has
 * no EXIF data, so the phone's GPS tag does not travel with it either.
 */
export async function blurRegionsInFile(file: string, regions: Region[]): Promise<void> {
  const upright = await sharp(file).rotate().toBuffer({ resolveWithObject: true });
  const { width, height } = upright.info;
  const patches = await Promise.all(
    regions.map(async (r) => {
      const box = toPixels(r, width, height);
      // Shrink to a few pixels and back (pixelate), then blur: the face cannot be read or sharpened back.
      const small = await sharp(upright.data).extract(box).resize(Math.max(1, Math.round(box.width / 16)), Math.max(1, Math.round(box.height / 16))).toBuffer();
      const input = await sharp(small).resize(box.width, box.height, { kernel: 'nearest' }).blur(Math.max(3, box.width / 12)).toBuffer();
      return { input, left: box.left, top: box.top };
    }),
  );
  const tmp = `${file}.blurring${path.extname(file)}`;
  await sharp(upright.data).composite(patches).toFile(tmp);
  await rename(tmp, file);
}

type FaceApi = typeof import('@vladmandic/face-api');
let faceApi: Promise<FaceApi> | null = null;

/** Load the face finder once. It is only needed for photos left to "blur later". */
function loadFaceApi(): Promise<FaceApi> {
  faceApi ??= (async () => {
    const require = createRequire(import.meta.url);
    const tf = require('@tensorflow/tfjs-node');
    const api = require('@vladmandic/face-api') as FaceApi;
    await tf.ready();
    const modelDir = path.join(path.dirname(require.resolve('@vladmandic/face-api/package.json')), 'model');
    await api.nets.ssdMobilenetv1.loadFromDisk(modelDir);
    return api;
  })();
  return faceApi;
}

/** Find faces in a photo. Boxes are padded so hair and chin are covered too. */
export async function findFaces(file: string): Promise<Region[]> {
  const api = await loadFaceApi();
  const require = createRequire(import.meta.url);
  const tf = require('@tensorflow/tfjs-node');
  const { data, info } = await sharp(file).rotate().removeAlpha().jpeg().toBuffer({ resolveWithObject: true });
  const tensor = tf.node.decodeImage(data, 3);
  try {
    const found = await api.detectAllFaces(tensor, new api.SsdMobilenetv1Options({ minConfidence: 0.3 }));
    return found.map((d) => {
      const b = d.box;
      const padX = b.width * 0.25;
      const padY = b.height * 0.35;
      return {
        x: (b.x - padX) / info.width,
        y: (b.y - padY) / info.height,
        w: (b.width + padX * 2) / info.width,
        h: (b.height + padY * 2) / info.height,
      };
    });
  } finally {
    tensor.dispose();
  }
}

export type BlurMethod = 'hand' | 'faces_found' | 'whole_photo';

/**
 * Blur a stored photo. Boxes the caseworker marked are used as they are. With none, faces are found on the
 * server. If none are found, or the face finder cannot run, the whole photo is blurred, because the client
 * asked for faces to be hidden and a missed face cannot be taken back.
 */
export async function blurPhoto(file: string, marked: Region[]): Promise<BlurMethod> {
  if (marked.length) {
    await blurRegionsInFile(file, marked);
    return 'hand';
  }
  let faces: Region[] = [];
  try {
    faces = parseRegions(await findFaces(file));
  } catch (err) {
    console.error('Face finder could not run; blurring the whole photo', err);
  }
  if (faces.length) {
    await blurRegionsInFile(file, faces);
    return 'faces_found';
  }
  await blurRegionsInFile(file, [{ x: 0, y: 0, w: 1, h: 1 }]);
  return 'whole_photo';
}
