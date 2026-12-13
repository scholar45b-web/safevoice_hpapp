import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, ChipSelect, FloatingNav, Heading, Helper, Screen, Subtitle, TextField, Title, useToast } from '@/components';
import { getVisit, getVisitNote, listFamily, saveRow } from '@/db/repo';
import { longDate } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { color, font, space } from '@/theme/tokens';

const CONDITIONS = ['Safe and clean', 'Crowded', 'Needs repair', 'Unsafe'] as const;
const count = (s: string) => (s.trim() === '' ? null : Math.max(0, parseInt(s, 10) || 0));

/** Wireframe p7: Home Visit Form. Client details prefilled from the visit so the worker only types what is new. */
export default function VisitForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const { data: visit } = useQuery(() => getVisit(id), [id]);
  const { data: family = [] } = useQuery(async () => (visit ? listFamily(visit.client_id) : []), [visit?.client_id]);
  const [noteId, setNoteId] = useState<string | undefined>();
  const [adults, setAdults] = useState('');
  const [children, setChildren] = useState('');
  const [condition, setCondition] = useState<string | null>(null);
  const [safety, setSafety] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getVisitNote(id).then((n) => {
      if (!n) return;
      setNoteId(n.id);
      setAdults(n.adults?.toString() ?? '');
      setChildren(n.children?.toString() ?? '');
      setCondition(n.living_conditions);
      setSafety(n.safety_notes ?? '');
    });
  }, [id]);

  const save = async () => {
    setSaving(true);
    try {
      const nid = await saveRow('visit_notes', {
        ...(noteId ? { id: noteId } : {}),
        visit_id: id,
        adults: count(adults),
        children: count(children),
        living_conditions: condition,
        safety_notes: safety.trim() || null,
      });
      setNoteId(nid);
      toast('Saved on this phone');
      router.replace({ pathname: '/visit/[id]/tools', params: { id } });
    } finally {
      setSaving(false);
    }
  };

  if (!visit) return <Screen><AppHeader action="Back" /></Screen>;

  return (
    <Screen overlay={<FloatingNav />} footer={<Button label="Save Locally" onPress={save} loading={saving} />}>
      <AppHeader action="Back" />
      <Title>Home Visit Form</Title>
      <Subtitle>{longDate(visit.visit_date)}{visit.time_slot ? ` · ${visit.time_slot}` : ''}</Subtitle>

      <View style={styles.prefill}>
        <Text style={styles.k}>Client</Text>
        <Text style={styles.v}>{visit.client_name} · {visit.client_no ?? 'Pending ID'}</Text>
        <Text style={styles.k}>Address</Text>
        <Text style={styles.v}>{visit.address ?? 'Not recorded'}</Text>
        {family.length > 0 && (
          <>
            <Text style={styles.k}>Family on record</Text>
            <Text style={styles.v}>{family.map((m) => `${m.name}${m.relationship ? ` (${m.relationship})` : ''}`).join(', ')}</Text>
          </>
        )}
      </View>

      <Heading>Household</Heading>
      <View style={styles.row}>
        <TextField label="Adults" value={adults} onChangeText={setAdults} keyboardType="number-pad" containerStyle={styles.flex} />
        <TextField label="Children" value={children} onChangeText={setChildren} keyboardType="number-pad" containerStyle={styles.flex} />
      </View>
      <Button
        label="+ Add family member"
        variant="soft"
        onPress={() => router.push({ pathname: '/clients/[id]', params: { id: visit.client_id } })}
        style={{ marginBottom: space.lg }}
      />

      <Heading>Living conditions</Heading>
      <ChipSelect options={CONDITIONS} value={condition as (typeof CONDITIONS)[number] | null} onChange={setCondition} />

      <TextField label="Safety notes" value={safety} onChangeText={setSafety} multiline placeholder="Anything the next worker must know before visiting" />
      <Helper>Notes stay on this phone until there is signal, then sync.</Helper>
    </Screen>
  );
}

const styles = StyleSheet.create({
  prefill: { backgroundColor: color.primaryTint, borderRadius: 8, padding: space.lg, gap: 2 },
  k: { fontFamily: font.medium, fontSize: 12, color: color.primary, marginTop: space.sm },
  v: { fontFamily: font.regular, fontSize: 15, color: color.text },
  row: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
});
