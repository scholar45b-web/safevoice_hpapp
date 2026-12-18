import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

/** One answer in a pick-one list: a title, a line of detail and an optional badge such as "Recommended". */
export function ChoiceCard({
  title,
  detail,
  badge,
  selected,
  disabled,
  onPress,
}: {
  title: string;
  detail?: string;
  badge?: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.card, selected && styles.on, disabled && styles.off]}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
    >
      <View style={styles.head}>
        <Text style={styles.title}>{title}</Text>
        {!!badge && <Text style={styles.badge}>{badge}</Text>}
      </View>
      {!!detail && <Text style={styles.detail}>{detail}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: touch.min, backgroundColor: color.surface, borderRadius: radius.md, borderWidth: 1, borderColor: color.border, padding: space.lg, marginBottom: space.sm },
  on: { borderColor: color.primary, borderWidth: 2, backgroundColor: color.primaryTint },
  off: { opacity: 0.6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  title: { fontFamily: font.semibold, fontSize: fs(15), color: color.text, flexShrink: 1 },
  badge: { fontFamily: font.semibold, fontSize: fs(11), color: color.primary, backgroundColor: color.primaryTint, paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.sm, overflow: 'hidden' },
  detail: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted, marginTop: 4 },
});
