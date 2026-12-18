import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, TextField, Icon } from '@/components';
import { searchAddress, type Suggestion } from '@/lib/geocode';
import type { Pin } from '@/lib/maps';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';

interface Props {
  address: string;
  onAddress: (address: string) => void;
  /** Picking a suggestion also places the map pin and suggests the area. */
  onPick: (pin: Pin, town: string | null) => void;
  error?: string | null;
  /** Wording for other screens, e.g. the visit scheduler's "Visit address". */
  label?: string;
  manualHelper?: string;
}

/**
 * Home address with suggestions while typing, like a delivery app. If the place is not listed (common for
 * kampung and longhouses) or there is no signal, the caseworker types it in and drops a GPS pin instead.
 */
export function AddressSearch({ address, onAddress, onPick, error, label = 'Home address', manualHelper = 'Leave empty if there is none, and drop a pin below.' }: Props) {
  const [query, setQuery] = useState('');
  const [list, setList] = useState<Suggestion[]>([]);
  const [manual, setManual] = useState(!!address);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (manual || query.trim().length < 3) return setList([]);
    const controller = new AbortController();
    // Wait until typing pauses so each letter does not send a request.
    const t = setTimeout(() => {
      setBusy(true);
      searchAddress(query, controller.signal)
        .then((r) => {
          setList(r);
          setOffline(false);
        })
        .catch(() => !controller.signal.aborted && setOffline(true))
        .finally(() => !controller.signal.aborted && setBusy(false));
    }, 400);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [query, manual]);

  const pick = (s: Suggestion) => {
    onAddress(s.address);
    onPick(s.pin, s.town);
    setManual(true);
    setList([]);
  };

  if (manual) {
    return (
      <>
        <TextField label={label} value={address} onChangeText={onAddress} error={error} multiline helper={manualHelper} />
        <Button label="🔍 Search for the address instead" variant="soft" onPress={() => setManual(false)} style={styles.switch} />
      </>
    );
  }

  return (
    <View style={styles.wrap}>
      <TextField
        label={`Search ${label.toLowerCase()}`}
        value={query}
        onChangeText={setQuery}
        error={error}
        placeholder="e.g. Jalan Satok, or a longhouse name"
        helper={busy ? 'Searching…' : offline ? 'Address search needs signal. Type the address yourself and drop a pin.' : 'Type 3 letters or more.'}
        containerStyle={styles.field}
      />
      {list.length > 0 && (
        <View style={styles.list}>
          {list.map((s) => (
            <Pressable key={s.address} onPress={() => pick(s)} style={({ pressed }) => [styles.row, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`${s.title}, ${s.detail}`}>
              <Icon name="📍" size={18} />
              <View style={styles.main}>
                <Text style={styles.title}>{s.title}</Text>
                {!!s.detail && <Text style={styles.detail}>{s.detail}</Text>}
              </View>
            </Pressable>
          ))}
        </View>
      )}
      {(list.length > 0 || offline || query.trim().length >= 3) && (
        <Pressable onPress={() => { onAddress(query.trim()); setManual(true); }} style={styles.row} accessibilityRole="button">
          <Text style={styles.pin}>✎</Text>
          <Text style={[styles.title, styles.manual]}>Can't find it? Type the address yourself</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.lg },
  field: { marginBottom: space.sm },
  switch: { marginTop: -space.sm, marginBottom: space.lg },
  list: { backgroundColor: color.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min + 8, paddingHorizontal: space.md, borderBottomWidth: 1, borderBottomColor: color.divider },
  pressed: { backgroundColor: color.primaryTint },
  pin: { fontSize: fs(18), width: 24, textAlign: 'center' },
  main: { flex: 1, paddingVertical: space.sm },
  title: { fontFamily: font.medium, fontSize: fs(15), color: color.text },
  detail: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted, marginTop: 2 },
  manual: { flex: 1, color: color.primary },
});
