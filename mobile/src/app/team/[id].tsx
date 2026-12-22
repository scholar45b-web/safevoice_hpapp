import { useLocalSearchParams } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { AppHeader, ListRow, Screen } from '@/components';
import { initials, LECTURER, memberById } from '@/lib/team';
import { color, font, fs, space } from '@/theme/tokens';

/** A team member's card, opened from Credits: email (and phone, if the team agreed to show it). */
export default function TeamMember() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (id === LECTURER.id) return <Lecturer />;
  const m = memberById(id);
  if (!m) return <Screen><AppHeader showBack /></Screen>;
  return (
    <Screen>
      <AppHeader showBack />
      <View style={styles.top}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{initials(m.name)}</Text>
        </View>
        <Text style={styles.name} accessibilityRole="header">
          {m.name}
        </Text>
        <Text style={styles.muted}>{`${m.short} · KMK3323 Group G01 · UNIMAS`}</Text>
      </View>
      <ListRow icon="✉️" title="Email" subtitle={m.email} onPress={() => Linking.openURL(`mailto:${m.email}`)} />
      {!!m.phone && <ListRow icon="📞" title="Phone" subtitle={m.phone} onPress={() => Linking.openURL(`tel:${m.phone!.replace(/[^\d+]/g, '')}`)} />}
    </Screen>
  );
}

/** The lecturer's card: links out to his UNIMAS Expert and LinkedIn pages. */
function Lecturer() {
  return (
    <Screen>
      <AppHeader showBack />
      <View style={styles.top}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{initials(LECTURER.name.replace(/^Dr /, ''))}</Text>
        </View>
        <Text style={styles.name} accessibilityRole="header">
          {LECTURER.name}
        </Text>
        <Text style={styles.muted}>{`${LECTURER.role} · UNIMAS`}</Text>
      </View>
      {LECTURER.links.map((l) => (
        <ListRow key={l.url} icon={l.label === 'LinkedIn' ? '💼' : '🎓'} title={l.label} subtitle="Opens in your browser" onPress={() => Linking.openURL(l.url)} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', marginBottom: space.xl, gap: space.xs },
  badge: { width: 88, height: 88, borderRadius: 44, backgroundColor: color.primaryTint, alignItems: 'center', justifyContent: 'center', marginBottom: space.md },
  badgeText: { fontFamily: font.bold, fontSize: fs(30), color: color.primary },
  name: { fontFamily: font.bold, fontSize: fs(24), color: color.text, textAlign: 'center' },
  muted: { fontFamily: font.regular, fontSize: fs(14), color: color.textMuted, textAlign: 'center' },
});
