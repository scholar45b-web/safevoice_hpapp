import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader, EmptyState, Helper, Screen, Subtitle, TextField, Title } from '@/components';
import { historyMatches, type HistoryMatch } from '@/db/adminRepo';
import { getClient } from '@/db/repo';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';

const KIND: Record<HistoryMatch['kind'], { label: string; tone: 'ok' | 'warn' | 'info' }> = {
  SAME_IC: { label: 'Same IC', tone: 'ok' },
  SIMILAR_NAME: { label: 'Similar name', tone: 'warn' },
  FAMILY: { label: 'Family member', tone: 'info' },
};

/** Admin: was this person with Hope Place before? Searches every client and family member by IC or name. */
export default function HistoryCheck() {
  const { q, clientId } = useLocalSearchParams<{ q?: string; clientId?: string }>();
  const [query, setQuery] = useState(q ?? '');
  const [term, setTerm] = useState(q ?? '');

  // Opened from a report: start with that client's IC (or name), and leave them out of the results.
  useEffect(() => {
    if (q || !clientId) return;
    void getClient(clientId).then((c) => {
      const start = c?.ic_no || c?.full_name || '';
      setQuery(start);
      setTerm(start);
    });
  }, [clientId, q]);
  useEffect(() => {
    const t = setTimeout(() => setTerm(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data: matches = [] } = useQuery(() => (term.trim().length >= 2 ? historyMatches(term, clientId) : Promise.resolve([])), [term, clientId]);

  return (
    <Screen>
      <AppHeader action="Back" />
      <Title>History check</Title>
      <Subtitle>Was this person with Hope Place before?</Subtitle>
      <TextField label="IC number or name" value={query} onChangeText={setQuery} autoFocus={!clientId} placeholder="850101-13-5012 or Amara Mensah" />
      <Helper>IC numbers match with or without dashes. Names match when every word appears.</Helper>
      {term.trim().length >= 2 && matches.length === 0 && <EmptyState title="No earlier record found" hint="Nobody on this phone has this IC or name." />}
      {matches.map((m, i) => {
        const k = KIND[m.kind];
        return (
          <Pressable
            key={`${m.kind}-${m.client.id}-${i}`}
            onPress={() => router.push({ pathname: '/clients/[id]', params: { id: m.client.id } })}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
            accessibilityRole="button"
            accessibilityHint="Opens the client profile"
          >
            <Text style={[styles.badge, styles[k.tone]]}>{k.label}</Text>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>
                  {m.person ? `${m.person.name} · in ${m.client.full_name}'s family` : m.client.full_name} · {m.client.client_no ?? 'Pending ID'}
                </Text>
                <Text style={styles.meta}>
                  {[m.person?.relationship, m.client.case_status.replace('_', ' ').toLowerCase(), m.client.archived_at ? 'archived' : null, `${m.visits} visits`, m.client.area]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
              <Text style={styles.chev}>›</Text>
            </View>
          </Pressable>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, marginBottom: space.md, gap: space.sm },
  badge: { alignSelf: 'flex-start', fontFamily: font.semibold, fontSize: fs(12), paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, overflow: 'hidden' },
  ok: { color: color.success, backgroundColor: color.primaryTint },
  warn: { color: color.bannerText, backgroundColor: color.bannerBg },
  info: { color: color.primary, backgroundColor: color.surfaceMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  name: { fontFamily: font.semibold, fontSize: fs(15), color: color.text },
  meta: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  chev: { fontFamily: font.semibold, fontSize: fs(22), color: color.primary },
});
