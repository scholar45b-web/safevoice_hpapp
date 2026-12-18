import { describe, expect, it } from '@jest/globals';
import { modelById, MODELS } from '../models';
import { parseModelJson, sentences } from '../prompt';

describe('model answer parsing', () => {
  it('reads JSON inside a code fence', () => {
    expect(parseModelJson('Sure!\n```json\n{"english":"The child is sick.","languages":["Malay","Iban"],"unclear":["nadai"]}\n```')).toEqual({
      english: 'The child is sick.',
      statements: [{ text: 'The child is sick.', block: 0 }],
      languages: ['Malay', 'Iban'],
      unclear: ['nadai'],
    });
  });
  it('falls back to plain text when the model ignores the format', () => {
    expect(parseModelJson('  The child is sick. No money for the clinic.  ')).toEqual({
      english: 'The child is sick. No money for the clinic.',
      statements: [
        { text: 'The child is sick.', block: 0 },
        { text: 'No money for the clinic.', block: 0 },
      ],
      languages: [],
      unclear: [],
    });
  });
  it('drops non-string list items', () => {
    expect(parseModelJson('{"english":"Hi","languages":["Malay",3]}').languages).toEqual(['Malay']);
  });
});

describe('overview statements', () => {
  it('splits plain English into sentences without breaking amounts', () => {
    expect(sentences('Rent is RM 1.50 a day. Is that right? Yes').map((x) => x.text)).toEqual(['Rent is RM 1.50 a day.', 'Is that right?', 'Yes']);
  });
  it('keeps each statement with the block it came from', () => {
    const r = parseModelJson('{"english":"x","statements":[{"text":"Client\'s name is Siti.","block":1},{"text":"Two children.","block":"2"},{"text":"","block":3},"Rent is late."]}');
    expect(r.statements).toEqual([
      { text: "Client's name is Siti.", block: 1 },
      { text: 'Two children.', block: 2 },
      { text: 'Rent is late.', block: 0 },
    ]);
  });
});

describe('model catalog', () => {
  it('defaults to the recommended model', () => {
    expect(modelById(null).id).toBe('mesolitica-0.5b');
    expect(MODELS.every((m) => m.url.endsWith(m.file))).toBe(true);
  });
});

describe('untranslated answers', () => {
  const { looksUntranslated } = require('../prompt') as typeof import('../prompt');
  it('flags Malay echoed back', () => {
    expect(looksUntranslated('kamek mok makan ayam', 'Makan ayam')).toBe(true);
    expect(looksUntranslated('kamek mok makan ayam', 'Kamek mok makan ayam.')).toBe(true);
  });
  it('accepts an English answer', () => {
    expect(looksUntranslated('kamek mok makan ayam', 'I want to eat chicken.')).toBe(false);
  });
});
