import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, TextField } from '@/components';
import { PinMap } from '@/features/map/PinMap';
import { formatPin, parsePin, type Pin } from '@/lib/maps';
import { useGpsPin } from '@/lib/useGpsPin';
import { color, font, fs, space } from '@/theme/tokens';

const same = (a: Pin | null, b: Pin | null) => (!a && !b) || (!!a && !!b && a.latitude === b.latitude && a.longitude === b.longitude);

/**
 * The map pin as a draft: type or paste coordinates and the pin jumps there; tap or drag on the map and the numbers
 * follow; GPS puts it where the phone is. Nothing counts until Save pin.
 */
export function PinEditor({ pin, onSave }: { pin: Pin | null; onSave: (p: Pin | null) => void }) {
  const [draft, setDraft] = useState<Pin | null>(pin);
  const [typed, setTyped] = useState(pin ? formatPin(pin) : '');
  const [error, setError] = useState<string | null>(null);
  const move = (p: Pin) => (setDraft(p), setTyped(formatPin(p)), setError(null));
  const gps = useGpsPin((p) => p && move(p));
  useEffect(() => {
    // A suggestion picked on the address tab sets the saved pin: start from it.
    setDraft(pin);
    setTyped(pin ? formatPin(pin) : '');
  }, [pin?.latitude, pin?.longitude]);

  const onType = (t: string) => {
    setTyped(t);
    if (!t.trim()) return setError(null);
    const p = parsePin(t);
    if ('error' in p) return setError(p.error);
    setError(null);
    setDraft(p);
  };
  const dirty = !same(draft, pin);
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <TextField label="Pin (type or paste)" value={typed} onChangeText={onType} placeholder="1.5535, 110.3593" error={error} keyboardType="numbers-and-punctuation" containerStyle={styles.field} />
        <Button label="📍 GPS" variant="secondary" onPress={gps.read} loading={gps.busy} style={styles.gps} accessibilityHint="Puts the pin where this phone is" />
      </View>
      {!!gps.error && <Text style={styles.error}>{gps.error}</Text>}
      <PinMap pin={draft} onChange={move} />
      <Text style={[styles.state, dirty ? styles.unsaved : styles.saved]}>
        {dirty ? 'Pin moved · not saved yet' : pin ? `Saved · ${formatPin(pin)}` : 'No pin yet. Tap the map, type numbers or use GPS.'}
      </Text>
      <Button label="✓ Save pin" onPress={() => onSave(draft)} disabled={!dirty || !draft} />
      {!!pin && <Button label="Remove pin" variant="secondary" onPress={() => (setDraft(null), setTyped(''), onSave(null))} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  field: { flex: 1, marginBottom: 0 },
  gps: { minWidth: 96 },
  error: { fontFamily: font.medium, fontSize: fs(12), color: color.danger },
  state: { fontFamily: font.medium, fontSize: fs(13) },
  unsaved: { color: color.bannerText },
  saved: { color: color.success },
});
