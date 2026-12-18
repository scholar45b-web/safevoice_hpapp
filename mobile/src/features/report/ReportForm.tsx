import { TextField } from '@/components';

export interface ReportFields {
  purpose_sources: string;
  background: string;
  wishes_feelings: string;
  facts_observations: string;
  analysis: string;
  next_steps: string;
  review_date: string;
}
export const EMPTY_FIELDS: ReportFields = {
  purpose_sources: '',
  background: '',
  wishes_feelings: '',
  facts_observations: '',
  analysis: '',
  next_steps: '',
  review_date: '',
};

const PARTS: [keyof ReportFields, string, string?][] = [
  ['purpose_sources', 'Purpose & Sources'],
  ['background', '1. Background'],
  ['wishes_feelings', "2. Client's Wishes & Feelings", 'Use the client\'s own words where you can.'],
  ['facts_observations', '3. Facts & Observations'],
  ['analysis', '4. Analysis', 'Protective factors and main risks.'],
  ['next_steps', '5. Recommendations & Next Steps', 'One step per line, with who does it and by when.'],
];

/** The worker's editable copy of the report. Every part can be changed before it goes to the admin. */
export function ReportForm({ value, onChange, editable }: { value: ReportFields; onChange: (v: ReportFields) => void; editable: boolean }) {
  const set = (k: keyof ReportFields) => (t: string) => onChange({ ...value, [k]: t });
  return (
    <>
      {PARTS.map(([k, label, helper]) => (
        <TextField key={k} label={label} helper={helper} value={value[k]} onChangeText={set(k)} multiline editable={editable} />
      ))}
      <TextField
        label="Review progress on (optional)"
        helper="Year-month-day, for example 2027-01-16"
        value={value.review_date}
        onChangeText={set('review_date')}
        keyboardType="numbers-and-punctuation"
        editable={editable}
      />
    </>
  );
}
