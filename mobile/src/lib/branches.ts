/** Hope Place's working branches (from the user's list, Dec 2026). The name is what's saved on a staff account. */
export const BRANCHES = [
  { name: 'Main Office (HQ)', place: 'TT3 Commercial Centre, Jalan Canna, Kuching' },
  { name: 'Kedai Bajet TT3', place: 'TT3 Plaza, Kuching' },
  { name: 'Kedai Bajet 12 Mile', place: 'Eden Centre 3, 11th Mile Kuching–Serian Road' },
  { name: 'Kedai Bajet Pines Square', place: 'Pines Square, Jalan Batu Kawa, Kuching' },
  { name: 'Learning Hub', place: 'La Promenade Mall, Kota Samarahan' },
] as const;

/** A Malaysian or international phone number: 9 to 15 digits, with an optional +, spaces or dashes. */
export const phoneOk = (s: string) => /^\+?[\d\s-]+$/.test(s.trim()) && (s.match(/\d/g)?.length ?? 0) >= 9 && (s.match(/\d/g)?.length ?? 0) <= 15;
