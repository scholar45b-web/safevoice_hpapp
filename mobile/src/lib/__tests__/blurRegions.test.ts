import { describe, expect, it } from '@jest/globals';
import { blurMode, boxFromDrag, fitPhoto, parseRegions } from '../blurRegions';

describe('face blur boxes', () => {
  it('makes a box from a drag in any direction, clipped to the photo', () => {
    expect(boxFromDrag({ x: 150, y: 80 }, { x: 50, y: 20 }, 200, 100)).toEqual({ x: 0.25, y: 0.2, w: 0.5, h: expect.closeTo(0.6, 5) });
    expect(boxFromDrag({ x: 180, y: 50 }, { x: 260, y: 140 }, 200, 100)).toEqual({ x: 0.9, y: 0.5, w: expect.closeTo(0.1, 5), h: 0.5 });
  });
  it('ignores a tap or a tiny drag', () => {
    expect(boxFromDrag({ x: 10, y: 10 }, { x: 12, y: 40 }, 200, 100)).toBeNull();
  });
  it('reads saved boxes and ignores bad data', () => {
    expect(parseRegions('[{"x":0.1,"y":0.2,"w":0.3,"h":0.4},{"x":"a"}]')).toEqual([{ x: 0.1, y: 0.2, w: 0.3, h: 0.4 }]);
    expect(parseRegions('oops')).toEqual([]);
    expect(parseRegions(null)).toEqual([]);
  });
  it('blurs marked boxes, or the whole photo until the server has blurred it', () => {
    expect(blurMode({ kind: 'PHOTO', blur_faces: 1, blur_regions: '[{"x":0,"y":0,"w":0.5,"h":0.5}]' })).toBe('regions');
    expect(blurMode({ kind: 'PHOTO', blur_faces: 1, blur_regions: null })).toBe('whole');
    expect(blurMode({ kind: 'PHOTO', blur_faces: 0, blur_regions: null })).toBe('none');
    expect(blurMode({ kind: 'DOCUMENT', blur_faces: 1, blur_regions: null })).toBe('none');
  });
  it('fits a tall or wide photo inside the space on screen', () => {
    expect(fitPhoto(0.75, 300, 300)).toEqual({ width: 225, height: 300 });
    expect(fitPhoto(2, 300, 300)).toEqual({ width: 300, height: 150 });
    expect(fitPhoto(1, 0, 300)).toEqual({ width: 0, height: 0 });
  });
});
