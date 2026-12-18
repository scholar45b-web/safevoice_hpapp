import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Button,
  ClientCard,
  EmptyState,
  FamilyMemberSheet,
  FloatingNav,
  Heading,
  ListRow,
  LocationField,
  MediaGrid,
  Screen,
  useToast,
} from '@/components';
import {
  getClient,
  listFamily,
  listLinkedClients,
  listMediaForClient,
  listRecordingsForClient,
  listVisitsForClient,
  saveRow,
  todaysVisitForClient,
} from '@/db/repo';
import type { FamilyMember } from '@/db/types';
import { CaseStatusPanel } from '@/features/clients/CaseStatusPanel';
import { formatDuration, shortDate, todayKey } from '@/lib/dates';
import { formatIc } from '@/lib/ic';
import { fullAddress, pinOf } from '@/lib/maps';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, space } from '@/theme/tokens';

const TYPE_LABEL = { INITIAL: 'Initial assessment', FOLLOW_UP: 'Follow-up', REASSESSMENT: 'Reassessment' } as const;
const STATUS_LABEL = { PLANNED: 'Planned', CONFIRMED: 'Confirmed', DONE: 'Done', CANCELLED: 'Cancelled' } as const;

/** Client profile: case status, family (and past-applicant links), map pin, client file, visits and recordings. */
export default function ClientProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const { data: client } = useQuery(() => getClient(id), [id]);
  const { data: family = [] } = useQuery(() => listFamily(id), [id]);
  const { data: visits = [] } = useQuery(() => listVisitsForClient(id), [id]);
  const { data: recs = [] } = useQuery(() => listRecordingsForClient(id), [id]);
  const { data: media = [] } = useQuery(() => listMediaForClient(id), [id]);
  const { data: linked = [] } = useQuery(() => listLinkedClients(id), [id]);
  const { data: pastApplicant } = useQuery(async () => (client?.linked_client_id ? getClient(client.linked_client_id) : null), [client?.linked_client_id]);
  const { data: today } = useQuery(() => todaysVisitForClient(id, todayKey()), [id]);
  const [editing, setEditing] = useState<FamilyMember | null | 'new'>(null);

  if (!client) return <Screen><AppHeader action="Back" /><EmptyState title="Loading…" /></Screen>;

  return (
    <Screen
      overlay={<FloatingNav />}
      footer={<Button label="Schedule Visit" onPress={() => router.push({ pathname: '/schedule/new', params: { clientId: id } })} />}
    >
      <AppHeader action="Back" />
      <ClientCard client={client} large />
      <View style={styles.details}>
        {!!client.phone && <Text style={styles.detail}>Phone · {client.phone}</Text>}
        {!!client.ic_no && <Text style={styles.detail}>IC · {formatIc(client.ic_no)}</Text>}
        {!!fullAddress(client) && <Text style={styles.detail}>Address · {fullAddress(client)}</Text>}
        {!!client.address_note && <Text style={styles.detail}>How to find the home · {client.address_note}</Text>}
        {!!client.area && <Text style={styles.detail}>Area · {client.area}</Text>}
        {!!client.notes && <Text style={styles.detail}>{client.notes}</Text>}
      </View>
      <CaseStatusPanel client={client} />

      <Heading>Location</Heading>
      <LocationField
        pin={pinOf(client)}
        address={client.address}
        onChange={(p) => void saveRow('clients', { id, latitude: p?.latitude ?? null, longitude: p?.longitude ?? null })}
      />

      <Heading>Family ({family.length})</Heading>
      {pastApplicant && (
        <ListRow
          icon="🔗"
          title={`${client.linked_relationship ?? 'Family'} of ${pastApplicant.full_name}`}
          subtitle={`Past applicant ${pastApplicant.client_no ?? ''}${pastApplicant.archived_at ? ' · archived' : ''}`}
          onPress={() => router.push(`/clients/${pastApplicant.id}`)}
        />
      )}
      {linked.map((c) => (
        <ListRow key={c.id} icon="🔗" title={c.full_name} subtitle={`Later applicant · ${c.linked_relationship ?? 'family'} · ${c.client_no ?? 'Pending ID'}`} onPress={() => router.push(`/clients/${c.id}`)} />
      ))}
      {family.map((m) => (
        <ListRow key={m.id} icon="👤" title={m.name} subtitle={[m.relationship, m.ic_no ? formatIc(m.ic_no) : 'No IC'].filter(Boolean).join(' · ')} onPress={() => setEditing(m)} />
      ))}
      <Button label="+ Add family member" variant="soft" onPress={() => setEditing('new')} style={{ marginTop: space.sm }} />

      <Heading>Client file ({media.length})</Heading>
      <MediaGrid items={media} />
      <Button
        label="📷 Add photo, video or document"
        variant="soft"
        onPress={() => router.push({ pathname: '/capture', params: { clientId: id, ...(today ? { visitId: today.id } : {}) } })}
      />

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

      <FamilyMemberSheet
        visible={editing !== null}
        clientId={id}
        clientIc={client.ic_no}
        member={editing === 'new' ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={(name) => toast(`${name} saved`)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  details: { paddingVertical: space.sm, gap: 4 },
  detail: { fontFamily: font.regular, fontSize: fs(14), color: color.text },
});
