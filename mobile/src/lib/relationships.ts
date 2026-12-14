import { type IcInfo } from './ic';

/** Relationship to the main client. A fixed list keeps reports consistent; "Other" asks for a word. */
export const RELATIONSHIPS = [
  'Husband', 'Wife', 'Son', 'Daughter', 'Father', 'Mother', 'Brother', 'Sister',
  'Grandson', 'Granddaughter', 'Grandfather', 'Grandmother', 'Guardian', 'Relative', 'Other',
] as const;
export type Relationship = (typeof RELATIONSHIPS)[number];

const MALE = new Set(['Husband', 'Son', 'Father', 'Brother', 'Grandson', 'Grandfather']);
const FEMALE = new Set(['Wife', 'Daughter', 'Mother', 'Sister', 'Granddaughter', 'Grandmother']);
const YOUNGER = new Set(['Son', 'Daughter', 'Grandson', 'Granddaughter']);
const OLDER = new Set(['Father', 'Mother', 'Grandfather', 'Grandmother']);

export interface MemberInput {
  name: string;
  relationship: string;
  otherRelationship?: string;
  ic?: IcInfo | null;
}

/** Errors that block saving a family member. */
export function relationshipError(m: MemberInput): string | null {
  if (!m.relationship) return 'Choose how this person is related to the client.';
  if (m.relationship === 'Other' && !m.otherRelationship?.trim()) return 'Type the relationship, e.g. "Niece".';
  return null;
}

/** The relationship actually stored: the chosen word, or the typed one for "Other". */
export const storedRelationship = (m: MemberInput): string =>
  m.relationship === 'Other' ? (m.otherRelationship ?? '').trim() : m.relationship;

/**
 * Soft checks against the IC numbers, shown in the read-back. They never block: families are complicated
 * (step-children, adoption), so the worker decides.
 */
export function relationshipWarnings(m: MemberInput, client: IcInfo | null): string[] {
  const out: string[] = [];
  const rel = m.relationship;
  if (m.ic) {
    if (MALE.has(rel) && m.ic.sex === 'Female') out.push(`The IC is a woman's but the relationship is "${rel}".`);
    if (FEMALE.has(rel) && m.ic.sex === 'Male') out.push(`The IC is a man's but the relationship is "${rel}".`);
  }
  if (m.ic && client) {
    if (YOUNGER.has(rel) && m.ic.birthDate <= client.birthDate) out.push(`A ${rel.toLowerCase()} is usually younger than the client. Check both ICs.`);
    if (OLDER.has(rel) && m.ic.birthDate >= client.birthDate) out.push(`A ${rel.toLowerCase()} is usually older than the client. Check both ICs.`);
  }
  return out;
}
