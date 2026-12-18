import { StyleSheet, Text, View } from 'react-native';
import { color, font, fs, progress, radius, space, type Progress } from '@/theme/tokens';

interface Props {
  index: number;
  title: string;
  hint?: string;
  done?: boolean;
  /** Colours the number red, yellow or green, matching the section jump list. Overrides `done`. */
  status?: Progress;
}

/** Numbered subheader that splits a long form into named sections (visit form). */
export function SectionHeader({ index, title, hint, done, status }: Props) {
  const finished = status ? status === 'done' : !!done;
  const label = status ? progress[status].label : finished ? 'filled in' : '';
  return (
    <View style={styles.wrap} accessibilityRole="header" accessibilityLabel={`Section ${index}: ${title}${label ? `, ${label}` : ''}`}>
      <View style={[styles.badge, !status && finished && styles.badgeDone, status && { backgroundColor: progress[status].fg }]}>
        <Text style={styles.badgeText}>{finished ? '✓' : index}</Text>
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
  badgeText: { color: color.textOnPrimary, fontFamily: font.semibold, fontSize: fs(13) },
  main: { flex: 1 },
  title: { fontFamily: font.semibold, fontSize: fs(18), color: color.text },
  hint: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted, marginTop: 2 },
});
