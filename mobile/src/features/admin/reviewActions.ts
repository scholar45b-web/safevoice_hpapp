import { saveRow } from '@/db/repo';
import type { ReportWithClient } from '@/db/types';
import type { ReportFields } from '@/features/report/ReportForm';
import { nowIso } from '@/lib/ids';

/** Every review step writes the report itself and one report_reviews row, so the history survives a resend. */
async function log(report: ReportWithClient, adminId: string, action: 'APPROVE' | 'REJECT' | 'EDIT', reason: string | null, changed: string[] = []) {
  await saveRow('report_reviews', {
    report_id: report.id,
    admin_id: adminId,
    action,
    reason,
    changed_fields: changed.length ? JSON.stringify(changed) : null,
  });
}

export async function approveReport(report: ReportWithClient, adminId: string): Promise<void> {
  await saveRow('reports', { id: report.id, status: 'APPROVED', reviewed_by: adminId, reviewed_at: nowIso(), review_note: null });
  await log(report, adminId, 'APPROVE', null);
}

/** A reject always carries the reason, which the caseworker reads on their phone before sending it again. */
export async function rejectReport(report: ReportWithClient, adminId: string, reason: string): Promise<void> {
  const why = reason.trim();
  if (!why) throw new Error('Write why it is being sent back.');
  await saveRow('reports', { id: report.id, status: 'REJECTED', reviewed_by: adminId, reviewed_at: nowIso(), review_note: why });
  await log(report, adminId, 'REJECT', why);
}

/** The admin's own edits go straight into the report; the history lists which parts changed. */
export async function saveAdminEdits(report: ReportWithClient, adminId: string, fields: ReportFields): Promise<string[]> {
  const changed = (Object.keys(fields) as (keyof ReportFields)[]).filter((k) => (report[k] ?? '') !== fields[k]);
  if (!changed.length) return [];
  await saveRow('reports', { id: report.id, ...fields, review_date: fields.review_date.trim() || null });
  await log(report, adminId, 'EDIT', null, changed);
  return changed;
}

export const PART_NAMES: Record<string, string> = {
  purpose_sources: 'Purpose & Sources',
  background: 'Background',
  wishes_feelings: 'Wishes & Feelings',
  facts_observations: 'Facts & Observations',
  analysis: 'Analysis',
  next_steps: 'Next steps',
  review_date: 'Review date',
};
