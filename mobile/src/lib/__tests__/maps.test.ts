import { describe, expect, it } from '@jest/globals';
import { fullAddress, googleMapsUrl, parsePin, pinWarning } from '../maps';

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


describe('full address', () => {
  it('puts unit and building before the searched address, with the label after', () => {
    expect(fullAddress({ address: 'Jalan Satok, Kuching', address_building: 'Pangsapuri Satok', address_unit: 'B-2-7', address_label: 'Home' })).toBe(
      'B-2-7, Pangsapuri Satok, Jalan Satok, Kuching (Home)',
    );
    expect(fullAddress({ address: '  ' })).toBeNull();
  });
});
