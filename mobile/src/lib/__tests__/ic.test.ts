import { describe, expect, it } from '@jest/globals';
import { describeIc, icWarnings, isIcError, parseIc, type IcInfo } from '../ic';
import { relationshipError, relationshipWarnings, storedRelationship } from '../relationships';

const TODAY = new Date(2026, 11, 14);
const ic = (s: string): IcInfo => {
  const r = parseIc(s, TODAY);
  if (isIcError(r)) throw new Error(r.error);
  return r;
};

describe('IC validation', () => {
  it('reads birth date, sex and state from a Sarawak IC', () => {
    const kofi = ic('120606-13-5077');
    expect(kofi.formatted).toBe('120606-13-5077');
    expect(kofi.sex).toBe('Male');
    expect(describeIc(kofi, TODAY)).toBe('Born 6 Jun 2012 (age 14) · Male · Sarawak');
  });
  it('puts two-digit years after this year in the 1900s', () => {
    expect(ic('850101135012').birthDate.getFullYear()).toBe(1985);
    expect(ic('010404135055').birthDate.getFullYear()).toBe(2001);
  });
  it('rejects wrong length, impossible dates and future births', () => {
    expect(parseIc('12345', TODAY)).toEqual({ error: expect.stringContaining('12 digits') });
    expect(parseIc('850231135012', TODAY)).toEqual({ error: expect.stringContaining('not a real date') });
    expect(parseIc('261231135012', TODAY)).toEqual({ error: expect.stringContaining('future') });
  });
  it('warns about an unused birthplace code without blocking', () => {
    expect(icWarnings(ic('850101005012'))).toHaveLength(1);
    expect(icWarnings(ic('850101135012'))).toEqual([]);
  });
});

describe('family relationship checks', () => {
  const amara = ic('850101135012'); // woman, born 1985
  it('needs a relationship, and a word for Other', () => {
    expect(relationshipError({ name: 'Kofi', relationship: '' })).toMatch(/Choose/);
    expect(relationshipError({ name: 'Kofi', relationship: 'Other' })).toMatch(/Type/);
    expect(storedRelationship({ name: 'Ama', relationship: 'Other', otherRelationship: ' Niece ' })).toBe('Niece');
  });
  it('flags a son whose IC is female or older than the client', () => {
    expect(relationshipWarnings({ name: 'Efua', relationship: 'Son', ic: ic('150707135088') }, amara)).toEqual([
      'The IC is a woman\'s but the relationship is "Son".',
    ]);
    expect(relationshipWarnings({ name: 'Old', relationship: 'Son', ic: ic('600101135011') }, amara)[0]).toMatch(/younger/);
  });
  it('accepts a consistent family', () => {
    expect(relationshipWarnings({ name: 'Kofi', relationship: 'Son', ic: ic('120606135077') }, amara)).toEqual([]);
    expect(relationshipWarnings({ name: 'Efua', relationship: 'Daughter', ic: ic('150707135088') }, amara)).toEqual([]);
  });
});
