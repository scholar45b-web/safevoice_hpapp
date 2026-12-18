import { Expandable } from '@/components';
import { AddressDetails, type AddressDetailValues } from '@/features/clients/AddressDetails';
import { AddressSearch } from '@/features/clients/AddressSearch';
import { CoordinatesRow } from '@/features/clients/CoordinatesRow';
import { formatPin, type Pin } from '@/lib/maps';

interface Props {
  address: string;
  onAddress: (v: string) => void;
  pin: Pin | null;
  onPin: (p: Pin | null) => void;
  details: AddressDetailValues;
  onDetails: (d: AddressDetailValues) => void;
}

/**
 * Visit scheduler location, closed to one row until tapped. Inside, search address (which also sets the
 * coordinates), coordinates and address details each open on tap.
 */
export function VisitPlaceFields({ address, onAddress, pin, onPin, details, onDetails }: Props) {
  const where = address.trim() || (pin ? formatPin(pin) : 'Not set yet');
  const extra = [details.building, details.unit, details.note].filter((v) => v?.trim()).join(' · ');
  return (
    <Expandable label="Visit location" value={where}>
      <Expandable nested label="Search address" value={address.trim() || 'Not set'}>
        <AddressSearch
          label="Visit address"
          address={address}
          onAddress={onAddress}
          onPick={(p) => onPin(p)}
          manualHelper="Leave empty if the place has no address, and add coordinates instead."
        />
      </Expandable>
      <Expandable nested label="Coordinates" value={pin ? formatPin(pin) : 'Not set'}>
        <CoordinatesRow bare pin={pin} onChange={onPin} />
      </Expandable>
      <Expandable nested label="Address details" value={extra || 'Building, door, directions'}>
        <AddressDetails value={details} onChange={onDetails} />
      </Expandable>
    </Expandable>
  );
}
