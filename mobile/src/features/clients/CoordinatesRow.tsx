import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, TextField } from '@/components';
import { formatPin, googleMapsUrl, parsePin, type Pin } from '@/lib/maps';
import { useGpsPin } from '@/lib/useGpsPin';
import { PinMap } from '@/features/map/PinMap';
import { color, font, fs, space, touch } from '@/theme/tokens';

interface Props {
  pin: Pin | null;
  /** Called with the pin, or null when the caseworker removes it. */
  onChange: (pin: Pin | null) => void;
  /** Inside the visit scheduler's own Coordinates section: always open, no Google Maps button. */
  bare?: boolean;
}

/**
 * For a place with no address (a longhouse, a farm hut): use the phone's GPS, or paste coordinates from Google Maps.
 * Closed until the caseworker asks for it, so the usual case stays one field.
 */
export function CoordinatesRow({ pin, onChange, bare }: Props) {
  const [open, setOpen] = useState(!!pin || !!bare);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const url = googleMapsUrl(pin, null);
  const gps = useGpsPin(onChange);
  // A picked search result sets the pin too; open the row so the coordinates show.
  useEffect(() => {
    if (pin) setOpen(true);
  }, [pin]);

  const use = () => {
    const p = parsePin(typed);
    if ('error' in p) return setError(p.error);
    setError(null);
    setTyped('');
    onChange(p);
  };

  if (!open)
    return (
      <Pressable onPress={() => setOpen(true)} style={styles.add} accessibilityRole="button" accessibilityHint="Adds a row for coordinates">
        <Text style={styles.addText}>＋ No address? Add coordinates instead</Text>
      </Pressable>
    );

  return (
    <View style={bare ? styles.bare : styles.box}>
      {(bare || pin) && <PinMap pin={pin} onChange={onChange} />}
      {pin ? (
        <>
          <Text style={styles.k}>Coordinates</Text>
          <Text style={styles.v}>{formatPin(pin)}</Text>
          <View style={styles.row}>
            <Button label="📍 Where I am" variant="secondary" onPress={gps.read} loading={gps.busy} style={styles.half} />
            {url && !bare && <Button label="Open in Google Maps" variant="secondary" onPress={() => void Linking.openURL(url)} style={styles.half} />}
            <Button label="Remove" variant="secondary" onPress={() => onChange(null)} style={styles.half} />
          </View>
          {!!gps.error && <Text style={styles.error}>{gps.error}</Text>}
        </>
      ) : (
        <>
          <Button label="📍 Use where I am now" variant="soft" onPress={gps.read} loading={gps.busy} accessibilityHint="Reads this phone's location by GPS" />
          {!!gps.error && <Text style={styles.error}>{gps.error}</Text>}
          <TextField
            label="Or type coordinates"
            value={typed}
            onChangeText={setTyped}
            placeholder="1.5535, 110.3593"
            helper="In Google Maps, press and hold the place, then copy the numbers at the top."
            error={error}
            onSubmitEditing={use}
            containerStyle={{ marginBottom: space.sm }}
          />
          <Button label="Use these coordinates" variant="soft" onPress={use} disabled={!typed.trim()} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  add: { minHeight: touch.min, justifyContent: 'center', marginTop: -space.sm, marginBottom: space.md },
  addText: { fontFamily: font.semibold, fontSize: fs(15), color: color.primary },
  box: { borderTopWidth: 1, borderTopColor: color.divider, paddingTop: space.md, marginBottom: space.lg, gap: space.sm },
  k: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted },
  v: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  bare: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm },
  half: { flex: 1 },
  error: { fontFamily: font.medium, fontSize: fs(12), color: color.danger },
});
