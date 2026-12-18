import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppHeader, Button, ChipSelect, ClientCard, EmptyState, FloatingNav, Helper, Screen, Subtitle, TextField, Title } from '@/components';
import { CLIENT_PAGE, countClients, listClients, type ClientFilter } from '@/db/repo';
import { useQuery } from '@/lib/useQuery';
import { CLIENT_TAGS, space } from '@/theme/tokens';

const ALL = 'All';
const COMMUNITY = 'Community project';
const FILTERS = [ALL, COMMUNITY, ...CLIENT_TAGS] as const;
const VIEWS = ['Current', 'Archived'] as const;

/**
 * Wireframes p19, p20: search by name, IC or client ID, filter by category, register a new client.
 * No fixed cap: pages of 100 load as the worker asks, so a phone holding Hope Place's ~2,000 records shows them all.
 */
export default function Clients() {
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<string>(ALL);
  const [view, setView] = useState<(typeof VIEWS)[number]>('Current');
  const [limit, setLimit] = useState(CLIENT_PAGE);

  const filter: ClientFilter = {
    search: q,
    archive: view === 'Archived' ? 'archived' : 'active',
    tag: tag === ALL || tag === COMMUNITY ? null : tag,
    communityOnly: tag === COMMUNITY,
  };
  const key = JSON.stringify(filter);
  useEffect(() => setLimit(CLIENT_PAGE), [key]);
  const { data = [] } = useQuery(() => listClients(filter, limit), [key, limit]);
  const { data: total = 0 } = useQuery(() => countClients(filter), [key]);

  return (
    <Screen overlay={<FloatingNav />} footer={<Button label="Register New Client" onPress={() => router.push('/clients/new')} />}>
      <AppHeader action="Back" />
      <Title>Client Database</Title>
      <Subtitle>
        {total} {view === 'Archived' ? 'archived' : ''} clients on this phone. Works offline.
      </Subtitle>
      <TextField label="Search" value={q} onChangeText={setQ} placeholder="Name, IC, client ID or project" autoCorrect={false} returnKeyType="search" />
      <ChipSelect options={VIEWS} value={view} onChange={setView} />
      <ChipSelect options={FILTERS} value={tag} onChange={setTag} />
      <View style={styles.list}>
        {data.map((c) => (
          <ClientCard key={c.id} client={c} callButton onPress={() => router.push(`/clients/${c.id}`)} />
        ))}
        {data.length === 0 && (
          <EmptyState
            title={view === 'Archived' ? 'No archived clients' : 'No clients found'}
            hint={q ? 'Try a shorter search, or register a new client.' : view === 'Archived' ? 'Archived clients are kept here, never deleted.' : 'Register a client to get started.'}
          />
        )}
      </View>
      {data.length < total && (
        <>
          <Helper style={styles.more}>
            Showing {data.length} of {total}
          </Helper>
          <Button label={`Show ${Math.min(CLIENT_PAGE, total - data.length)} more`} variant="secondary" onPress={() => setLimit(limit + CLIENT_PAGE)} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { marginTop: -space.sm }, more: { textAlign: 'center', marginVertical: space.md } });
