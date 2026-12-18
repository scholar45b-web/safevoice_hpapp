import { describe, expect, it } from '@jest/globals';
import { visitPlaceText } from '../visitPlace';

const emptyAddressDetails = { building: '', unit: '', note: '', label: '' };

describe('visitPlaceText', () => {
  it('keeps only the address when nothing else is set', () => {
    expect(visitPlaceText(' Jalan Satok ', null, emptyAddressDetails)).toBe('Jalan Satok');
  });
  it('joins details, coordinates and directions in order', () => {
    const d = { building: 'Rumah Panjang Sample', unit: 'Pintu 7', note: 'after the surau', label: 'Longhouse' };
    expect(visitPlaceText('', { latitude: 1.5535, longitude: 110.3593 }, d)).toBe(
      'Longhouse: Rumah Panjang Sample · Pintu 7 · 1.55350, 110.35930 · Directions: after the surau',
    );
  });
});
