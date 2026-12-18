import { useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

interface Props {
  title: string;
  /** The answer control for the current answer type. */
  children: ReactNode;
  comment?: string;
  onComment: (text: string) => void;
  /** Answer-type picker shown in the editor panel. */
  editor?: ReactNode;
  required?: boolean;
}

/**
 * Form-style question card. Swipe right (or tap ⋮) to open the editor: change the answer type and add a comment
 * with what the caseworker saw. Swipe left or tap ⋮ again to close it.
 */
export function QuestionCard({ title, children, comment, onComment, editor, required = true }: Props) {
  const [open, setOpen] = useState(false);
  const dx = useRef(new Animated.Value(0)).current;
  const pan = useRef(
    PanResponder.create({
      // Only claim clearly sideways drags, so the form still scrolls up and down.
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderMove: (_e, g) => dx.setValue(Math.max(-40, Math.min(80, g.dx))),
      onPanResponderRelease: (_e, g) => {
        if (g.dx > 60) setOpen(true);
        else if (g.dx < -40) setOpen(false);
        Animated.spring(dx, { toValue: 0, useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () => Animated.spring(dx, { toValue: 0, useNativeDriver: true }).start(),
    }),
  ).current;

  return (
    <Animated.View style={[styles.card, open && styles.open, { transform: [{ translateX: dx }] }]} {...pan.panHandlers}>
      <View style={styles.head}>
        <Text style={styles.title}>
          {title}
          {required && <Text style={styles.req}> *</Text>}
        </Text>
        <Pressable
          onPress={() => setOpen((o) => !o)}
          style={styles.more}
          accessibilityRole="button"
          accessibilityLabel={open ? 'Close question options' : 'Question options: answer type and comment'}
        >
          <Text style={styles.moreText}>⋮</Text>
        </Pressable>
      </View>
      {children}
      {!open && !!comment && <Text style={styles.comment}>Comment: {comment}</Text>}
      {open && (
        <View style={styles.editor}>
          {editor}
          <Text style={styles.label}>Add comment</Text>
          <TextInput
            value={comment ?? ''}
            onChangeText={onComment}
            multiline
            placeholder="Your observation about this answer"
            placeholderTextColor={color.textMuted}
            accessibilityLabel={`Comment on: ${title}`}
            style={styles.input}
          />
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.border,
    borderLeftWidth: 6,
    borderLeftColor: color.border,
    padding: space.lg,
    marginBottom: space.md,
  },
  open: { borderLeftColor: color.primary },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, marginBottom: space.sm },
  title: { flex: 1, fontFamily: font.medium, fontSize: fs(15), color: color.text, paddingTop: space.sm },
  req: { color: color.danger },
  more: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center', marginTop: -space.sm, marginRight: -space.sm },
  moreText: { fontFamily: font.bold, fontSize: fs(20), color: color.textMuted },
  comment: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted, fontStyle: 'italic', marginTop: space.sm },
  editor: { borderTopWidth: 1, borderTopColor: color.divider, marginTop: space.md, paddingTop: space.md },
  label: { fontFamily: font.medium, fontSize: fs(13), color: color.text, marginBottom: 6 },
  input: {
    minHeight: 72,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: color.border,
    padding: space.md,
    fontFamily: font.regular,
    fontSize: fs(15),
    color: color.text,
    textAlignVertical: 'top',
  },
});
