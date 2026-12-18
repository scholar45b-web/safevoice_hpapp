/** "RM 1,250.00" */
export function rm(amount: number | null | undefined): string {
  const n = Number(amount ?? 0);
  return `RM ${n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export const METHOD_LABEL: Record<string, string> = {
  CASH: 'Cash',
  BANK_TRANSFER: 'Bank transfer',
  ONLINE: 'Online',
  CHEQUE: 'Cheque',
  IN_KIND: 'Goods',
};

/** Days counted from today, as yyyy-mm-dd in the phone's own time zone. */
export function shiftDay(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

/** IC numbers are compared by digits only, so 850101-13-5012 finds 850101135012. */
export const icDigits = (s: string | null | undefined): string => (s ?? '').replace(/\D/g, '');

/** Green when enough volunteers said yes; red when an event needs help and is short. */
export const needsHelp = (e: { volunteers_needed: number; confirmed: number }): boolean => e.volunteers_needed > 0 && e.confirmed < e.volunteers_needed;
