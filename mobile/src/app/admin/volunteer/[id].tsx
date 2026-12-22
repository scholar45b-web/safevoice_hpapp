import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Avatar, Button, EmptyState, Heading, Screen } from '@/components';
import { getVolunteer, helpedWith, volunteersFor } from '@/db/adminRepo';
import { VolunteerSheet } from '@/features/admin/VolunteerSheet';
import { dayShort } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { labelsOf } from '@/lib/volunteerLabels';
import { color, font, fs, radius, space } from '@/theme/tokens';

const DAY_NAMES: Record<string, string> = { MON: 'Mon', TUE: 'Tue', WED: 'Wed', THU: 'Thu', FRI: 'Fri', SAT: 'Sat', SUN: 'Sun' };
const KIND: Record<string, string> = { DELIVERY: 'Delivery', EVENT: 'Event', MEETING: 'Meeting' };

/** A volunteer's profile (design B): who they are, their labels, a Call button and the jobs they helped with. Edit opens the fields. */
export default function VolunteerProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [editing, setEditing] = useState(false);
  const { data: v, reload } = useQuery(() => getVolunteer(id), [id]);
  const { data: jobs = [] } = useQuery(() => helpedWith(id), [id]);
  const { data: all = [] } = useQuery(() => volunteersFor(null), []);
  if (!v) return <Screen><AppHeader showBack /></Screen>;
  const days = (v.available_days ?? '').split(',').filter(Boolean).map((d) => DAY_NAMES[d] ?? d).join(', ');
  const labels = labelsOf(v);
  const known = [...new Set(all.flatMap(labelsOf))];
  return (
    <Screen footer={<Button label="Edit profile" variant="secondary" onPress={() => setEditing(true)} />}>
      <AppHeader showBack />
      <View style={styles.top}>
        <Avatar name={v.name} size={72} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name} accessibilityRole="header">
            {v.name}
          </Text>
          <Text style={styles.muted}>{[v.area, days ? `Free ${days}` : null].filter(Boolean).join(' · ') || 'No area or days yet'}</Text>
          <Text style={styles.muted}>{v.phone}</Text>
        </View>
      </View>
      <View style={styles.labels}>
        {labels.length === 0 && <Text style={styles.muted}>No labels yet. Tap Edit profile to add some.</Text>}
        {labels.map((l) => (
          <View key={l} style={styles.chip}>
            <Text style={styles.chipText}>{l}</Text>
          </View>
        ))}
      </View>
      <Button label={`📞 Call ${v.name.split(' ')[0]}`} onPress={() => void Linking.openURL(`tel:${v.phone.replace(/[^\d+]/g, '')}`)} />
      {!!v.notes && (
        <>
          <Heading>Notes</Heading>
          <Text style={styles.body}>{v.notes}</Text>
        </>
      )}
      <Heading>Helped with</Heading>
      {jobs.length === 0 && <EmptyState title="Nothing yet" hint="Jobs they say yes to show up here." />}
      {jobs.map((j) => (
        <Text key={j.id} style={styles.job}>{`${KIND[j.type] ?? 'Job'} · ${j.title} · ${dayShort(j.event_date)}`}</Text>
      ))}
      <VolunteerSheet visible={editing} onClose={() => setEditing(false)} volunteer={v} known={known} onSaved={reload} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.lg, marginBottom: space.lg },
  name: { fontFamily: font.bold, fontSize: fs(24), color: color.text },
  muted: { fontFamily: font.regular, fontSize: fs(14), color: color.textMuted },
  labels: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg },
  chip: { paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: color.primary },
  chipText: { fontFamily: font.semibold, fontSize: fs(13), color: color.textOnPrimary },
  body: { fontFamily: font.regular, fontSize: fs(15), color: color.text, marginBottom: space.lg },
  job: { fontFamily: font.regular, fontSize: fs(15), color: color.text, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: color.border },
});
