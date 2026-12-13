import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Button,
  ClientCard,
  EmptyState,
  FloatingNav,
  Heading,
  ListRow,
  Screen,
  Sheet,
  TextField,
  useToast,
} from '@/components';
import { getClient, listFamily, listRecordingsForClient, listVisitsForClient, saveRow } from '@/db/repo';
import { formatDuration, shortDate } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { color, font, space } from '@/theme/tokens';

const TYPE_LABEL = { INITIAL: 'Initial assessment', FOLLOW_UP: 'Follow-up', REASSESSMENT: 'Reassessment' } as const;
const STATUS_LABEL = { PLANNED: 'Planned', CONFIRMED: 'Confirmed', DONE: 'Done', CANCELLED: 'Cancelled' } as const;

/** Client profile: details, family, visit history and recordings (wireframes p19 detail + p26). */
export default function ClientProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const { data: client } = useQuery(() => getClient(id), [id]);
  const { data: family = [] } = useQuery(() => listFamily(id), [id]);
  const { data: visits = [] } = useQuery(() => listVisitsForClient(id), [id]);
  const { data: recs = [] } = useQuery(() => listRecordingsForClient(id), [id]);
  const [adding, setAdding] = useState(false);
  const [member, setMember] = useState({ name: '', relationship: '', ic_no: '' });

  if (!client) return <Screen><AppHeader action="Back" /><EmptyState title="Loading…" /></Screen>;

  const addMember = async () => {
    if (!member.name.trim()) return;
    await saveRow('family_members', {
      client_id: id,
      name: member.name.trim(),
      relationship: member.relationship.trim() || null,
      ic_no: member.ic_no.replace(/\D/g, '') || null,
    });
    setMember({ name: '', relationship: '', ic_no: '' });
    setAdding(false);
    toast('Family member added');
  };

  return (
    <Screen
      overlay={<FloatingNav />}
      footer={<Button label="Schedule Visit" onPress={() => router.push({ pathname: '/schedule/new', params: { clientId: id } })} />}
    >
      <AppHeader action="Back" />
      <ClientCard client={client} large />
      <View style={styles.details}>
        {!!client.phone && <Text style={styles.detail}>Phone · {client.phone}</Text>}
        {!!client.ic_no && <Text style={styles.detail}>IC · {client.ic_no}</Text>}
        {!!client.area && <Text style={styles.detail}>Area · {client.area}</Text>}
        {!!client.notes && <Text style={styles.detail}>{client.notes}</Text>}
      </View>

      <Heading>Family ({family.length})</Heading>
      {family.map((m) => (
        <ListRow key={m.id} icon="👤" title={m.name} subtitle={[m.relationship, m.ic_no].filter(Boolean).join(' · ') || undefined} />
      ))}
      <Button label="+ Add family member" variant="soft" onPress={() => setAdding(true)} style={{ marginTop: space.sm }} />

      <Heading>Visits</Heading>
      {visits.length === 0 && <EmptyState title="No visits yet" />}
      {visits.map((v) => (
        <ListRow
          key={v.id}
          icon="🏠"
          title={`${shortDate(v.visit_date)} · ${TYPE_LABEL[v.type]}`}
          subtitle={`${v.time_slot ?? ''} ${v.synced ? '' : '· saved on phone'}`.trim()}
          right={STATUS_LABEL[v.status]}
          onPress={v.status === 'CANCELLED' ? undefined : () => router.push(`/visit/${v.id}`)}
        />
      ))}

      <Heading>Recordings</Heading>
      {recs.length === 0 && <EmptyState title="No recordings" hint="Recordings need the client's consent first." />}
      {recs.map((r) => (
        <ListRow
          key={r.id}
          icon="🎙"
          title={`${shortDate(r.visit_date)} · ${TYPE_LABEL[r.visit_type]}`}
          subtitle={r.uploaded ? 'Synced' : r.local_uri ? 'Waiting to upload' : 'On another phone'}
          right={formatDuration(r.duration_s)}
          onPress={() => router.push({ pathname: '/voice-notes', params: { recordingId: r.id } })}
        />
      ))}

      <Sheet visible={adding} title="Add family member" onClose={() => setAdding(false)}>
        <TextField label="Name" value={member.name} onChangeText={(t) => setMember({ ...member, name: t })} autoCapitalize="words" />
        <TextField label="Relationship" value={member.relationship} onChangeText={(t) => setMember({ ...member, relationship: t })} placeholder="e.g. Daughter" />
        <TextField label="IC number (optional)" value={member.ic_no} onChangeText={(t) => setMember({ ...member, ic_no: t })} keyboardType="number-pad" />
        <Button label="Add" onPress={addMember} disabled={!member.name.trim()} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  details: { paddingVertical: space.sm, gap: 4 },
  detail: { fontFamily: font.regular, fontSize: 14, color: color.text },
});
