/** How loud one int16 PCM buffer is, from 0 (silence) to 1 (very loud), for the live sound bars. */
export function levelOf(data: ArrayBuffer): number {
  const samples = new Int16Array(data);
  if (!samples.length) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  const rms = Math.sqrt(sum / samples.length) / 32768;
  // Speech sits around 0.02 to 0.2 RMS; a square root lifts quiet talk so the bars still move.
  return Math.min(1, Math.sqrt(rms * 4));
}

/** Keeps the newest `n` levels for the bars, oldest first. */
export const pushLevel = (levels: number[], level: number, n = 28): number[] => [...levels.slice(-(n - 1)), level];
