import { describe, expect, it } from '@jest/globals';
import { blocksFromSegments, blocksFromText, markedText } from '../blocks';

describe('interview blocks', () => {
  it('groups timed speech into one block per minute and skips silent minutes', () => {
    const b = blocksFromSegments([
      { start: 2, text: 'Nama saya Siti.' },
      { start: 41, text: 'Anak dua.' },
      { start: 65, text: 'Sewa lambat.' },
      { start: 190, text: 'Terima kasih.' },
    ]);
    expect(b.map((x) => [x.index, x.label, x.text])).toEqual([
      [1, '0:00 to 1:00', 'Nama saya Siti. Anak dua.'],
      [2, '1:00 to 2:00', 'Sewa lambat.'],
      [3, '3:00 to 4:00', 'Terima kasih.'],
    ]);
  });
  it('uses paragraphs for typed notes', () => {
    expect(blocksFromText('one\n\n\ntwo\nstill two').map((x) => x.label)).toEqual(['Part 1', 'Part 2']);
  });
  it('marks blocks for the model only when there is more than one', () => {
    expect(markedText(blocksFromText('only'))).toBe('only');
    expect(markedText(blocksFromSegments([{ start: 0, text: 'a' }, { start: 70, text: 'b' }]))).toBe('[Block 1, 0:00 to 1:00]\na\n\n[Block 2, 1:00 to 2:00]\nb');
  });
});
