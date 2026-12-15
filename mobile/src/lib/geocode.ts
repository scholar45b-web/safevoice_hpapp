/**
 * Address suggestions while typing, from Photon (OpenStreetMap data, free, no account or key).
 * Only the typed search words are sent, never the client's name or IC. The public server at photon.komoot.io
 * is for light use; Hope Place can run its own copy and point EXPO_PUBLIC_GEOCODER_URL at it.
 */
import type { Pin } from './maps';

const GEOCODER = (process.env.EXPO_PUBLIC_GEOCODER_URL ?? 'https://photon.komoot.io').replace(/\/$/, '');
/** Sarawak, so "Jalan Satok" does not suggest a street in Kuala Lumpur first. */
const SARAWAK_BBOX = '109.5,0.8,115.7,5.1';
const KUCHING = { lat: 1.5535, lon: 110.3593 };

export interface Suggestion {
  /** First line, e.g. "Jalan Satok" or "Rumah Panjang Nanga Sumpa". */
  title: string;
  /** Second line, e.g. "Kuching, Sarawak". */
  detail: string;
  /** Full address to save. */
  address: string;
  pin: Pin;
  /** Town or district, to preselect the Area chip. */
  town: string | null;
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: Record<string, string | undefined>;
}

const join = (parts: (string | undefined)[]) => parts.filter((p): p is string => !!p && !!p.trim()).join(', ');

export function toSuggestion(f: PhotonFeature): Suggestion | null {
  const c = f.geometry?.coordinates;
  const p = f.properties ?? {};
  if (!c || c.length < 2) return null;
  const street = join([p.housenumber, p.street]);
  const title = p.name ?? (street || p.locality || p.district || p.city);
  if (!title) return null;
  const town = p.city ?? p.district ?? p.county ?? null;
  const detail = join([p.name && street ? street : undefined, p.locality, p.district !== town ? p.district : undefined, town ?? undefined, p.postcode, p.state]);
  return { title, detail, address: join([title, detail]), pin: { latitude: c[1], longitude: c[0] }, town };
}

export async function searchAddress(query: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const url = `${GEOCODER}/api/?q=${encodeURIComponent(q)}&limit=6&lang=en&bbox=${SARAWAK_BBOX}&lat=${KUCHING.lat}&lon=${KUCHING.lon}`;
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Address search returned ${res.status}`);
  const body = (await res.json()) as { features?: PhotonFeature[] };
  const seen = new Set<string>();
  return (body.features ?? []).flatMap((f) => {
    const s = toSuggestion(f);
    if (!s || seen.has(s.address)) return [];
    seen.add(s.address);
    return [s];
  });
}

/** Address details a search result rarely has, filled in by the caseworker like a delivery app. */
export const ADDRESS_LABELS = ['Home', 'Longhouse', "Relative's house", 'Other'] as const;
export const NOTE_MAX = 300;
