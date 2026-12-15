import { router } from 'expo-router';
import { Button, ChipSelect, Helper, SectionHeader, TextField } from '@/components';
import { space } from '@/theme/tokens';
import { sectionProgress, type SetField, type VisitFormValues } from './form';

const CONDITIONS = ['Safe and clean', 'Crowded', 'Needs repair', 'Unsafe'] as const;

interface Props {
  form: VisitFormValues;
  set: SetField;
  clientId: string;
  visitId: string;
  mediaCount: number;
}

/** Section 4. What the worker sees, with photos, videos and documents going straight into the client's file. */
export function ObservationsSection({ form, set, clientId, visitId, mediaCount }: Props) {
  return (
    <>
      <SectionHeader index={4} title="Observations" hint="Home, health and safety." status={sectionProgress(form).observations} />
      <Helper style={{ marginBottom: space.sm }}>Living conditions</Helper>
      <ChipSelect options={CONDITIONS} value={form.living_conditions as (typeof CONDITIONS)[number] | null} onChange={(c) => set('living_conditions', c)} />
      <TextField label="What you observed" value={form.observations} onChangeText={(t) => set('observations', t)} multiline placeholder="Condition of the house, health, how the family gets on" />
      <TextField label="Safety notes" value={form.safety_notes} onChangeText={(t) => set('safety_notes', t)} multiline placeholder="Anything the next worker must know before visiting" />
      <Button
        label={`📷 Photos, videos and documents (${mediaCount})`}
        variant="soft"
        onPress={() => router.push({ pathname: '/capture', params: { clientId, visitId } })}
      />
    </>
  );
}
