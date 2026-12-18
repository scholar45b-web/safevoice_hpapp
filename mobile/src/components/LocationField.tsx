import * as Location from 'expo-location';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { formatPin, googleMapsUrl, parsePin, pinWarning, type Pin } from '@/lib/maps';
import { color, font, fs, radius, space } from '@/theme/tokens';
import { Button } from './Button';
import { TextField } from './TextField';

interface Props {
  pin: Pin | null;
  address?: string | null;
  /** Leave out for a read-only pin with only the "Open in Google Maps" link. */
  onChange?: (pin: Pin | null) => void;
}

/**
 * Optional map pin. "Drop pin here" uses the phone's GPS, which works with no signal, so a worker standing at a
 * longhouse with no street address can save exactly where it is. No map SDK or API key is needed.
 */
export function LocationField({ pin, address, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const url = googleMapsUrl(pin, address);

  const dropPin = async () => {
    setError(null);
    setBusy(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        setError('Location permission is off. Turn it on in Android Settings › Apps › SafeVoice.');
        return;
      }
      // GPS can take a while in the open with no signal; fall back to the last fix after 20 s.
      const fix = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<null>((r) => setTimeout(() => r(null), 20000)),
      ]);
      const pos = fix ?? (await Location.getLastKnownPositionAsync());
      if (!pos) {
        setError('Could not get a GPS fix. Step outside and try again.');
        return;
      }
      onChange?.({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
    } catch {
      setError('Could not read the location. Check that Location is on.');
    } finally {
      setBusy(false);
    }
  };

  const useTyped = () => {
    const p = parsePin(typed);
    if ('error' in p) return setError(p.error);
    setError(null);
    setTyped('');
    onChange?.(p);
  };

  const warning = pin ? pinWarning(pin) : null;
  return (
    <View style={styles.box}>
      <Text style={styles.k}>Map pin</Text>
      <Text style={styles.v}>{pin ? formatPin(pin) : 'No pin yet'}</Text>
      {!!warning && <Text style={styles.warn}>{warning}</Text>}
      {onChange && (
        <>
          <Button label={pin ? 'Move pin to where I am' : '📍 Drop pin where I am'} variant="soft" onPress={dropPin} loading={busy} />
          <TextField label="Or paste coordinates (optional)" value={typed} onChangeText={setTyped} placeholder="1.5535, 110.3593" onSubmitEditing={useTyped} containerStyle={styles.typed} />
          {!!typed && <Button label="Use these coordinates" variant="secondary" onPress={useTyped} />}
          {pin && <Button label="Remove pin" variant="secondary" onPress={() => onChange(null)} />}
        </>
      )}
      {!!error && <Text style={styles.error}>{error}</Text>}
      {url && <Button label="Open in Google Maps" variant="secondary" onPress={() => void Linking.openURL(url)} accessibilityHint="Opens the Google Maps app" />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: color.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.sm, marginBottom: space.lg },
  k: { fontFamily: font.medium, fontSize: fs(12), color: color.textMuted },
  v: { fontFamily: font.semibold, fontSize: fs(16), color: color.text },
  warn: { fontFamily: font.medium, fontSize: fs(12), color: color.bannerText },
  error: { fontFamily: font.medium, fontSize: fs(12), color: color.danger },
  typed: { marginBottom: 0, marginTop: space.sm },
});
