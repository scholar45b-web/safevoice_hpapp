import { StyleSheet, Text, View } from 'react-native';
import { communityTag, defaultTag, font, fs, radius, tagStyle } from '@/theme/tokens';

export function Tag({ label }: { label: string }) {
  const c = tagStyle[label] ?? (label.startsWith('Community:') ? communityTag : defaultTag);
  return (
    <View style={[styles.tag, { backgroundColor: c.bg }]}>
      <Text style={[styles.text, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

export function TagRow({ tags }: { tags: string[] }) {
  if (!tags.length) return null;
  return (
    <View style={styles.row}>
      {tags.map((t) => (
        <Tag key={t} label={t} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 4 },
  tag: { borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 },
  text: { fontFamily: font.medium, fontSize: fs(12) },
});
