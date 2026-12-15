import { describe, expect, it } from '@jest/globals';
import { normalizeSop, SOP_CRITERIA, sopAnswered, sopMet } from '../sop';

describe('SOP form answers', () => {
  it('reads the old checkbox format: ticked becomes Yes, unticked stays unanswered', () => {
    const a = normalizeSop({ identity_checked: true, address_verified: false });
    expect(a.identity_checked).toEqual({ value: 'Yes' });
    expect(a.address_verified).toBeUndefined();
    expect(sopMet(a)).toBe(1);
  });
  it('keeps answer type and comment, and drops unknown keys and types', () => {
    const a = normalizeSop({
      urgent_need: { value: 'Rice runs out mid-month', type: 'short', comment: 'Seen the empty store' },
      income_documents: { value: 'Not sure', type: 'bogus' },
      not_a_key: { value: 'Yes' },
    });
    expect(a.urgent_need).toEqual({ value: 'Rice runs out mid-month', type: 'short', comment: 'Seen the empty store' });
    expect(a.income_documents).toEqual({ value: 'Not sure' });
    expect(Object.keys(a)).not.toContain('not_a_key');
    expect(sopAnswered(a)).toBe(2);
    expect(sopMet(a)).toBe(0);
  });
  it('has unique keys', () => {
    expect(new Set(SOP_CRITERIA.map((c) => c.key)).size).toBe(SOP_CRITERIA.length);
  });
});
