import { describe, expect, it } from '@jest/globals';
import { emptyForm, progressOf, sectionProgress } from '../form';

describe('visit form section colours', () => {
  it('goes red, yellow, green as a section fills up', () => {
    expect(progressOf(0, 3)).toBe('todo');
    expect(progressOf(1, 3)).toBe('part');
    expect(progressOf(3, 3)).toBe('done');
  });
  it('counts family members added on the sheet as family background', () => {
    const f = { ...emptyForm, adults: '2', children: '3' };
    expect(sectionProgress(f).family).toBe('part');
    expect(sectionProgress(f, 1).family).toBe('done');
  });
  it('colours SOP by how many questions are answered, not by how many are Yes', () => {
    expect(sectionProgress({ ...emptyForm, sop: { identity_checked: { value: 'No' } } }).sop).toBe('part');
  });
});
