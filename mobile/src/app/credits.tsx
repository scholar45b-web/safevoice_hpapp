import type { ReactNode } from 'react';
import { router } from 'expo-router';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Screen } from '@/components';
import { initials, LECTURER, TEAM } from '@/lib/team';
import { color, font, fs, radius, space } from '@/theme/tokens';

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
            <Pressable
              key={m.id}
              style={({ pressed }) => [styles.member, pressed && { opacity: 0.6 }]}
              onPress={() => router.push({ pathname: '/team/[id]', params: { id: m.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${m.name}, open profile`}
            >
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{initials(m.name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.entryName}>{m.name}</Text>
                <Text style={styles.small}>{m.email}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <Section label="SUPERVISED BY">
        <Pressable
          style={({ pressed }) => [styles.member, pressed && { opacity: 0.6 }]}
          onPress={() => router.push({ pathname: '/team/[id]', params: { id: LECTURER.id } })}
          accessibilityRole="button"
          accessibilityLabel={`${LECTURER.name}, open profile`}
        >
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{initials(LECTURER.name.replace(/^Dr /, ''))}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.entryName}>{LECTURER.name}</Text>
            <Text style={styles.small}>{LECTURER.role}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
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

      <Pressable
        onPress={() => void Linking.openURL('https://hopeplace.org.my/')}
        style={({ pressed }) => [styles.partner, pressed && { opacity: 0.85 }]}
        accessibilityRole="link"
        accessibilityLabel="In partnership with Hope Place Kuching. Opens hopeplace.org.my"
      >
        <Text style={styles.partnerCap}>IN PARTNERSHIP WITH</Text>
        <Image source={require('../../assets/brand/hope-place-logo.png')} style={styles.logo} resizeMode="contain" accessibilityIgnoresInvertColors />
        <Text style={styles.partnerLink}>hopeplace.org.my</Text>
      </Pressable>

      <Text style={[styles.small, styles.footnote]}>{'SafeVoice v1.0 · © 2026 UNIMAS Group G01\nAll clients shown in this prototype are fictional.'}</Text>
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
  member: { width: '100%', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.md },
  chevron: { fontFamily: font.medium, fontSize: fs(22), color: color.textMuted },
  badge: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.primaryTint, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: font.semibold, fontSize: fs(15), color: color.primary },
  entry: { marginBottom: space.sm },
  entryName: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  body: { fontFamily: font.regular, fontSize: fs(14), color: color.text, lineHeight: fs(21) },
  muted: { fontFamily: font.regular, fontSize: fs(14), color: color.textMuted, lineHeight: fs(20), textAlign: 'left' },
  small: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted },
  footnote: { textAlign: 'center', marginTop: space.sm, marginBottom: space.xxl, lineHeight: fs(18) },
  partner: { backgroundColor: color.logoCard, borderRadius: radius.lg, borderWidth: 1, borderColor: color.border, paddingVertical: space.lg, paddingHorizontal: space.xl, alignItems: 'center', marginTop: space.md },
  partnerCap: { fontFamily: font.semibold, fontSize: fs(11), letterSpacing: 2.5, color: color.logoCardText },
  logo: { width: '86%', aspectRatio: 349 / 125, marginVertical: space.md },
  partnerLink: { fontFamily: font.medium, fontSize: fs(13), color: color.logoCardText },
});
