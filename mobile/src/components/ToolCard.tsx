import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, radius, space } from '@/theme/tokens';

interface Props {
  title: string;
  prompt: string;
  note?: string;
  onPress: () => void;
}

/** Grey card used in the Home Visit tools. Fjord One marks the shift from form-filling to conversation. */
export function ToolCard({ title, prompt, note, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel={`${title}. ${prompt}`}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.prompt}>{prompt}</Text>
      {note ? (
        <Text style={styles.note} numberOfLines={3}>
          “{note}”
        </Text>
      ) : (
        <Text style={styles.link}>Drop a drawing or note here</Text>
      )}
    </Pressable>
  );
}

export function SpeechBubble({ children, active, align = 'left' }: { children: string; active?: boolean; align?: 'left' | 'right' }) {
  return (
    <View
      style={[styles.bubble, active ? styles.bubbleActive : styles.bubbleNext, align === 'right' && { alignSelf: 'flex-end' }]}
      accessibilityLabel={`${active ? 'Current question' : 'Next question'}: ${children}`}
    >
      <Text style={[styles.bubbleText, active && { color: color.textOnPrimary }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.toolCard,
    borderRadius: radius.md,
    padding: space.lg,
    marginBottom: space.md,
    borderWidth: 1,
    borderColor: color.toolCardBorder,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  title: { fontFamily: font.story, fontSize: fs(22), color: color.toolCardText },
  prompt: { fontFamily: font.story, fontSize: fs(15), color: color.textMuted, marginTop: 4 },
  link: { fontFamily: font.semibold, fontSize: fs(13), color: color.primary, marginTop: space.md },
  note: { fontFamily: font.story, fontSize: fs(15), color: color.text, marginTop: space.md },
  bubble: { borderRadius: radius.md, padding: space.lg, marginBottom: space.lg, maxWidth: '88%' },
  bubbleActive: { backgroundColor: color.primary, borderWidth: 1, borderColor: color.primaryPressed },
  bubbleNext: { backgroundColor: color.toolCard, borderWidth: 1, borderColor: color.toolCardBorder, marginLeft: space.xl },
  bubbleText: { fontFamily: font.story, fontSize: fs(22), lineHeight: fs(30), color: color.text },
});
