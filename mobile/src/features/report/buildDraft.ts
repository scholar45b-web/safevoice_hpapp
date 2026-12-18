import { getVisitNote, latestRecordingForVisit } from '@/db/repo';
import type { VisitWithClient } from '@/db/types';
import { getModelId } from '@/features/decode/decode';
import { readRecordingText } from '@/features/decode/autoTranslate';
import { completeOnDevice, onDeviceSupported } from '@/features/decode/onDevice';
import { parseReportJson, REPORT_PROMPT, reportInput, type ReportSections } from './reportDraft';

/** The best text we have for a recording: the English overview, else the speech-to-text, else the server's transcript. */
export function transcriptText(recordingId: string, serverTranscript: string | null): string {
  const t = readRecordingText(recordingId);
  return t?.english?.trim() || t?.segments?.map((s) => s.text).join(' ').trim() || serverTranscript?.trim() || '';
}

export interface DraftResult extends ReportSections {
  recordingId: string | null;
  recordedMinutes: number | null;
}

/** Writes the five narrative parts with the phone's language model, from the newest recording and the visit form. */
export async function draftReport(visit: VisitWithClient): Promise<DraftResult> {
  if (!onDeviceSupported()) throw new Error('This copy of the app has no on-device writer.');
  const rec = await latestRecordingForVisit(visit.id);
  const note = await getVisitNote(visit.id);
  const transcript = rec ? transcriptText(rec.id, rec.transcript) : '';
  if (!transcript && !note?.observations && !note?.family_background) {
    throw new Error('There is no transcript or visit note yet. Record the interview or fill in the visit form first.');
  }
  const input = reportInput(transcript, {
    family_background: note?.family_background,
    living_conditions: note?.living_conditions,
    observations: note?.observations,
    safety_notes: note?.safety_notes,
  });
  const raw = await completeOnDevice(REPORT_PROMPT, input, await getModelId());
  const parts = parseReportJson(raw);
  if (!parts.background && !parts.facts_observations && !parts.next_steps.length) {
    throw new Error('The draft came back empty. Try again, or write the report by hand.');
  }
  return { ...parts, recordingId: rec?.id ?? null, recordedMinutes: rec ? Math.round(rec.duration_s / 60) : null };
}
