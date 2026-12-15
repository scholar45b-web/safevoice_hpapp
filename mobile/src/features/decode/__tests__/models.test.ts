import { describe, expect, it } from '@jest/globals';
import { defaultModelId, modelById } from '../models';

const GB = 1024 ** 3;

describe('model pick by RAM', () => {
  it('suggests 0.5B on small or unknown phones', () => {
    expect(defaultModelId(null)).toBe('qwen2.5-0.5b');
    expect(defaultModelId(4 * GB)).toBe('qwen2.5-0.5b');
  });
  it('suggests 1.5B from about 6 GB, allowing for what Android reports', () => {
    expect(defaultModelId(5.5 * GB)).toBe('qwen2.5-1.5b');
    expect(defaultModelId(8 * GB)).toBe('qwen2.5-1.5b');
  });
  it('keeps a model the caseworker chose', () => {
    expect(modelById('qwen2.5-0.5b', 8 * GB).id).toBe('qwen2.5-0.5b');
    expect(modelById(null, 8 * GB).id).toBe('qwen2.5-1.5b');
  });
});
