import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

export interface FilterChip {
  value: string;
  label: string;
}

interface Props {
  value: string;
  onChange: (s: string) => void;
  placeholder: string;
  /** Optional one-tap filters under the box (design ii). */
  chips?: FilterChip[];
  selected?: string[];
  onToggle?: (v: string) => void;
  /** "3 of 14" under the chips while filtering. */
  shown?: number;
  total?: number;
}

/** Search box plus a scrolling row of filter chips, used on Home, Social workers and Volunteers. */
export function SearchBar({ value, onChange, placeholder, chips = [], selected = [], onToggle, shown, total }: Props) {
  const filtering = value.trim().length > 0 || selected.length > 0;
  return (
    <View style={styles.wrap}>
      <View style={styles.box}>
        <Text style={styles.icon}>🔍</Text>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={color.textMuted}
          style={styles.input}
          returnKeyType="search"
          accessibilityLabel={placeholder}
          autoCorrect={false}
        />
        {!!value && (
          <Pressable onPress={() => onChange('')} style={styles.clear} accessibilityRole="button" accessibilityLabel="Clear search">
            <Text style={styles.clearText}>✕</Text>
          </Pressable>
        )}
      </View>
      {chips.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
          {chips.map((c) => {
            const on = selected.includes(c.value);
            return (
              <Pressable key={c.value} onPress={() => onToggle?.(c.value)} style={[styles.chip, on && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      {filtering && total != null && <Text style={styles.count}>{`${shown ?? 0} of ${total} shown`}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.md, gap: space.sm },
  box: { flexDirection: 'row', alignItems: 'center', minHeight: touch.min + 4, borderRadius: radius.pill, borderWidth: 1.5, borderColor: color.primary, backgroundColor: color.surface, paddingLeft: space.lg },
  icon: { fontSize: fs(15), marginRight: space.sm },
  input: { flex: 1, fontFamily: font.regular, fontSize: fs(16), color: color.text, paddingVertical: space.sm },
  clear: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  clearText: { fontSize: fs(16), color: color.textMuted },
  chips: { gap: space.sm, paddingRight: space.lg },
  chip: { minHeight: touch.min, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: 1.5, borderColor: color.primary, backgroundColor: color.surface, justifyContent: 'center' },
  chipOn: { backgroundColor: color.primary },
  chipText: { fontFamily: font.semibold, fontSize: fs(13), color: color.primary },
  chipTextOn: { color: color.textOnPrimary },
  count: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
});
