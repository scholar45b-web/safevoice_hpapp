import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Avatar, Button, EmptyState, Screen, SearchBar, Subtitle, Title } from '@/components';
import { listCaseworkers } from '@/db/adminRepo';
import { BRANCHES } from '@/lib/branches';
import { matches, toggle } from '@/lib/search';
import { useQuery } from '@/lib/useQuery';
import { color, font, fs, radius, space } from '@/theme/tokens';

/** Admin: Hope Place staff. Tapping one opens their details, sign-in email and password. */
export default function StaffList() {
  const { data: staff = [] } = useQuery(listCaseworkers, []);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const workers = staff.filter((s) => s.role !== 'ADMIN').length;
  const shown = staff.filter((s) => (!picked.length || picked.includes(s.branch ?? '')) && matches(q, [s.name, s.staff_no, s.area, s.branch, s.phone, s.email]));
  return (
    <Screen footer={<Button label="+ Add a social worker" variant="secondary" onPress={() => router.push('/admin/staff/new')} />}>
      <AppHeader action="Back" />
      <Title>Social workers</Title>
      <Subtitle>{`${workers} caseworkers · ${staff.length - workers} admin`}</Subtitle>
      <SearchBar
        value={q}
        onChange={setQ}
        placeholder="Search name, staff number or area"
        chips={BRANCHES.map((b) => ({ value: b.name, label: b.name }))}
        selected={picked}
        onToggle={(b) => setPicked((c) => toggle(c, b))}
        shown={shown.length}
        total={staff.length}
      />
      {staff.length > 0 && shown.length === 0 && <EmptyState title="No one matches" hint="Try fewer words or another branch." />}
      {shown.map((s) => {
        const off = s.active === 0;
        return (
          <Pressable
            key={s.id}
            onPress={() => router.push({ pathname: '/admin/staff/[id]', params: { id: s.id } })}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
            accessibilityRole="button"
          >
            <Avatar name={s.name} size={44} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, off && styles.off]}>{s.name}</Text>
              <Text style={styles.meta}>{[s.staff_no, s.role === 'ADMIN' ? 'Admin' : s.area, s.branch].filter(Boolean).join(' · ')}</Text>
              <Text style={[styles.meta, off ? styles.offNote : styles.week]}>
                {off ? 'Account switched off' : s.role === 'ADMIN' ? 'Office' : `${s.week_visits} visits this week`}
              </Text>
            </View>
            <Text style={styles.chev}>›</Text>
          </Pressable>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, marginBottom: space.md },
  name: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  off: { color: color.textMuted },
  meta: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  week: { color: color.success },
  offNote: { color: color.bannerText },
  chev: { fontFamily: font.semibold, fontSize: fs(22), color: color.primary },
});
