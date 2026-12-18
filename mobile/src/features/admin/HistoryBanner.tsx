import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { possibleEarlierRecords } from '@/db/adminRepo';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';

/** Warns when this client may already have a record at Hope Place (same IC, same name, or listed in another family). */
export function HistoryBanner({ clientId }: { clientId: string }) {
  const { data: matches = [] } = useQuery(() => possibleEarlierRecords(clientId), [clientId]);
  if (!matches.length) return null;
  const first = matches[0];
  const why = first.kind === 'SAME_IC' ? 'Same IC' : first.kind === 'FAMILY' ? 'Listed in a family' : 'Similar name';
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/admin/history', params: { clientId } })}
      style={({ pressed }) => [styles.box, pressed && { opacity: 0.8 }]}
      accessibilityRole="button"
      accessibilityHint="Opens the history check"
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{matches.length === 1 ? '1 possible earlier record' : `${matches.length} possible earlier records`}</Text>
        <Text style={styles.line} numberOfLines={1}>
          {why}: {first.client.full_name} · {first.client.client_no ?? 'Pending ID'}
        </Text>
      </View>
      <Text style={styles.go}>Check ›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.bannerBg, borderRadius: radius.md, padding: space.lg, marginBottom: space.lg },
  title: { fontFamily: font.semibold, fontSize: fs(15), color: color.bannerText },
  line: { fontFamily: font.regular, fontSize: fs(13), color: color.bannerText },
  go: { fontFamily: font.bold, fontSize: fs(15), color: color.bannerText },
});
