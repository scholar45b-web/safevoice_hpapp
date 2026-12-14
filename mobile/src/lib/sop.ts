/**
 * SOP criteria checklist on the visit form.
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
export type SopAnswers = Partial<Record<SopKey, boolean>>;

export const sopMet = (a: SopAnswers): number => SOP_CRITERIA.filter((c) => a[c.key]).length;

export const INCOME_SOURCES = ['Salary', 'Odd jobs', 'Farming / fishing', 'Small business', 'Pension', 'JKM aid', 'Family support', 'None'] as const;
