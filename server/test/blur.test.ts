import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { blurPhoto, parseRegions, toPixels } from '../src/lib/blur.js';

/** Face blur: no database needed. */
let dir = '';
beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'sv-blur-'));
});
afterAll(() => rm(dir, { recursive: true, force: true }));

/** A 200x100 checkerboard: sharp detail everywhere, so blur shows as lost contrast. */
async function checker(name: string): Promise<string> {
  const w = 200;
  const h = 100;
  const px = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.fill(((x >> 2) + (y >> 2)) % 2 ? 255 : 0, (y * w + x) * 3, (y * w + x) * 3 + 3);
  const file = path.join(dir, name);
  await sharp(px, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 95 }).toFile(file);
  return file;
}

/** Standard deviation of grey levels inside a box: high for sharp detail, low once blurred. */
async function contrast(file: string, box: { left: number; top: number; width: number; height: number }) {
  // stats() reads the image it is given, so cut the box out first.
  const s = await sharp(await sharp(file).extract(box).greyscale().toBuffer()).stats();
  return s.channels[0].stdev;
}

describe('face blur', () => {
  it('reads marked boxes and clips them to the photo', () => {
    expect(parseRegions('[{"x":0.9,"y":-0.1,"w":0.3,"h":0.5},{"x":"a"},{"x":0.1,"y":0.1,"w":0,"h":0.2}]')).toEqual([
      { x: 0.9, y: 0, w: expect.closeTo(0.1, 5), h: 0.4 },
    ]);
    expect(parseRegions('not json')).toEqual([]);
    expect(toPixels({ x: 0.5, y: 0.5, w: 0.25, h: 0.5 }, 200, 100)).toEqual({ left: 100, top: 50, width: 50, height: 50 });
  });

  it('blurs only the boxes the caseworker marked', async () => {
    const file = await checker('hand.jpg');
    expect(await blurPhoto(file, [{ x: 0, y: 0, w: 0.5, h: 1 }])).toBe('hand');
    expect(await contrast(file, { left: 10, top: 10, width: 80, height: 80 })).toBeLessThan(40);
    expect(await contrast(file, { left: 110, top: 10, width: 80, height: 80 })).toBeGreaterThan(90);
  });

  it('blurs the whole photo when no face is found', async () => {
    const file = await checker('later.jpg');
    expect(await blurPhoto(file, [])).toBe('whole_photo');
    expect(await contrast(file, { left: 110, top: 10, width: 80, height: 80 })).toBeLessThan(40);
  }, 60000);
});
