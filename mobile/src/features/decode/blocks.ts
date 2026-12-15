/**
 * Splits an interview into blocks the caseworker can jump to from the overview:
 * one block per minute when the transcript has times, else one per paragraph.
 */
export interface TimedSegment {
  /** Seconds from the start of the recording. */
  start: number;
  text: string;
}

export interface Block {
  /** 1-based, matches the [Block N] markers the model sees. */
  index: number;
  /** "0:00 to 1:00", or "Part 2" for typed text. */
  label: string;
  /** Seconds from the start, or null for typed text. */
  start: number | null;
  text: string;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function blocksFromSegments(segments: TimedSegment[], minutes = 1): Block[] {
  const size = minutes * 60;
  const byIndex = new Map<number, string[]>();
  for (const s of segments) {
    if (!s.text.trim()) continue;
    const i = Math.floor(Math.max(0, s.start) / size);
    byIndex.set(i, [...(byIndex.get(i) ?? []), s.text.trim()]);
  }
  return [...byIndex.keys()]
    .sort((a, b) => a - b)
    .map((i, n) => ({ index: n + 1, label: `${clock(i * size)} to ${clock((i + 1) * size)}`, start: i * size, text: byIndex.get(i)!.join(' ') }));
}

export function blocksFromText(text: string): Block[] {
  const parts = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return parts.map((p, n) => ({ index: n + 1, label: `Part ${n + 1}`, start: null, text: p }));
}

/** What the model reads: each block behind its marker. A single block needs no marker. */
export function markedText(blocks: Block[]): string {
  if (blocks.length <= 1) return blocks[0]?.text ?? '';
  return blocks.map((b) => `[Block ${b.index}${b.start != null ? `, ${b.label}` : ''}]\n${b.text}`).join('\n\n');
}
