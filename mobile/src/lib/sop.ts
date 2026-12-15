/**
 * SOP criteria on the visit form, shown as question cards.
 * PLACEHOLDER WORDING: replace with Hope Place's own SOP list. Keys are stored in visit_notes.sop_criteria,
 * so add new keys rather than renaming old ones.
 */
export const SOP_CRITERIA = [
  { key: 'identity_checked', label: 'IC of client and household members seen' },
  { key: 'address_verified', label: 'Home address verified in person' },
  { key: 'income_below_threshold', label: 'Household income below the assistance threshold' },
  { key: 'income_documents', label: 'Income proof seen (payslip, letter or statement)' },
  { key: 'no_duplicate_aid', label: 'Not already receiving the same aid elsewhere' },
  { key: 'vulnerable_member', label: 'Child, elderly, OKU or critically ill member in the home' },
  { key: 'urgent_need', label: 'Urgent need found (food, rent, medical)' },
] as const;

export type SopKey = (typeof SOP_CRITERIA)[number]['key'];

/** How a question is answered. Each question starts as Yes / No / Not sure; a caseworker can switch it. */
export const ANSWER_TYPES = ['yes_no', 'short', 'paragraph'] as const;
export type AnswerType = (typeof ANSWER_TYPES)[number];
export const ANSWER_TYPE_LABEL: Record<AnswerType, string> = {
  yes_no: 'Yes / No / Not sure',
  short: 'Short answer',
  paragraph: 'Paragraph',
};
export const YES_NO = ['Yes', 'No', 'Not sure'] as const;

export interface SopAnswer {
  value: string | null;
  type?: AnswerType;
  comment?: string;
}
export type SopAnswers = Partial<Record<SopKey, SopAnswer>>;

const isType = (v: unknown): v is AnswerType => typeof v === 'string' && (ANSWER_TYPES as readonly string[]).includes(v);

/**
 * Read sop_criteria as stored. Older notes stored { key: true/false } from the checkbox list;
 * true becomes "Yes" and false stays unanswered, because an unticked box never meant "No".
 */
export function normalizeSop(raw: unknown): SopAnswers {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: SopAnswers = {};
  for (const c of SOP_CRITERIA) {
    const v = (raw as Record<string, unknown>)[c.key];
    if (v === true) out[c.key] = { value: 'Yes' };
    else if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      out[c.key] = {
        value: typeof o.value === 'string' && o.value.trim() ? o.value : null,
        ...(isType(o.type) ? { type: o.type } : {}),
        ...(typeof o.comment === 'string' && o.comment.trim() ? { comment: o.comment } : {}),
      };
    }
  }
  return out;
}

export const sopAnswered = (a: SopAnswers): number => SOP_CRITERIA.filter((c) => !!a[c.key]?.value?.trim()).length;
export const sopMet = (a: SopAnswers): number => SOP_CRITERIA.filter((c) => a[c.key]?.value === 'Yes').length;

export const INCOME_SOURCES = ['Salary', 'Odd jobs', 'Farming / fishing', 'Small business', 'Pension', 'JKM aid', 'Family support', 'None'] as const;
