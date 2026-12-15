import { ChipSelect, Helper, TextField } from '@/components';
import { ADDRESS_LABELS, NOTE_MAX } from '@/lib/geocode';
import { space } from '@/theme/tokens';

export interface AddressDetailValues {
  building: string;
  unit: string;
  note: string;
  label: string;
}
export const emptyAddressDetails: AddressDetailValues = { building: '', unit: '', note: '', label: '' };

/** Delivery-app style details under the address: what a searched address leaves out, and how to find the door. */
export function AddressDetails({ value, onChange }: { value: AddressDetailValues; onChange: (v: AddressDetailValues) => void }) {
  const set = (k: keyof AddressDetailValues) => (v: string) => onChange({ ...value, [k]: v });
  return (
    <>
      <TextField label="Building or longhouse name (optional)" value={value.building} onChangeText={set('building')} placeholder="e.g. Rumah Panjang Nanga Sumpa" />
      <TextField label="Floor, unit or door (optional)" value={value.unit} onChangeText={set('unit')} placeholder="e.g. Pintu 7, or Block B level 2" />
      <TextField
        label="How to find the home (optional)"
        value={value.note}
        onChangeText={(v) => set('note')(v.slice(0, NOTE_MAX))}
        maxLength={NOTE_MAX}
        multiline
        placeholder="e.g. Blue gate after the surau, ask for Mak Siti"
        helper={`${value.note.length}/${NOTE_MAX}`}
      />
      <Helper style={{ marginBottom: space.sm }}>Save this address as</Helper>
      <ChipSelect options={ADDRESS_LABELS} value={(value.label || null) as (typeof ADDRESS_LABELS)[number] | null} onChange={set('label')} />
    </>
  );
}
