import { describe, expect, it } from '@jest/globals';
import { Buffer } from '../safe-buffer';

describe('safe-buffer shim', () => {
  it('decodes base64 to bytes', () => {
    expect(Array.from(Buffer.from('AAEC/w==', 'base64'))).toEqual([0, 1, 2, 255]);
  });
});
