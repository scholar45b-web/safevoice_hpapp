import type { ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Screen } from '@/components';
import { color, font, fs, radius, space } from '@/theme/tokens';

/** KMK3323 Group G01. Add an email to a member to show it under their name. */
const TEAM: { name: string; email?: string }[] = [
  { name: 'Cheong You Qi' },
  { name: 'Elvik Janien' },
  { name: 'Iffah Hazwani Binti Hossen' },
  { name: 'Nebline Nelly Binti Zulhelmi' },
  { name: 'Nurzulia Nabila Binti Zulhelmi' },
  { name: 'Nurnajla Irtiyah Binti Mohd. Alif Hafiz' },
];
const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

const THANKS = [
  { name: 'Hope Place Kuching', note: 'Caseworkers and staff who shared their field work in interviews and testing' },
  { name: 'Social work lecturer interviewee', note: 'For the child interview and "Three Houses" guidance' },
];

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.label} accessibilityRole="header">
        {label}
      </Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function Entry({ name, note }: { name: string; note: string }) {
  return (
    <View style={styles.entry}>
      <Text style={styles.entryName}>{name}</Text>
      <Text style={styles.muted}>{note}</Text>
    </View>
  );
}

/** Credits (design 5), opened from Profile. */
export default function Credits() {
  return (
    <Screen>
      <AppHeader showBack />
      <View style={styles.top}>
        <Image source={require('../../assets/brand/ear-heart.png')} style={styles.tile} accessibilityIgnoresInvertColors />
        <Text style={styles.title} accessibilityRole="header">
          Credits
        </Text>
        <Text style={styles.muted}>SafeVoice v1.0 · Built for Hope Place Kuching</Text>
      </View>

      <Section label="DESIGNED & BUILT BY">
        <Text style={styles.muted}>KMK3323 Human-Computer Interaction · Group G01</Text>
        <Text style={styles.muted}>Universiti Malaysia Sarawak (UNIMAS)</Text>
        <View style={styles.grid}>
          {TEAM.map((m) => (
            <View key={m.name} style={styles.member}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{initials(m.name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.entryName}>{m.name}</Text>
                {!!m.email && <Text style={styles.small}>{m.email}</Text>}
              </View>
            </View>
          ))}
        </View>
      </Section>

      <Section label="SUPERVISED BY">
        <Entry name="Dr Mohd Kamal Othman" note="Course lecturer, KMK3323" />
      </Section>

      <Section label="WITH THANKS TO">
        {THANKS.map((t) => (
          <Entry key={t.name} name={t.name} note={t.note} />
        ))}
      </Section>

      <Section label="MADE WITH">
        <Text style={styles.body}>Expo & React Native · SQLite · Node.js & MySQL</Text>
        <Text style={styles.body}>Inter and Fjord One typefaces (SIL Open Font License)</Text>
      </Section>

      <Text style={[styles.small, styles.footnote]}>All clients shown in this prototype are fictional.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', marginBottom: space.lg },
  tile: { width: 88, height: 88, borderRadius: radius.lg, marginBottom: space.md },
  title: { fontFamily: font.bold, fontSize: fs(30), color: color.text },
  section: { marginBottom: space.lg },
  label: { fontFamily: font.semibold, fontSize: fs(12), letterSpacing: 2.5, color: color.primary, marginBottom: space.sm, marginLeft: space.xs },
  card: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, borderRadius: radius.lg, padding: space.lg, gap: space.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: space.md, rowGap: space.md },
  member: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: space.md },
  badge: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.primaryTint, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: font.semibold, fontSize: fs(15), color: color.primary },
  entry: { marginBottom: space.sm },
  entryName: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  body: { fontFamily: font.regular, fontSize: fs(14), color: color.text, lineHeight: fs(21) },
  muted: { fontFamily: font.regular, fontSize: fs(14), color: color.textMuted, lineHeight: fs(20), textAlign: 'left' },
  small: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted },
  footnote: { textAlign: 'center', marginTop: space.sm, marginBottom: space.xxl },
});
