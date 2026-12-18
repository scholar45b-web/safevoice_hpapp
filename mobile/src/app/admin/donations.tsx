import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, EmptyState, Screen, Sheet, Title } from '@/components';
import { donationsOn, donationTotal } from '@/db/adminRepo';
import { DayPager } from '@/features/admin/DayPager';
import { DonationSheet } from '@/features/admin/DonationSheet';
import { METHOD_LABEL, rm } from '@/features/admin/format';
import { PhotoStrip } from '@/features/admin/PhotoStrip';
import { todayKey } from '@/lib/dates';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';

/** Admin: funds and donations received, one day at a time. */
export default function Donations() {
  const [day, setDay] = useState(todayKey());
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: total } = useQuery(() => donationTotal(day), [day]);
  const { data: gifts = [] } = useQuery(() => donationsOn(day), [day]);

  return (
    <Screen footer={<Button label="+ Record a donation" onPress={() => setAdding(true)} />}>
      <AppHeader action="Back" />
      <Title>Funds and donations</Title>
      <DayPager day={day} onChange={setDay} />
      <View style={styles.total}>
        <Text style={styles.totalLabel}>Total money</Text>
        <View style={styles.totalRow}>
          <Text style={styles.totalAmount}>{rm(total?.total)}</Text>
          <Text style={styles.count}>{total?.gifts === 1 ? '1 gift' : `${total?.gifts ?? 0} gifts`}</Text>
        </View>
      </View>
      {gifts.length === 0 && <EmptyState title="Nothing recorded for this day" />}
      {gifts.map((g) => (
        <Pressable key={g.id} style={styles.row} onPress={() => setOpenId(g.id)} accessibilityRole="button" accessibilityHint="Opens the photos of this donation">
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{g.display_name}</Text>
            <Text style={styles.meta}>
              {[g.type === 'GOODS' ? g.goods_description : METHOD_LABEL[g.method ?? ''] ?? null, g.purpose, g.reference_no, g.photos ? `${g.photos} photo${g.photos > 1 ? 's' : ''}` : null]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          <Text style={[styles.amount, g.type === 'GOODS' && styles.goods]}>{g.type === 'GOODS' ? (g.amount ? `~${rm(g.amount)}` : 'Goods') : rm(g.amount)}</Text>
        </Pressable>
      ))}
      <DonationSheet visible={adding} day={day} onClose={() => setAdding(false)} onSaved={setOpenId} />
      <Sheet visible={!!openId} title={gifts.find((g) => g.id === openId)?.display_name ?? 'Donation'} onClose={() => setOpenId(null)} scroll>
        {openId && <PhotoStrip donationId={openId} />}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  total: { backgroundColor: color.primaryTint, borderRadius: radius.md, padding: space.lg, marginBottom: space.lg },
  totalLabel: { fontFamily: font.semibold, fontSize: fs(13), color: color.primary },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  totalAmount: { fontFamily: font.bold, fontSize: fs(26), color: color.text },
  count: { fontFamily: font.regular, fontSize: fs(14), color: color.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: color.divider },
  name: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  meta: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  amount: { fontFamily: font.bold, fontSize: fs(16), color: color.success },
  goods: { color: color.bannerText },
});
