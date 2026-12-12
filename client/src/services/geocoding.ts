/**
 * Reverse geocoding: GPS coordinates -> a readable place name, using the free
 * OpenStreetMap Nominatim service (https://nominatim.org/release-docs/latest/api/Reverse/).
 *
 * Nominatim's usage policy allows light use like this (one request when a citizen
 * taps "Detect my location") and asks for at most 1 request per second, which the
 * cache and the single-flight guard below respect.
 */

export interface PlaceInfo {
  /** Most specific part: landmark or street, e.g. "Govt. Primary School, MG Road". */
  primary: string;
  /** Area, village/town, district, state and PIN code. */
  secondary: string;
  /** primary + secondary, suitable for the complaint's location field. */
  fullName: string;
}

interface NominatimAddress {
  [key: string]: string | undefined;
}

interface NominatimResponse {
  name?: string;
  display_name?: string;
  address?: NominatimAddress;
  error?: string;
}

const cache = new Map<string, PlaceInfo | null>();
let lastRequestAt = 0;

function pick(addr: NominatimAddress, keys: string[]): string | undefined {
  for (const k of keys) if (addr[k]) return addr[k];
  return undefined;
}

function buildPlace(data: NominatimResponse): PlaceInfo | null {
  const addr = data.address;
  if (!addr) return null;

  const street = [addr.house_number, pick(addr, ['road', 'pedestrian', 'footway', 'path', 'track'])]
    .filter(Boolean)
    .join(' ');
  const landmark = data.name && data.name !== addr.road ? data.name : undefined;
  const area = pick(addr, ['neighbourhood', 'suburb', 'quarter', 'hamlet', 'residential', 'city_district']);
  const settlement = pick(addr, ['village', 'town', 'city', 'municipality']);
  const district = pick(addr, ['state_district', 'county', 'district']);
  const state = addr.state;
  const pin = addr.postcode;

  const uniq = (parts: (string | undefined)[]) =>
    parts.filter((p, i, all): p is string => Boolean(p) && all.indexOf(p) === i);

  const primaryParts = uniq([landmark, street]);
  const secondaryParts = uniq([area, settlement, district, state]).filter((p) => !primaryParts.includes(p));
  if (primaryParts.length === 0 && secondaryParts.length > 0) primaryParts.push(secondaryParts.shift()!);
  if (primaryParts.length === 0) return null;

  const primary = primaryParts.join(', ');
  const secondary = [secondaryParts.join(', '), pin].filter(Boolean).join(' - ');
  return { primary, secondary, fullName: secondary ? `${primary}, ${secondary}` : primary };
}

export async function reverseGeocode(lat: number, lng: number, lang: string): Promise<PlaceInfo | null> {
  // ~11 m grid so tiny GPS jitter reuses the same result.
  const key = `${lat.toFixed(4)},${lng.toFixed(4)},${lang}`;
  if (cache.has(key)) return cache.get(key)!;

  const wait = 1100 - (Date.now() - lastRequestAt);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequestAt = Date.now();

  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: String(lat),
    lon: String(lng),
    zoom: '18',
    addressdetails: '1',
    'accept-language': lang === 'en' ? 'en' : `${lang},en`,
  });
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Reverse geocoding failed (${res.status})`);

  const data: NominatimResponse = await res.json();
  const place = data.error ? null : buildPlace(data);
  cache.set(key, place);
  return place;
}
