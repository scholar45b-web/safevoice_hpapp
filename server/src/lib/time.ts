/** Convert an ISO string from the phone into a MySQL DATETIME(3) value (UTC). */
export function toSqlDateTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${iso}`);
  return d.toISOString().slice(0, 23).replace('T', ' ');
}

export function nowSql(): string {
  return toSqlDateTime(new Date().toISOString())!;
}

/** Turn Date objects from mysql2 back into ISO strings, and DATE columns into YYYY-MM-DD. */
export function serializeRow(row: Record<string, unknown>, dateOnly: string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (value instanceof Date) {
      out[key] = dateOnly.includes(key) ? value.toISOString().slice(0, 10) : value.toISOString();
    } else {
      out[key] = value;
    }
  }
  return out;
}
