import type { AddressDetailValues } from '@/features/clients/AddressDetails';
import { formatPin, type Pin } from '@/lib/maps';

/**
 * One line for the visit's address column (no schema change): label, address, building, unit, coordinates,
 * then how to find the door. Empty parts are left out.
 */
export function visitPlaceText(address: string, pin: Pin | null, d: AddressDetailValues): string {
  const note = d.note.trim();
  return [
    d.label && d.label !== 'Home' ? `${d.label}:` : '',
    address.trim(),
    d.building.trim(),
    d.unit.trim(),
    pin ? formatPin(pin) : '',
    note ? `Directions: ${note}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
    .replace(': · ', ': ');
}
