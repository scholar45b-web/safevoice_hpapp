import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, space, touch } from '@/theme/tokens';
import { hasIcon, Icon } from './Icon';

interface Props {
  title: string;
  subtitle?: string;
  right?: string;
  icon?: string;
  onPress?: () => void;
}

export function ListRow({ title, subtitle, right, icon, onPress }: Props) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]} accessibilityRole={onPress ? 'button' : undefined}>
      {hasIcon(icon) ? <Icon name={icon} size={20} style={styles.iconImg} /> : icon ? <Text style={styles.icon}>{icon}</Text> : null}
      <View style={styles.main}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right ? <Text style={styles.right}>{right}</Text> : null}
      {onPress ? <Text style={styles.chev}>›</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: touch.min + 8, borderBottomWidth: 1, borderBottomColor: color.divider, gap: space.md },
  iconImg: { width: 20, height: 20 },
  icon: { fontSize: fs(16), color: color.textMuted, width: 20, textAlign: 'center' },
  main: { flex: 1, paddingVertical: space.sm },
  title: { fontFamily: font.medium, fontSize: fs(15), color: color.text },
  subtitle: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted, marginTop: 2 },
  right: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  chev: { fontSize: fs(22), color: color.textMuted },
});
