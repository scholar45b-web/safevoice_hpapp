import { describe, expect, it } from '@jest/globals';
import { matches, toggle } from '../search';

describe('matches', () => {
  it('finds every typed word in any field, ignoring case and accents', () => {
    expect(matches('ahmad batu', ['Ahmad Rizal', 'Batu Kawa'])).toBe(true);
    expect(matches('jose', ['José Álvarez'])).toBe(true);
    expect(matches('ahmad tabuan', ['Ahmad Rizal', 'Batu Kawa'])).toBe(false);
  });
  it('treats an empty search as a match', () => {
    expect(matches('  ', ['x'])).toBe(true);
  });
});

describe('toggle', () => {
  it('adds and removes a chip', () => {
    expect(toggle(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggle(['a', 'b'], 'a')).toEqual(['b']);
  });
});
