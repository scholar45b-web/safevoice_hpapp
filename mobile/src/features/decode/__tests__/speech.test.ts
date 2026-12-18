import { describe, expect, it } from '@jest/globals';
import { NetworkStateType } from 'expo-network';
import { canDownloadOn } from '../modelSetup';
import { segmentsFromWhisper } from '../speech';

describe('segmentsFromWhisper', () => {
  it('turns hundredths of a second into seconds and drops empty or bracketed segments', () => {
    expect(
      segmentsFromWhisper([
        { text: ' Anak aku sakit.', t0: 0 },
        { text: ' [BLANK_AUDIO]', t0: 300 },
        { text: '   ', t0: 450 },
        { text: ' Nadai duit ke klinik.', t0: 6150 },
      ]),
    ).toEqual([
      { start: 0, text: 'Anak aku sakit.' },
      { start: 61.5, text: 'Nadai duit ke klinik.' },
    ]);
  });
});

describe('canDownloadOn', () => {
  it('downloads on Wi-Fi, waits on mobile data unless allowed, and never tries with no network', () => {
    expect(canDownloadOn(NetworkStateType.WIFI, false)).toBe(true);
    expect(canDownloadOn(NetworkStateType.ETHERNET, false)).toBe(true);
    expect(canDownloadOn(NetworkStateType.CELLULAR, false)).toBe(false);
    expect(canDownloadOn(NetworkStateType.CELLULAR, true)).toBe(true);
    expect(canDownloadOn(NetworkStateType.NONE, true)).toBe(false);
    expect(canDownloadOn(undefined, false)).toBe(false);
  });
});
