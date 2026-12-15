import { useState } from 'react';
import { Button, FamilyMemberSheet, ListRow, SectionHeader, TextField, useToast } from '@/components';
import type { FamilyMember } from '@/db/types';
import { formatIc } from '@/lib/ic';
import { sectionProgress, type SetField, type VisitFormValues } from './form';

interface Props {
  clientId: string;
  clientIc: string | null;
  family: FamilyMember[];
  form: VisitFormValues;
  set: SetField;
}

/** Section 2. Household members are checked (IC + relationship) and read back, same as the main client. */
export function FamilySection({ clientId, clientIc, family, form, set }: Props) {
  const toast = useToast();
  const [editing, setEditing] = useState<FamilyMember | null | 'new'>(null);
  return (
    <>
      <SectionHeader index={2} title="Family Background" hint="Who lives in the house, and their story." status={sectionProgress(form, family.length).family} />
      {family.map((m) => (
        <ListRow
          key={m.id}
          icon="👤"
          title={m.name}
          subtitle={[m.relationship, m.ic_no ? formatIc(m.ic_no) : 'No IC'].filter(Boolean).join(' · ')}
          onPress={() => setEditing(m)}
        />
      ))}
      <Button label="+ Add family member" variant="soft" onPress={() => setEditing('new')} style={{ marginVertical: 12 }} />
      <TextField
        label="Family background"
        value={form.family_background}
        onChangeText={(t) => set('family_background', t)}
        multiline
        placeholder="e.g. Husband passed away last year; eldest son works in Miri"
      />
      <FamilyMemberSheet
        visible={editing !== null}
        clientId={clientId}
        clientIc={clientIc}
        member={editing === 'new' ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={(name) => toast(`${name} saved`)}
      />
    </>
  );
}
