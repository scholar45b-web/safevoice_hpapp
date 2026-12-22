import { describe, expect, it } from '@jest/globals';
import { cleanLabel, labelsOf, parseLabels, toStored } from '../volunteerLabels';

describe('volunteer labels', () => {
  it('reads stored labels and adds Has transport from has_vehicle', () => {
    expect(labelsOf({ labels: '["Barber"]', has_vehicle: 1 })).toEqual(['Has transport', 'Barber']);
    expect(parseLabels('not json')).toEqual([]);
  });
  it('stores Has transport as has_vehicle and the rest as JSON', () => {
    expect(toStored(['Has transport', 'Barber', 'Barber'])).toEqual({ has_vehicle: 1, labels: '["Barber"]' });
    expect(toStored([])).toEqual({ has_vehicle: 0, labels: null });
  });
  it('tidies a typed label', () => {
    expect(cleanLabel('  speaks   iban ')).toBe('Speaks iban');
  });
});
