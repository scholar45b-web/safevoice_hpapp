/** Map pin helpers. No Maps SDK or API key: the pin is plain numbers, and Google Maps opens through a link. */
export interface Pin {
  latitude: number;
  longitude: number;
}

/** Link that opens the Google Maps app (or the website) at the pin, or searches the address. */
export function googleMapsUrl(pin: Pin | null, address?: string | null): string | null {
  if (pin) return `https://www.google.com/maps/search/?api=1&query=${pin.latitude.toFixed(6)},${pin.longitude.toFixed(6)}`;
  if (address?.trim()) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}`;
  return null;
}

export function pinOf(row: { latitude: number | null; longitude: number | null }): Pin | null {
  return row.latitude == null || row.longitude == null ? null : { latitude: row.latitude, longitude: row.longitude };
}

export const formatPin = (p: Pin): string => `${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}`;

/** Read "1.5535, 110.3593" typed or pasted from Google Maps. */
export function parsePin(text: string): Pin | { error: string } {
  const m = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return { error: 'Type latitude, longitude, e.g. 1.5535, 110.3593' };
  const latitude = Number(m[1]);
  const longitude = Number(m[2]);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return { error: 'That is not a place on Earth. Check the numbers.' };
  return { latitude, longitude };
}

/** Hope Place works in Sarawak; a pin far outside it is usually a typo (swapped numbers). */
export function pinWarning(p: Pin): string | null {
  const inSarawak = p.latitude > 0.8 && p.latitude < 5.1 && p.longitude > 109.5 && p.longitude < 115.7;
  return inSarawak ? null : 'This pin is outside Sarawak. Check that latitude and longitude are not swapped.';
}

/** Address as one block: the searched address, then building and unit, then the label. */
export function fullAddress(c: { address: string | null; address_building?: string | null; address_unit?: string | null; address_label?: string | null }): string | null {
  const lines = [c.address_unit, c.address_building, c.address].map((x) => x?.trim()).filter((x): x is string => !!x);
  if (!lines.length) return null;
  return c.address_label ? `${lines.join(', ')} (${c.address_label})` : lines.join(', ');
}
