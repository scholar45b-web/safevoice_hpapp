import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ListRow, TextField } from '@/components';
import { CoordinatesRow } from '@/features/clients/CoordinatesRow';
import type { Pin } from '@/lib/maps';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

export type PlaceMode = 'client' | 'other';

interface Props {
  mode: PlaceMode;
  onMode: (m: PlaceMode) => void;
  client: { id: string; name: string } | null;
  onPickClient: () => void;
  address: string;
  onAddress: (s: string) => void;
  pin: Pin | null;
  onPin: (p: Pin | null) => void;
}

/**
 * Where an event or delivery happens (design P1): a client's home, filled in from their file, or any other place.
 * Either way the pin can be dropped by GPS, pasted from Google Maps, or moved on the map.
 */
export function EventPlace({ mode, onMode, client, onPickClient, address, onAddress, pin, onPin }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Where</Text>
      <View style={styles.seg} accessibilityRole="tablist">
        {(
          [
            ['client', "Client's home"],
            ['other', 'Another place'],
          ] as const
        ).map(([m, l]) => (
          <Pressable key={m} onPress={() => onMode(m)} style={[styles.segItem, mode === m && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}>
            <Text style={[styles.segText, mode === m && styles.segTextOn]}>{l}</Text>
          </Pressable>
        ))}
      </View>
      {mode === 'client' && (
        <ListRow icon="👤" title={client ? client.name : 'Choose a client'} subtitle={client ? address || 'No address in their file yet' : 'Their saved address and pin fill in'} onPress={onPickClient} />
      )}
      {(mode === 'other' || (client && !address)) && <TextField label="Address" value={address} onChangeText={onAddress} placeholder="Street, place or landmark" />}
      <CoordinatesRow pin={pin} onChange={onPin} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.lg, gap: space.sm },
  label: { fontFamily: font.medium, fontSize: fs(14), color: color.text },
  seg: { flexDirection: 'row', backgroundColor: color.primaryTint, borderRadius: radius.pill, padding: 3 },
  segItem: { flex: 1, minHeight: touch.min, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: color.primary },
  segText: { fontFamily: font.semibold, fontSize: fs(14), color: color.primary },
  segTextOn: { color: color.textOnPrimary },
});
