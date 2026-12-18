/**
 * Turns a visit transcript into the narrative parts of a Social Work Report (Hope Place's layout):
 * Background, Client's Wishes & Feelings, Facts & Observations, Analysis, and Recommendations & Next Steps.
 * The header (client ID, date, worker, purpose) comes from the visit itself, never from the model.
 */
export interface ReportSections {
  background: string;
  wishes_feelings: string;
  facts_observations: string;
  analysis: string;
  next_steps: string[];
}

export const REPORT_PROMPT = `You write short social work home-visit reports for Hope Place Kuching, Sarawak.
You get an interview transcript (Malay, English or mixed) and the caseworker's notes.
Write in plain English, one or two sentences per part. Use only what the transcript or notes say.
If a part is not covered, write "Not discussed." Do not invent names, dates, amounts or diagnoses.
Reply with JSON only, with these keys:
"background": living situation and what led to the visit.
"wishes_feelings": what the client says they want or feel, quoting their own words in English if possible.
"facts_observations": what was seen or confirmed (home, food, bills, health appointments).
"analysis": protective factors and main risks.
"next_steps": a list of 1 to 4 short actions, each with who does it.`;

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** Reads the model's reply; tolerates text around the JSON and a next_steps string instead of a list. */
export function parseReportJson(raw: string): ReportSections {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  let o: Record<string, unknown> = {};
  if (start >= 0 && end > start) {
    try {
      o = JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
    } catch {
      o = {};
    }
  }
  const steps = Array.isArray(o.next_steps)
    ? o.next_steps.map(text)
    : text(o.next_steps).split(/\n|;|•/).map((s) => s.replace(/^[-\d.)\s]+/, '').trim());
  return {
    background: text(o.background),
    wishes_feelings: text(o.wishes_feelings),
    facts_observations: text(o.facts_observations),
    analysis: text(o.analysis),
    next_steps: steps.filter(Boolean).slice(0, 6),
  };
}

/** What the model reads: the transcript (or its English overview) plus the visit form's own notes. */
export function reportInput(transcript: string, notes: Record<string, string | null | undefined>): string {
  const lines = Object.entries(notes)
    .filter(([, v]) => v && String(v).trim())
    .map(([k, v]) => `${k}: ${String(v).trim()}`);
  return `Transcript:\n${transcript.trim() || '(no transcript)'}\n\nCaseworker notes:\n${lines.join('\n') || '(none)'}`.slice(0, 9000);
}

/** "Home visit (initial) on 17/12/2026; recorded interview (6 min)." */
export function purposeLine(visitType: string, visitDate: string, recordedMinutes: number | null): string {
  const kind = visitType === 'FOLLOW_UP' ? 'Follow-up home visit' : visitType === 'REASSESSMENT' ? 'Reassessment home visit' : 'Initial home visit';
  const rec = recordedMinutes != null ? `; recorded interview (${Math.max(1, recordedMinutes)} min)` : '';
  return `${kind} on ${dmy(visitDate)}${rec}.`;
}

export const dmy = (iso: string): string => {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
};
