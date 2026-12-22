import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Expandable, Icon, TextField } from '@/components';
import { AddressDetails, type AddressDetailValues } from '@/features/clients/AddressDetails';
import { searchAddress, type Suggestion } from '@/lib/geocode';
import type { Pin } from '@/lib/maps';
import { color, font, fs, radius, space, touch } from '@/theme/tokens';
import { PinEditor } from './PinEditor';

interface Props {
  address: string;
  onAddress: (v: string) => void;
  pin: Pin | null;
  onPin: (p: Pin | null) => void;
  details: AddressDetailValues;
  onDetails: (d: AddressDetailValues) => void;
}

/**
 * Visit location (design V2): a Type address tab and a Map pin tab. The address is a plain box kept on the phone as
 * typed, so it works with no signal; with signal, matching places show under it and picking one also sets the pin.
 */
export function VisitPlaceFields({ address, onAddress, pin, onPin, details, onDetails }: Props) {
  const [tab, setTab] = useState<'address' | 'pin'>('address');
  const [list, setList] = useState<Suggestion[]>([]);
  const [picked, setPicked] = useState(false);
  useEffect(() => {
    if (picked || address.trim().length < 3) return setList([]);
    const c = new AbortController();
    const t = setTimeout(() => void searchAddress(address, c.signal).then(setList).catch(() => setList([])), 500);
    return () => (clearTimeout(t), c.abort());
  }, [address, picked]);
  const extra = [details.building, details.unit, details.note].filter((v) => v?.trim()).join(' · ');
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Where</Text>
      <View style={styles.seg} accessibilityRole="tablist">
        {(
          [
            ['address', 'Type address'],
            ['pin', pin ? 'Map pin ✓' : 'Map pin'],
          ] as const
        ).map(([k, l]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[styles.segItem, tab === k && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}>
            <Text style={[styles.segText, tab === k && styles.segTextOn]}>{l}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'address' ? (
        <>
          <TextField
            label="Visit address"
            value={address}
            onChangeText={(t) => (setPicked(false), onAddress(t))}
            multiline
            placeholder="Lot 12, Kampung Muhibbah, Batu Kawa"
            helper="Saved on this phone as you type, even with no signal. With signal, matching places show below."
            containerStyle={styles.field}
          />
          {list.map((s) => (
            <Pressable key={s.address} onPress={() => (onAddress(s.address), onPin(s.pin), setPicked(true), setList([]))} style={({ pressed }) => [styles.sug, pressed && { opacity: 0.7 }]} accessibilityRole="button">
              <Icon name="📍" size={16} />
              <View style={{ flex: 1 }}>
                <Text style={styles.sugTitle}>{s.title}</Text>
                {!!s.detail && <Text style={styles.sugDetail}>{s.detail}</Text>}
              </View>
            </Pressable>
          ))}
          <Expandable nested label="Address details" value={extra || 'Building, door, directions'}>
            <AddressDetails value={details} onChange={onDetails} />
          </Expandable>
        </>
      ) : (
        <PinEditor pin={pin} onSave={onPin} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm, marginBottom: space.lg },
  label: { fontFamily: font.medium, fontSize: fs(14), color: color.text },
  seg: { flexDirection: 'row', backgroundColor: color.primaryTint, borderRadius: radius.pill, padding: 3 },
  segItem: { flex: 1, minHeight: touch.min, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: color.primary },
  segText: { fontFamily: font.semibold, fontSize: fs(14), color: color.primary },
  segTextOn: { color: color.textOnPrimary },
  field: { marginBottom: 0 },
  sug: { flexDirection: 'row', gap: space.sm, alignItems: 'center', minHeight: touch.min, padding: space.sm, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface },
  sugTitle: { fontFamily: font.semibold, fontSize: fs(14), color: color.text },
  sugDetail: { fontFamily: font.regular, fontSize: fs(12), color: color.textMuted },
});
