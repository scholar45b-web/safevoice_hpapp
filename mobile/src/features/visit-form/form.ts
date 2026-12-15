import type { VisitNote } from '@/db/types';
import { parseJson } from '@/lib/json';
import { normalizeSop, SOP_CRITERIA, sopAnswered, type SopAnswers } from '@/lib/sop';
import type { Progress } from '@/theme/tokens';

/** Visit form values as typed (strings), converted to numbers only when saved. */
export interface VisitFormValues {
  adults: string;
  children: string;
  family_background: string;
  household_income: string;
  income_sources: string[];
  monthly_expenses: string;
  living_conditions: string | null;
  observations: string;
  safety_notes: string;
  sop: SopAnswers;
}

export const emptyForm: VisitFormValues = {
  adults: '', children: '', family_background: '', household_income: '', income_sources: [], monthly_expenses: '',
  living_conditions: null, observations: '', safety_notes: '', sop: {},
};

export type SetField = <K extends keyof VisitFormValues>(key: K, value: VisitFormValues[K]) => void;

const str = (n: number | null | undefined) => (n == null ? '' : String(n));

export function fromNote(n: VisitNote): VisitFormValues {
  return {
    adults: str(n.adults),
    children: str(n.children),
    family_background: n.family_background ?? '',
    household_income: str(n.household_income),
    income_sources: parseJson<string[]>(n.income_sources, []),
    monthly_expenses: str(n.monthly_expenses),
    living_conditions: n.living_conditions,
    observations: n.observations ?? '',
    safety_notes: n.safety_notes ?? '',
    sop: normalizeSop(parseJson<unknown>(n.sop_criteria, {})),
  };
}

const count = (s: string) => (s.trim() === '' ? null : Math.max(0, parseInt(s, 10) || 0));
/** "1,450.50" or "RM 1450" → 1450.5 */
export const money = (s: string): number | null => {
  const n = parseFloat(s.replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
};

export function toRow(f: VisitFormValues) {
  return {
    adults: count(f.adults),
    children: count(f.children),
    family_background: f.family_background.trim() || null,
    household_income: money(f.household_income),
    income_sources: JSON.stringify(f.income_sources),
    monthly_expenses: money(f.monthly_expenses),
    living_conditions: f.living_conditions,
    observations: f.observations.trim() || null,
    safety_notes: f.safety_notes.trim() || null,
    sop_criteria: JSON.stringify(f.sop),
  };
}

/** Income per person per month, shown as a quick guide next to the income field. */
export function perCapita(f: VisitFormValues): number | null {
  const income = money(f.household_income);
  const people = (count(f.adults) ?? 0) + (count(f.children) ?? 0);
  return income == null || people === 0 ? null : Math.round(income / people);
}

export const progressOf = (filled: number, total: number): Progress => (filled === 0 ? 'todo' : filled >= total ? 'done' : 'part');
const has = (v: string | string[] | null) => (Array.isArray(v) ? v.length > 0 : !!v?.trim());

/** Red, yellow or green for each part of the visit form, so a jump around the form cannot hide a gap. */
export function sectionProgress(f: VisitFormValues, familyCount = 0) {
  return {
    family: progressOf([f.adults, f.children, familyCount > 0 ? 'x' : f.family_background].filter(has).length, 3),
    income: progressOf([f.household_income, f.income_sources, f.monthly_expenses].filter(has).length, 3),
    observations: progressOf([f.living_conditions, f.observations].filter(has).length, 2),
    sop: progressOf(sopAnswered(f.sop), SOP_CRITERIA.length),
  };
}
