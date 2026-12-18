import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, ChipSelect, ClientPicker, TextField } from '@/components';
import type { Client } from '@/db/types';
import { RELATIONSHIPS } from '@/lib/relationships';
import { color, font, fs, radius, space } from '@/theme/tokens';

export interface FamilyLink {
  client: Pick<Client, 'id' | 'full_name' | 'client_no'>;
  relationship: string;
}

/**
 * "Is this applicant from a family we helped before?" Links a new applicant to a past applicant (archived ones
 * included), so the office sees the family's history instead of starting a fresh file.
 */
export function FamilyLinkField({ value, onChange }: { value: FamilyLink | null; onChange: (v: FamilyLink | null) => void }) {
  const [picking, setPicking] = useState(false);
  const isKnown = (r: string) => (RELATIONSHIPS as readonly string[]).includes(r);
  const [choice, setChoice] = useState<string>(value?.relationship ? (isKnown(value.relationship) ? value.relationship : 'Other') : '');
  const [other, setOther] = useState(value?.relationship && !isKnown(value.relationship) ? value.relationship : '');
  const update = (c: string, o: string) => {
    setChoice(c);
    setOther(o);
    if (value) onChange({ ...value, relationship: c === 'Other' ? o.trim() : c });
  };
  return (
    <View style={styles.box}>
      {value ? (
        <>
          <Text style={styles.k}>Family of past applicant</Text>
          <Text style={styles.v}>
            {value.client.full_name} · {value.client.client_no ?? 'Pending ID'}
          </Text>
          <Text style={styles.k}>This applicant is their…</Text>
          <ChipSelect options={RELATIONSHIPS} value={choice || null} onChange={(r) => update(r, other)} />
          {choice === 'Other' && <TextField label="Relationship" value={other} onChangeText={(t) => update('Other', t)} placeholder="e.g. Niece" />}
          <Button label="Remove link" variant="secondary" onPress={() => onChange(null)} />
        </>
      ) : (
        <Button label="🔗 Link to a past applicant's family" variant="soft" onPress={() => setPicking(true)} />
      )}
      <ClientPicker
        visible={picking}
        title="Past applicant"
        includeArchived
        onClose={() => setPicking(false)}
        onPick={(c) => {
          setChoice('');
          setOther('');
          onChange({ client: c, relationship: '' });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: color.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm, marginBottom: space.lg },
  k: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted },
  v: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
});
