/** Labels the admin can tap on a volunteer; any other label can be typed. "Has transport" is the has_vehicle field. */
export const TRANSPORT = 'Has transport';
export const PRESET_LABELS = [TRANSPORT, 'Barber', 'Stakeholder'] as const;

export function parseLabels(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const v: unknown = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : [];
  } catch {
    return [];
  }
}

/** Every label a volunteer has, with Has transport first when they have a vehicle. */
export const labelsOf = (v: { labels: string | null; has_vehicle: number }) => [...(v.has_vehicle ? [TRANSPORT] : []), ...parseLabels(v.labels)];

/** Split a chosen list back into has_vehicle and the stored JSON (null when empty). */
export function toStored(list: string[]): { has_vehicle: number; labels: string | null } {
  const rest = [...new Set(list.map((l) => l.trim()).filter((l) => l && l !== TRANSPORT))];
  return { has_vehicle: list.includes(TRANSPORT) ? 1 : 0, labels: rest.length ? JSON.stringify(rest) : null };
}

/** A tidy label from what was typed: one line, at most 30 characters, first letter capital. */
export const cleanLabel = (s: string) => {
  const t = s.replace(/\s+/g, ' ').trim().slice(0, 30);
  return t ? t[0].toUpperCase() + t.slice(1) : '';
};
