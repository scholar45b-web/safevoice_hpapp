import { StyleSheet, Text, View } from 'react-native';
import { color, font, radius, space } from '@/theme/tokens';

/** Numbered subheader that splits a long form into named sections (visit form). */
export function SectionHeader({ index, title, hint, done }: { index: number; title: string; hint?: string; done?: boolean }) {
  return (
    <View style={styles.wrap} accessibilityRole="header" accessibilityLabel={`Section ${index}: ${title}${done ? ', filled in' : ''}`}>
      <View style={[styles.badge, done && styles.badgeDone]}>
        <Text style={styles.badgeText}>{done ? '✓' : index}</Text>
      </View>
      <View style={styles.main}>
        <Text style={styles.title}>{title}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginTop: space.xl,
    marginBottom: space.md,
    paddingBottom: space.sm,
    borderBottomWidth: 2,
    borderBottomColor: color.primaryTint,
  },
  badge: { width: 28, height: 28, borderRadius: radius.pill, backgroundColor: color.primary, alignItems: 'center', justifyContent: 'center' },
  badgeDone: { backgroundColor: color.primaryPressed },
  badgeText: { color: color.textOnPrimary, fontFamily: font.semibold, fontSize: 13 },
  main: { flex: 1 },
  title: { fontFamily: font.semibold, fontSize: 18, color: color.text },
  hint: { fontFamily: font.regular, fontSize: 12, color: color.textMuted, marginTop: 2 },
});
