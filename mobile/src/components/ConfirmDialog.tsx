import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

interface Props {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Error prevention for exits and deletes (Task 3 fix: accidental log outs). */
export function ConfirmDialog({ visible, title, message, confirmLabel, cancelLabel = 'Cancel', destructive, onConfirm, onCancel }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.row}>
            <Pressable onPress={onCancel} style={[styles.btn, styles.cancel]} accessibilityRole="button">
              <Text style={[styles.btnText, { color: color.primary }]}>{cancelLabel}</Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              style={[styles.btn, { backgroundColor: destructive ? color.danger : color.primary }]}
              accessibilityRole="button"
            >
              <Text style={[styles.btnText, { color: color.textOnPrimary }]}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: color.overlay, justifyContent: 'center', padding: space.xl },
  card: { backgroundColor: color.surface, borderRadius: radius.md, padding: space.xl },
  title: { fontFamily: font.semibold, fontSize: fs(18), color: color.text },
  message: { fontFamily: font.regular, fontSize: fs(15), color: color.textMuted, marginTop: space.sm, marginBottom: space.xl },
  row: { flexDirection: 'row', gap: space.md, justifyContent: 'flex-end' },
  btn: { minHeight: touch.min, minWidth: 110, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  cancel: { borderWidth: 1.5, borderColor: color.primary },
  btnText: { fontFamily: font.semibold, fontSize: fs(15) },
});
