import { describe, expect, it } from '@jest/globals';
import { icDigits, needsHelp, rm, shiftDay } from '../format';

describe('admin formatting', () => {
  it('writes ringgit with two decimals', () => {
    expect(rm(1250)).toBe('RM 1,250.00');
    expect(rm(null)).toBe('RM 0.00');
  });
  it('moves days across month and year ends', () => {
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('compares IC numbers by digits only', () => {
    expect(icDigits('850101-13-5012')).toBe('850101135012');
    expect(icDigits(null)).toBe('');
  });
  it('is red only when volunteers are needed and short', () => {
    expect(needsHelp({ volunteers_needed: 0, confirmed: 0 })).toBe(false);
    expect(needsHelp({ volunteers_needed: 1, confirmed: 0 })).toBe(true);
    expect(needsHelp({ volunteers_needed: 2, confirmed: 2 })).toBe(false);
  });
});
