import { describe, expect, it } from '@jest/globals';
import { levelOf, pushLevel } from '../levels';

describe('sound levels', () => {
  it('reads silence as 0 and a loud buffer near 1', () => {
    expect(levelOf(new Int16Array(160).buffer)).toBe(0);
    expect(levelOf(new Int16Array(160).fill(20000).buffer)).toBeGreaterThan(0.9);
  });
  it('keeps only the newest levels', () => {
    expect(pushLevel([1, 2, 3], 4, 3)).toEqual([2, 3, 4]);
  });
});
