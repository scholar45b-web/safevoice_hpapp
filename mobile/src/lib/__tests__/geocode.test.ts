import { describe, expect, it } from '@jest/globals';
import { toSuggestion } from '../geocode';

describe('address suggestions', () => {
  it('builds a two-line suggestion and a pin from a Photon result', () => {
    const s = toSuggestion({
      geometry: { coordinates: [110.3378, 1.5497] },
      properties: { name: 'Pangsapuri Satok', street: 'Jalan Satok', city: 'Kuching', postcode: '93400', state: 'Sarawak' },
    });
    expect(s).toEqual({
      title: 'Pangsapuri Satok',
      detail: 'Jalan Satok, Kuching, 93400, Sarawak',
      address: 'Pangsapuri Satok, Jalan Satok, Kuching, 93400, Sarawak',
      pin: { latitude: 1.5497, longitude: 110.3378 },
      town: 'Kuching',
    });
  });
  it('uses the street when the place has no name, and skips results without a place', () => {
    expect(toSuggestion({ geometry: { coordinates: [110.4, 1.4] }, properties: { street: 'Jalan Kuching Serian', housenumber: '12', district: 'Serian' } })?.title).toBe(
      '12, Jalan Kuching Serian',
    );
    expect(toSuggestion({ geometry: { coordinates: [110.4, 1.4] }, properties: {} })).toBeNull();
    expect(toSuggestion({ properties: { name: 'x' } })).toBeNull();
  });
});
