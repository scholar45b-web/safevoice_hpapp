import * as Location from 'expo-location';
import { useState } from 'react';
import type { Pin } from './maps';

/**
 * Reads where the phone is from its GPS, which works with no signal, so a worker standing at a longhouse with
 * no street address can save exactly where it is.
 */
export function useGpsPin(onPin: (pin: Pin) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const read = async () => {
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
      onPin({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
    } catch {
      setError('Could not read the location. Check that Location is on.');
    } finally {
      setBusy(false);
    }
  };

  return { read, busy, error, setError };
}
