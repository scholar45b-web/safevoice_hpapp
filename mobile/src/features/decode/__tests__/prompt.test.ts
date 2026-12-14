import { describe, expect, it } from '@jest/globals';
import { modelById, MODELS } from '../models';
import { parseModelJson } from '../prompt';

describe('model answer parsing', () => {
  it('reads JSON inside a code fence', () => {
    expect(parseModelJson('Sure!\n```json\n{"english":"The child is sick.","languages":["Malay","Iban"],"unclear":["nadai"]}\n```')).toEqual({
      english: 'The child is sick.',
      languages: ['Malay', 'Iban'],
      unclear: ['nadai'],
    });
  });
  it('falls back to plain text when the model ignores the format', () => {
    expect(parseModelJson('  The child is sick.  ')).toEqual({ english: 'The child is sick.', languages: [], unclear: [] });
  });
  it('drops non-string list items', () => {
    expect(parseModelJson('{"english":"Hi","languages":["Malay",3]}').languages).toEqual(['Malay']);
  });
});

describe('model catalog', () => {
  it('defaults to the smallest model', () => {
    expect(modelById(null)).toBe(MODELS[0]);
    expect(MODELS.every((m) => m.url.endsWith(m.file))).toBe(true);
  });
});
