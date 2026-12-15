import { ChipSelect, Helper, QuestionCard, SectionHeader, TextField } from '@/components';
import { ANSWER_TYPE_LABEL, ANSWER_TYPES, SOP_CRITERIA, sopAnswered, sopMet, YES_NO, type AnswerType, type SopAnswer, type SopKey } from '@/lib/sop';
import { space } from '@/theme/tokens';
import { sectionProgress, type SetField, type VisitFormValues } from './form';

/**
 * Section 5. SOP criteria as form-style question cards. Each starts as Yes / No / Not sure; swipe a card right
 * to switch its answer type or add a comment. The wording lives in lib/sop.ts so Hope Place can change it in one place.
 */
export function SopSection({ form, set }: { form: VisitFormValues; set: SetField }) {
  const update = (key: SopKey, patch: Partial<SopAnswer>) => {
    const prev = form.sop[key] ?? { value: null };
    set('sop', { ...form.sop, [key]: { ...prev, ...patch } });
  };
  const answered = sopAnswered(form.sop);
  return (
    <>
      <SectionHeader
        index={5}
        title="SOP Criteria"
        hint={`${answered} of ${SOP_CRITERIA.length} answered · ${sopMet(form.sop)} yes`}
        status={sectionProgress(form).sop}
      />
      <Helper style={{ marginBottom: space.md }}>Swipe a question right to change how it is answered or to add a comment.</Helper>
      {SOP_CRITERIA.map((c) => {
        const a = form.sop[c.key];
        const type: AnswerType = a?.type ?? 'yes_no';
        return (
          <QuestionCard
            key={c.key}
            title={c.label}
            comment={a?.comment}
            onComment={(comment) => update(c.key, { comment })}
            editor={
              <>
                <Helper style={{ marginBottom: space.sm }}>Answer type</Helper>
                <ChipSelect
                  options={ANSWER_TYPES}
                  value={type}
                  labels={ANSWER_TYPE_LABEL}
                  // Switching type keeps a typed answer but drops a Yes/No that no longer fits the new type.
                  onChange={(t) => update(c.key, { type: t, value: t === 'yes_no' && !YES_NO.some((y) => y === a?.value) ? null : (a?.value ?? null) })}
                />
              </>
            }
          >
            {type === 'yes_no' ? (
              <ChipSelect options={YES_NO} value={(a?.value as (typeof YES_NO)[number] | null) ?? null} onChange={(v) => update(c.key, { value: v })} />
            ) : (
              <TextField
                label="Answer"
                value={a?.value ?? ''}
                onChangeText={(value) => update(c.key, { value })}
                multiline={type === 'paragraph'}
                placeholder={type === 'paragraph' ? 'Long answer text' : 'Short answer text'}
              />
            )}
          </QuestionCard>
        );
      })}
      <Helper style={{ marginTop: space.sm }}>Your answers record what you checked. The office makes the decision.</Helper>
    </>
  );
}
