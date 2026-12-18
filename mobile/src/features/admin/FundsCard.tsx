import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { donationTotal } from '@/db/adminRepo';
import { todayKey } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';
import { rm } from './format';

/** Admin home, top: what came in today. Tapping opens the day-by-day list. */
export function FundsCard() {
  const day = todayKey();
  const { data } = useQuery(() => donationTotal(day), [day]);
  const gifts = data?.gifts ?? 0;
  const goods = data?.goods ?? 0;
  const line = `${gifts === 1 ? '1 gift' : `${gifts} gifts`}${goods ? ` · ${goods} of goods` : ''}`;
  return (
    <Pressable
      onPress={() => router.push('/admin/donations')}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
      accessibilityRole="button"
      accessibilityLabel={`Received today ${rm(data?.total)}, ${line}`}
      accessibilityHint="Opens funds and donations"
    >
      <Text style={styles.over}>RECEIVED TODAY</Text>
      <Text style={styles.amount}>{rm(data?.total)}</Text>
      <View style={styles.row}>
        <Text style={styles.line}>{gifts ? line : 'Nothing recorded yet today'}</Text>
        <Text style={styles.more}>See all ›</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.primary, borderRadius: radius.lg, padding: space.lg, gap: space.xs, marginBottom: space.xl },
  over: { fontFamily: font.semibold, fontSize: fs(12), letterSpacing: 1.5, color: color.textOnPrimary, opacity: 0.8 },
  amount: { fontFamily: font.bold, fontSize: fs(32), color: color.textOnPrimary },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  line: { fontFamily: font.regular, fontSize: fs(14), color: color.textOnPrimary, opacity: 0.9, flexShrink: 1 },
  more: { fontFamily: font.semibold, fontSize: fs(14), color: color.textOnPrimary },
});
