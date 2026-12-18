import { StyleSheet, Text, View } from 'react-native';
import { color, font, fs, space } from '@/theme/tokens';

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: space.xxl, alignItems: 'center' },
  title: { fontFamily: font.medium, fontSize: fs(15), color: color.text },
  hint: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted, marginTop: 4, textAlign: 'center' },
});
