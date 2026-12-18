import { Linking, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components';
import { AddressDetails, type AddressDetailValues } from '@/features/clients/AddressDetails';
import { AddressSearch } from '@/features/clients/AddressSearch';
import { CoordinatesRow } from '@/features/clients/CoordinatesRow';
import { googleMapsUrl, type Pin } from '@/lib/maps';
import { color, font, space } from '@/theme/tokens';

interface Props {
  address: string;
  onAddress: (v: string) => void;
  pin: Pin | null;
  onPin: (p: Pin | null) => void;
  details: AddressDetailValues;
  onDetails: (d: AddressDetailValues) => void;
}

/**
 * Visit scheduler address: search (which also sets the coordinates), or coordinates alone. As soon as either is
 * set, the address details open under it (building, door, how to find the home, label) with a Google Maps link.
 */
export function VisitPlaceFields({ address, onAddress, pin, onPin, details, onDetails }: Props) {
  const url = googleMapsUrl(pin, address.trim() || null);
  return (
    <>
      <AddressSearch
        label="Visit address"
        address={address}
        onAddress={onAddress}
        onPick={(p) => onPin(p)}
        manualHelper="Leave empty if the place has no address, and add coordinates below."
      />
      <CoordinatesRow pin={pin} onChange={onPin} />
      {(!!address.trim() || !!pin) && (
        <View style={styles.box}>
          <Text style={styles.head}>Address details</Text>
          <AddressDetails value={details} onChange={onDetails} />
          {url && <Button label="Open in Google Maps" variant="secondary" onPress={() => void Linking.openURL(url)} style={styles.maps} />}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  box: { borderTopWidth: 1, borderTopColor: color.divider, paddingTop: space.md, marginBottom: space.lg },
  head: { fontFamily: font.semibold, fontSize: 16, color: color.text, marginBottom: space.sm },
  maps: { marginTop: space.md },
});
