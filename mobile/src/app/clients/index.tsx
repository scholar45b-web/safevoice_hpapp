import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppHeader, Button, ChipSelect, ClientCard, EmptyState, FloatingNav, Screen, Subtitle, TextField, Title } from '@/components';
import { listClients } from '@/db/repo';
import { parseJson } from '@/lib/json';
import { useQuery } from '@/lib/useQuery';
import { CLIENT_TAGS, space } from '@/theme/tokens';

const ALL = 'All';
const FILTERS = [ALL, ...CLIENT_TAGS] as const;

/** Wireframes p19, p20: search by name, IC or client ID, filter by category tag, register a new client. */
export default function Clients() {
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<string>(ALL);
  const { data = [] } = useQuery(() => listClients(q.trim()), [q]);

  const shown = useMemo(
    () => (tag === ALL ? data : data.filter((c) => parseJson<string[]>(c.tags, []).includes(tag))),
    [data, tag],
  );

  return (
    <Screen overlay={<FloatingNav />} footer={<Button label="Register New Client" onPress={() => router.push('/clients/new')} />}>
      <AppHeader action="Back" />
      <Title>Client Database</Title>
      <Subtitle>{data.length} clients saved on this phone. Works offline.</Subtitle>
      <TextField label="Search" value={q} onChangeText={setQ} placeholder="Name, IC number or client ID" autoCorrect={false} returnKeyType="search" />
      <ChipSelect options={FILTERS} value={tag} onChange={setTag} />
      <View style={styles.list}>
        {shown.map((c) => (
          <ClientCard key={c.id} client={c} onPress={() => router.push(`/clients/${c.id}`)} />
        ))}
        {shown.length === 0 && <EmptyState title="No clients found" hint={q ? 'Try a shorter search, or register a new client.' : 'Register a client to get started.'} />}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { marginTop: -space.sm } });
