import { describe, expect, it, jest } from '@jest/globals';

jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(), setItemAsync: jest.fn() }));
// eslint-disable-next-line import/first
import { normalizeServer } from '../serverAddress';

describe('normalizeServer', () => {
  it('adds http and port 4000 to a bare Wi-Fi address', () => {
    expect(normalizeServer(' 192.168.1.23 ')).toBe('http://192.168.1.23:4000');
  });
  it('keeps a full address and drops a trailing slash', () => {
    expect(normalizeServer('http://192.168.1.23:4000/')).toBe('http://192.168.1.23:4000');
    expect(normalizeServer('https://safevoice.example.org')).toBe('https://safevoice.example.org');
  });
  it('is empty for nothing typed', () => {
    expect(normalizeServer('  ')).toBe('');
  });
});
