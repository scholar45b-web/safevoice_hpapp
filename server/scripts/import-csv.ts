/**
 * Bulk import of Hope Place client records from a CSV export (for example a Google Sheets download).
 *
 *   npm run import:clients -- path/to/clients.csv [--dry-run]
 *
 * Edit COLUMN_MAP to match the real sheet headers. Rows are validated, IC numbers normalised,
 * duplicates skipped, and rejected rows written to import-errors.csv next to the input file.
 */
import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { closeDb, db, withTransaction } from '../src/lib/db.js';
import { migrate } from '../src/migrate.js';
import { nowSql } from '../src/lib/time.js';

/** Map our field names to the headers in the CSV file. Change the right-hand side only. */
const COLUMN_MAP = {
  full_name: 'Name',
  ic_no: 'IC Number',
  phone: 'Phone',
  address: 'Address',
  area: 'Area',
  tags: 'Category', // separated by ; or ,
  running_no: 'Running No', // optional: existing paper file number, kept in notes
  notes: 'Notes',
};

const BATCH = 500;

const rowSchema = z.object({
  full_name: z.string().trim().min(2, 'name is missing'),
  ic_no: z
    .string()
    .transform((s) => s.replace(/\D/g, ''))
    .refine((s) => s === '' || s.length === 12, 'IC must have 12 digits')
    .transform((s) => s || null),
  phone: z.string().trim().transform((s) => s || null),
  address: z.string().trim().transform((s) => s || null),
  area: z.string().trim().transform((s) => s || null),
  tags: z.string().transform((s) =>
    s
      .split(/[;,]/)
      .map((t) => t.trim())
      .filter(Boolean),
  ),
  running_no: z.string().trim(),
  notes: z.string().trim(),
});

type CleanRow = z.infer<typeof rowSchema>;

export interface ImportSummary {
  inserted: number;
  skipped: { line: number; reason: string; raw: Record<string, string> }[];
}

export async function importClients(csvText: string, opts: { dryRun?: boolean } = {}): Promise<ImportSummary> {
  const records = parse(csvText, { columns: true, skip_empty_lines: true, trim: true, bom: true }) as Record<string, string>[];
  const summary: ImportSummary = { inserted: 0, skipped: [] };
  const seenIc = new Set<string>();
  const clean: CleanRow[] = [];

  const [existing] = await db().query<RowDataPacket[]>(`SELECT ic_no FROM clients WHERE ic_no IS NOT NULL`);
  for (const r of existing) seenIc.add(r.ic_no);

  records.forEach((raw, i) => {
    const mapped = Object.fromEntries(
      Object.entries(COLUMN_MAP).map(([field, header]) => [field, raw[header] ?? '']),
    );
    const parsed = rowSchema.safeParse(mapped);
    const line = i + 2; // header is line 1
    if (!parsed.success) {
      summary.skipped.push({ line, reason: parsed.error.issues.map((e) => e.message).join('; '), raw });
      return;
    }
    if (parsed.data.ic_no && seenIc.has(parsed.data.ic_no)) {
      summary.skipped.push({ line, reason: 'duplicate IC', raw });
      return;
    }
    if (parsed.data.ic_no) seenIc.add(parsed.data.ic_no);
    clean.push(parsed.data);
  });

  if (opts.dryRun) {
    summary.inserted = clean.length;
    return summary;
  }

  for (let start = 0; start < clean.length; start += BATCH) {
    const batch = clean.slice(start, start + BATCH);
    await withTransaction(async (conn) => {
      await conn.query(`INSERT IGNORE INTO sequences (name, value) VALUES ('client_no', 0)`);
      const [[seq]] = await conn.query<RowDataPacket[]>(`SELECT value FROM sequences WHERE name = 'client_no' FOR UPDATE`);
      const [[max]] = await conn.query<RowDataPacket[]>(
        `SELECT MAX(CAST(SUBSTRING(client_no, 4) AS UNSIGNED)) AS maxNo FROM clients WHERE client_no LIKE 'SV-%'`,
      );
      let next = Math.max(Number(seq.value), Number(max.maxNo ?? 0));
      const now = nowSql();
      const values = batch.map((r) => {
        next += 1;
        const notes = [r.running_no && `Paper file no: ${r.running_no}`, r.notes].filter(Boolean).join('\n') || null;
        return [
          randomUUID(),
          `SV-${String(next).padStart(4, '0')}`,
          r.full_name,
          r.ic_no,
          r.phone,
          r.address,
          r.area,
          JSON.stringify(r.tags),
          'ACTIVE',
          notes,
          now,
          now,
          now,
        ];
      });
      await conn.query(
        `INSERT INTO clients (id, client_no, full_name, ic_no, phone, address, area, tags, case_status, notes, created_at, updated_at, server_updated_at) VALUES ?`,
        [values],
      );
      await conn.query(`UPDATE sequences SET value = ? WHERE name = 'client_no'`, [next]);
    });
    summary.inserted += batch.length;
  }
  return summary;
}

async function main() {
  const file = process.argv.find((a) => a.endsWith('.csv'));
  const dryRun = process.argv.includes('--dry-run');
  if (!file) {
    console.error('Usage: npm run import:clients -- path/to/clients.csv [--dry-run]');
    process.exitCode = 1;
    return;
  }
  await migrate();
  const summary = await importClients(await readFile(file, 'utf8'), { dryRun });
  console.log(`${dryRun ? '[dry run] would insert' : 'Inserted'} ${summary.inserted} clients, skipped ${summary.skipped.length}.`);
  if (summary.skipped.length) {
    const errorsFile = path.join(path.dirname(file), 'import-errors.csv');
    const lines = ['line,reason', ...summary.skipped.map((s) => `${s.line},"${s.reason.replace(/"/g, '""')}"`)];
    await writeFile(errorsFile, lines.join('\n'));
    console.log(`Skipped rows written to ${errorsFile}`);
  }
}

if (process.argv[1]?.endsWith('import-csv.ts')) {
  main()
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(closeDb);
}
