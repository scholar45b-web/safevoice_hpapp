/**
 * Malaysian MyKad (IC) checks: YYMMDD-PB-###G. Used for the main client and every family member.
 * Errors block saving; warnings are shown in the read-back so the worker can check with the client.
 */
export interface IcInfo {
  digits: string;
  formatted: string;
  birthDate: Date;
  sex: 'Male' | 'Female';
  state: string | null;
}

const STATES: Record<string, string> = {
  '01': 'Johor', '02': 'Kedah', '03': 'Kelantan', '04': 'Melaka', '05': 'Negeri Sembilan', '06': 'Pahang',
  '07': 'Pulau Pinang', '08': 'Perak', '09': 'Perlis', '10': 'Selangor', '11': 'Terengganu', '12': 'Sabah',
  '13': 'Sarawak', '14': 'Kuala Lumpur', '15': 'Labuan', '16': 'Putrajaya',
  '47': 'Sabah', '48': 'Sabah', '49': 'Sabah', '50': 'Sarawak', '51': 'Sarawak', '52': 'Sarawak', '53': 'Sarawak',
};
/** Place-of-birth codes never issued. A warning only: the worker checks the card itself. */
const UNUSED_PB = new Set(['00', '17', '18', '19', '20', '69', '70', '73', '80', '81']);

export const normalizeIc = (s: string): string => s.replace(/\D/g, '').slice(0, 12);
export const formatIc = (digits: string): string =>
  digits.length === 12 ? `${digits.slice(0, 6)}-${digits.slice(6, 8)}-${digits.slice(8)}` : digits;

/** Decode an IC. Returns an error message instead when it cannot be a real IC. */
export function parseIc(input: string, today: Date = new Date()): IcInfo | { error: string } {
  const digits = normalizeIc(input);
  if (digits.length !== 12) return { error: 'IC number has 12 digits, without dashes.' };
  const yy = Number(digits.slice(0, 2));
  const mm = Number(digits.slice(2, 4));
  const dd = Number(digits.slice(4, 6));
  // Two-digit year: a year later than this year must be from the 1900s.
  const thisYY = today.getFullYear() % 100;
  const year = (yy > thisYY ? 1900 : 2000) + yy;
  const birthDate = new Date(year, mm - 1, dd);
  if (mm < 1 || mm > 12 || birthDate.getMonth() !== mm - 1 || birthDate.getDate() !== dd) {
    return { error: `The first 6 digits must be a birth date (YYMMDD). ${digits.slice(0, 6)} is not a real date.` };
  }
  if (birthDate > today) return { error: 'The birth date in this IC is in the future.' };
  const sex = Number(digits[11]) % 2 === 1 ? 'Male' : 'Female';
  return { digits, formatted: formatIc(digits), birthDate, sex, state: STATES[digits.slice(6, 8)] ?? null };
}

export const isIcError = (r: IcInfo | { error: string }): r is { error: string } => 'error' in r;

export function icWarnings(info: IcInfo): string[] {
  const pb = info.digits.slice(6, 8);
  return UNUSED_PB.has(pb) ? [`Birthplace code ${pb} is not normally used. Check the card again.`] : [];
}

export function ageOn(birth: Date, today: Date = new Date()): number {
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "Born 6 Jun 2012 (age 14) · Male · Sarawak": read back to the client. */
export function describeIc(info: IcInfo, today: Date = new Date()): string {
  const d = info.birthDate;
  return [`Born ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} (age ${ageOn(d, today)})`, info.sex, info.state]
    .filter(Boolean)
    .join(' · ');
}
