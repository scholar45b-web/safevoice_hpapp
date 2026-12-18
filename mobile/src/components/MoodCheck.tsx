import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Mood } from '@/db/types';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

export const MOODS: { key: Mood; face: string; label: string }[] = [
  { key: 'HAPPY', face: '😊', label: 'Happy' },
  { key: 'NEUTRAL', face: '😐', label: 'Okay' },
  { key: 'SAD', face: '😢', label: 'Sad' },
];

/**
 * Three big faces on the orange mood strip (wireframes p22-p23). The client can point instead of answering,
 * which helps children, elderly clients and anyone without the words today.
 */
export function MoodCheck({ value, onChange, size = 'normal' }: { value: Mood | null; onChange: (m: Mood) => void; size?: 'normal' | 'large' }) {
  const large = size === 'large';
  return (
    <View style={styles.bar} accessibilityRole="radiogroup" accessibilityLabel="Mood">
      {MOODS.map((m) => (
        <Pressable
          key={m.key}
          onPress={() => onChange(m.key)}
          style={[styles.mood, large && styles.moodLarge, value === m.key && styles.on]}
          accessibilityRole="radio"
          accessibilityState={{ selected: value === m.key }}
          accessibilityLabel={m.label}
        >
          <Text style={[styles.face, large && styles.faceLarge]}>{m.face}</Text>
          <Text style={styles.label}>{m.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: space.sm, marginBottom: space.lg, backgroundColor: color.moodBar, borderRadius: radius.md, padding: space.sm },
  mood: { flex: 1, minHeight: touch.min + 24, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, backgroundColor: 'rgba(255,255,255,0.6)' },
  moodLarge: { minHeight: 132 },
  on: { backgroundColor: color.surface, borderWidth: 2, borderColor: color.text },
  face: { fontSize: fs(30) },
  faceLarge: { fontSize: fs(56) },
  label: { fontFamily: font.medium, fontSize: fs(13), color: color.text, marginTop: 4 },
});
