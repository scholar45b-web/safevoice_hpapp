import { describe, expect, it } from '@jest/globals';
import { googleMapsUrl, parsePin, pinWarning } from '../maps';
import { SOP_CRITERIA, sopMet } from '../sop';

describe('map pin', () => {
  it('builds a Google Maps link from a pin, else from the address', () => {
    expect(googleMapsUrl({ latitude: 1.5535, longitude: 110.3593 })).toBe('https://www.google.com/maps/search/?api=1&query=1.553500,110.359300');
    expect(googleMapsUrl(null, 'Kampung Siol Kandis, Kuching')).toBe(
      'https://www.google.com/maps/search/?api=1&query=Kampung%20Siol%20Kandis%2C%20Kuching',
    );
    expect(googleMapsUrl(null, '  ')).toBeNull();
  });
  it('parses pasted coordinates and catches swapped numbers', () => {
    expect(parsePin('1.5535, 110.3593')).toEqual({ latitude: 1.5535, longitude: 110.3593 });
    expect(parsePin('abc')).toHaveProperty('error');
    expect(parsePin('110.3593, 1.5535')).toHaveProperty('error');
    expect(pinWarning({ latitude: 3.1, longitude: 101.7 })).toMatch(/outside Sarawak/);
    expect(pinWarning({ latitude: 1.5535, longitude: 110.3593 })).toBeNull();
  });
});

describe('SOP checklist', () => {
  it('counts met criteria', () => {
    expect(sopMet({ identity_checked: true, urgent_need: true, address_verified: false })).toBe(2);
    expect(new Set(SOP_CRITERIA.map((c) => c.key)).size).toBe(SOP_CRITERIA.length);
  });
});
