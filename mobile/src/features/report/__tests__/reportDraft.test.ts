import { describe, expect, it } from '@jest/globals';
import { dmy, parseReportJson, purposeLine, reportInput } from '../reportDraft';

describe('parseReportJson', () => {
  it('reads JSON wrapped in other text', () => {
    const r = parseReportJson('Here: {"background":"Lives alone.","wishes_feelings":"Wants help","facts_observations":"Clean flat","analysis":"Low risk","next_steps":["Call clinic (Worker)"]} done');
    expect(r.background).toBe('Lives alone.');
    expect(r.next_steps).toEqual(['Call clinic (Worker)']);
  });
  it('splits next_steps given as one string', () => {
    expect(parseReportJson('{"next_steps":"1. Submit form\\n2. Review in January"}').next_steps).toEqual(['Submit form', 'Review in January']);
  });
  it('returns empty parts for broken output', () => {
    expect(parseReportJson('not json')).toEqual({ background: '', wishes_feelings: '', facts_observations: '', analysis: '', next_steps: [] });
  });
});

describe('report header helpers', () => {
  it('formats dates as dd/mm/yyyy', () => expect(dmy('2026-12-17')).toBe('17/12/2026'));
  it('describes the visit', () => expect(purposeLine('FOLLOW_UP', '2026-12-17', 6)).toBe('Follow-up home visit on 17/12/2026; recorded interview (6 min).'));
  it('drops empty notes', () => expect(reportInput('Saya ok', { observations: 'Clean', safety_notes: '' })).toContain('observations: Clean'));
});
