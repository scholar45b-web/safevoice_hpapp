import { Checkbox, Helper, SectionHeader } from '@/components';
import { SOP_CRITERIA, sopMet } from '@/lib/sop';
import { space } from '@/theme/tokens';
import type { SetField, VisitFormValues } from './form';

/** Section 5. SOP criteria checklist. The wording lives in lib/sop.ts so Hope Place can change it in one place. */
export function SopSection({ form, set }: { form: VisitFormValues; set: SetField }) {
  const met = sopMet(form.sop);
  return (
    <>
      <SectionHeader index={5} title="SOP Criteria" hint={`${met} of ${SOP_CRITERIA.length} met`} done={met > 0} />
      {SOP_CRITERIA.map((c) => (
        <Checkbox key={c.key} checked={!!form.sop[c.key]} onChange={(v) => set('sop', { ...form.sop, [c.key]: v })} label={c.label} />
      ))}
      <Helper style={{ marginTop: space.sm }}>Ticking a box records what you checked. The office makes the decision.</Helper>
    </>
  );
}
