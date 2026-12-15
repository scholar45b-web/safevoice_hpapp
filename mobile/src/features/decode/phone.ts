import * as Device from 'expo-device';

/** Total RAM in bytes, or null when the phone doesn't report it. */
export const phoneMemory = (): number | null => Device.totalMemory ?? null;

/** RAM as a short label, e.g. "6 GB", or null when unknown. */
export const phoneMemoryLabel = (): string | null => {
  const m = phoneMemory();
  return m == null ? null : `${Math.round(m / 1024 ** 3)} GB`;
};
