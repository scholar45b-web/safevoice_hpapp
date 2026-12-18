import { describe, expect, it } from '@jest/globals';
import { bundleSize, defaultModelId, MODELS, modelById } from '../models';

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
  it('lists Mesolitica first but never picks it while it has no download', () => {
    expect(MODELS[0].id).toBe('mesolitica-0.5b');
    expect(modelById('mesolitica-0.5b', 4 * GB).id).toBe('qwen2.5-0.5b');
  });
  it('adds the speech model to each size', () => {
    expect(bundleSize(modelById('qwen2.5-0.5b'))).toBe('about 550 MB');
    expect(bundleSize(modelById('qwen2.5-1.5b'))).toBe('about 1.25 GB');
  });
});
