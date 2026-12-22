import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Client } from '@/db/types';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

/** A clear box for the visit's client: a placeholder until one is chosen; tapping opens the client search. */
export function ClientBox({ client, onPress, onRemove, locked }: { client: Client | null; onPress: () => void; onRemove?: () => void; locked?: boolean }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Client</Text>
      <Pressable
        onPress={locked ? undefined : onPress}
        style={({ pressed }) => [styles.box, !client && styles.empty, pressed && { opacity: 0.8 }]}
        accessibilityRole="button"
        accessibilityLabel={client ? `Client ${client.full_name}${locked ? '' : ', tap to change'}` : 'Choose a client'}
      >
        <Text style={styles.icon}>👤</Text>
        <View style={{ flex: 1 }}>
          {client ? (
            <>
              <Text style={styles.name}>{client.full_name}</Text>
              <Text style={styles.sub}>{client.client_no ?? 'Pending ID'}</Text>
            </>
          ) : (
            <Text style={styles.placeholder}>Type a name or tap to choose…</Text>
          )}
        </View>
        {onRemove ? (
          <Pressable onPress={onRemove} hitSlop={10} accessibilityRole="button" accessibilityLabel="Remove this client" style={styles.x}>
            <Text style={styles.xText}>✕</Text>
          </Pressable>
        ) : (
          !locked && <Text style={styles.chev}>›</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.md },
  label: { fontFamily: font.medium, fontSize: fs(13), color: color.text, marginBottom: 6 },
  box: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min + 12, paddingHorizontal: space.md, borderRadius: radius.sm, borderWidth: 2, borderColor: color.primary, backgroundColor: color.surface },
  empty: { backgroundColor: color.primaryTint },
  icon: { fontSize: fs(18) },
  name: { fontFamily: font.semibold, fontSize: fs(17), color: color.text },
  sub: { fontFamily: font.regular, fontSize: fs(13), color: color.textMuted },
  placeholder: { fontFamily: font.regular, fontSize: fs(16), color: color.textMuted },
  chev: { fontFamily: font.semibold, fontSize: fs(22), color: color.primary },
  x: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  xText: { fontSize: fs(16), color: color.textMuted },
});
