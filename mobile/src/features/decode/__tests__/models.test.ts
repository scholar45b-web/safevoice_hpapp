import { describe, expect, it } from '@jest/globals';
import { bundleSize, defaultModelId, MODELS, modelById } from '../models';

const GB = 1024 ** 3;

describe('model pick', () => {
  it('recommends Mesolitica first on every phone', () => {
    expect(MODELS[0].id).toBe('mesolitica-0.5b');
    expect(defaultModelId(null)).toBe('mesolitica-0.5b');
    expect(defaultModelId(8 * GB)).toBe('mesolitica-0.5b');
  });
  it('keeps a model the caseworker chose', () => {
    expect(modelById('qwen2.5-1.5b', 4 * GB).id).toBe('qwen2.5-1.5b');
    expect(modelById(null, 8 * GB).id).toBe('mesolitica-0.5b');
  });
  it('falls back to the RAM pick when the recommended model has no download', () => {
    const saved = MODELS[0].available;
    MODELS[0].available = false;
    try {
      expect(defaultModelId(4 * GB)).toBe('qwen2.5-0.5b');
      expect(defaultModelId(5.5 * GB)).toBe('qwen2.5-1.5b');
      expect(modelById('mesolitica-0.5b', 4 * GB).id).toBe('qwen2.5-0.5b');
    } finally {
      MODELS[0].available = saved;
    }
  });
  it('adds the speech model to each size', () => {
    expect(bundleSize(modelById('mesolitica-0.5b'))).toBe('about 680 MB');
    expect(bundleSize(modelById('qwen2.5-1.5b'))).toBe('about 1.29 GB');
  });
});
