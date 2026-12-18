import { describe, expect, it } from '@jest/globals';
import { telUrl } from '../tel';

describe('telUrl', () => {
  it('keeps digits and a leading plus', () => {
    expect(telUrl('012-345 6789')).toBe('tel:0123456789');
    expect(telUrl(' +60 12-345 6789 ')).toBe('tel:+60123456789');
  });
  it('gives nothing for a missing or too short number', () => {
    expect(telUrl(null)).toBeNull();
    expect(telUrl('')).toBeNull();
    expect(telUrl('12')).toBeNull();
  });
});
