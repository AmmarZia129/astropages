import { countryByCode, isValidCountryCode, parseDetectedCountry } from "./countries";
import { seasonalExperience, type Occasion } from "./seasonal";

/* Automatic location detection — pure logic (no browser/server APIs) so it
   is unit-testable. Privacy rules baked in:
   - GPS coordinates are rounded to 3 decimals (~100 m) before storage.
   - GPS is only ever requested after an explicit user click (consent card);
     nothing here triggers a browser permission prompt.
   - IP location is approximate city-level data from the deployment
     platform's geo headers, read server-side only. Raw IPs are never
     read, stored, logged, or returned.
   - A GPS record is never overwritten by less-accurate IP data unless the
     GPS record is older than 30 days.
   Reverse geocoding: no external (paid or free) service is called. Country
   naming for GPS comes from a bundled nearest-centroid lookup below; when
   that is inconclusive (e.g. mid-ocean) the IP-detected country names the
   record instead. Region/city are only known for IP detection. */

export type DetectionMethod = "gps" | "ip";
export type ConsentChoice = "gps" | "approximate" | "dismissed";

export interface VisitorLocation {
  visitor_id: string;
  user_id: string | null;
  country_code: string | null;
  country_name: string | null;
  region: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  detection_method: DetectionMethod;
  created_at: string;
  updated_at: string;
}

export const GPS_FRESH_MS = 30 * 24 * 60 * 60 * 1000;
export const REFRESH_MS = 24 * 60 * 60 * 1000;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isValidVisitorId = (v: unknown): v is string =>
  typeof v === "string" && UUID_RE.test(v);

export const roundCoord = (n: number): number => Math.round(n * 1000) / 1000;

export function isValidCoords(lat: unknown, lng: unknown): lat is number {
  return typeof lat === "number" && typeof lng === "number"
    && Number.isFinite(lat) && Number.isFinite(lng)
    && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
    && !(lat === 0 && lng === 0); // null island = broken fix, not a place
}

export interface LocationInput {
  visitor_id: string;
  method: DetectionMethod;
  latitude?: number | null;
  longitude?: number | null;
}
/** Validate a client location submission. IP submissions carry no location
    fields at all — the server derives them from platform headers, so any
    client-supplied country/coords for method "ip" are ignored upstream. */
export function validateLocationInput(body: unknown):
  | { ok: true; value: LocationInput }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Request body must be JSON." };
  const b = body as Record<string, unknown>;
  if (!isValidVisitorId(b.visitor_id)) return { ok: false, error: "Invalid visitor id." };
  if (b.method !== "gps" && b.method !== "ip") return { ok: false, error: "Invalid detection method." };
  if (b.method === "gps") {
    if (!isValidCoords(b.latitude, b.longitude))
      return { ok: false, error: "Invalid GPS coordinates." };
    return { ok: true, value: {
      visitor_id: b.visitor_id, method: "gps",
      latitude: roundCoord(b.latitude as number),
      longitude: roundCoord(b.longitude as number),
    } };
  }
  return { ok: true, value: { visitor_id: b.visitor_id, method: "ip" } };
}

/* Parse Vercel geo headers. Server-side only, and only when actually on
   Vercel — off-platform these headers could be spoofed by a client.
   City arrives URL-encoded. Coordinates are approximate (city-level). */
export interface IpGeo {
  country: string | null; region: string | null; city: string | null;
  latitude: number | null; longitude: number | null;
}
export function parseIpGeoHeaders(
  get: (name: string) => string | null, onVercel: boolean,
): IpGeo {
  const empty: IpGeo = { country: null, region: null, city: null, latitude: null, longitude: null };
  if (!onVercel) return empty;
  const clean = (v: string | null, max = 80) => {
    if (!v) return null;
    let s = v;
    try { s = decodeURIComponent(v); } catch { /* keep raw */ }
    s = s.trim().slice(0, max);
    return s || null;
  };
  const num = (v: string | null) => {
    if (!v) return null;
    const n = Number(v);
    return Number.isFinite(n) ? roundCoord(n) : null;
  };
  const lat = num(get("x-vercel-ip-latitude"));
  const lng = num(get("x-vercel-ip-longitude"));
  const coordsOk = isValidCoords(lat, lng);
  return {
    country: parseDetectedCountry(get("x-vercel-ip-country")),
    region: clean(get("x-vercel-ip-country-region")),
    city: clean(get("x-vercel-ip-city")),
    latitude: coordsOk ? lat : null,
    longitude: coordsOk ? lng : null,
  };
}

/* Bundled country centroids (lat,lng) for offline GPS→country naming.
   Nearest centroid within range wins; this is approximate near borders and
   only names the seasonal experience — the saved user preference and the
   registration country selector remain authoritative and changeable. */
const CENTROIDS: Record<string, [number, number]> = {
  PK: [30.4, 69.3], IN: [21.1, 78.4], BD: [23.7, 90.4], LK: [7.9, 80.7],
  NP: [28.4, 84.1], AF: [33.9, 67.7], AE: [24.2, 54.3], SA: [24.6, 45.1],
  QA: [25.3, 51.2], KW: [29.3, 47.5], OM: [21.5, 55.9], BH: [26.0, 50.6],
  TR: [39.0, 35.2], IR: [32.4, 53.7], IQ: [33.2, 43.7], EG: [26.8, 30.8],
  NG: [9.6, 7.5], KE: [0.5, 37.9], ZA: [-29.0, 24.7], GH: [7.9, -1.2],
  MA: [31.8, -6.0], DZ: [28.0, 1.7], TN: [33.9, 9.6], ET: [9.1, 40.5],
  US: [39.8, -98.6], CA: [56.1, -106.3], MX: [23.6, -102.6], BR: [-14.2, -51.9],
  AR: [-38.4, -63.6], CL: [-31.8, -70.7], CO: [4.6, -74.1], PE: [-9.2, -75.0],
  GB: [54.0, -2.5], IE: [53.4, -8.2], FR: [46.6, 2.5], DE: [51.2, 10.4],
  ES: [40.2, -3.6], PT: [39.6, -8.0], IT: [42.8, 12.8], NL: [52.2, 5.3],
  BE: [50.6, 4.6], CH: [46.8, 8.2], AT: [47.6, 14.1], PL: [51.9, 19.4],
  SE: [62.0, 15.0], NO: [64.5, 11.5], DK: [56.3, 9.5], FI: [63.2, 25.9],
  RU: [61.5, 105.3], UA: [48.4, 31.2], GR: [39.1, 21.8], RO: [45.9, 25.0],
  CN: [34.9, 104.2], JP: [36.2, 138.3], KR: [36.4, 127.9], ID: [-2.2, 118.0],
  MY: [4.2, 102.2], SG: [1.35, 103.8], TH: [15.9, 101.0], VN: [14.1, 108.3],
  PH: [12.9, 121.8], AU: [-25.3, 133.8], NZ: [-41.8, 172.8],
};
function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad, dLng = (bLng - aLng) * rad;
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/** Nearest bundled country centroid, or null when too far to be credible. */
export function nearestCountry(lat: number, lng: number, maxKm = 2500): string | null {
  if (!isValidCoords(lat, lng)) return null;
  let best: string | null = null, bestKm = Infinity;
  for (const [code, [cLat, cLng]] of Object.entries(CENTROIDS)) {
    const km = haversineKm(lat, lng, cLat, cLng);
    if (km < bestKm) { bestKm = km; best = code; }
  }
  return bestKm <= maxKm ? best : null;
}

/* Consent card shows once: only when no choice is stored. Any choice —
   including dismiss — is remembered, so prompts never repeat. */
export interface ConsentState { choice: ConsentChoice; at: string }
export function parseConsent(raw: string | null): ConsentState | null {
  if (!raw) return null;
  try {
    const j = JSON.parse(raw);
    if (j && ["gps", "approximate", "dismissed"].includes(j.choice))
      return { choice: j.choice, at: typeof j.at === "string" ? j.at : "" };
  } catch { /* corrupted storage = no consent recorded */ }
  return null;
}
export const shouldShowConsent = (c: ConsentState | null): boolean => c === null;

/* Refresh at most daily, or immediately when the detected country changed. */
export function shouldRefresh(
  last: { at: string; country: string | null } | null,
  now: Date, detectedCountry?: string | null,
): boolean {
  if (!last) return true;
  if (detectedCountry && last.country && detectedCountry !== last.country) return true;
  const t = Date.parse(last.at);
  return !Number.isFinite(t) || now.getTime() - t >= REFRESH_MS;
}

/* Decide whether an incoming detection replaces the stored record.
   GPS always wins; IP never overwrites a GPS record younger than 30 days
   (linking user_id is handled separately and always allowed). */
export function shouldStoreLocation(
  existing: Pick<VisitorLocation, "detection_method" | "updated_at"> | null,
  incoming: DetectionMethod, now: Date,
): boolean {
  if (!existing) return true;
  if (incoming === "gps") return true;
  if (existing.detection_method === "ip") return true;
  const t = Date.parse(existing.updated_at);
  return !Number.isFinite(t) || now.getTime() - t >= GPS_FRESH_MS;
}

export const countryNameFor = (code: string | null): string | null =>
  isValidCountryCode(code) ? countryByCode(code)!.name : null;

/* ---- Admin aggregate shaping (counts only, never individual coords) ---- */
export interface LocationAnalytics {
  total: number;
  by_country: { country_code: string; country_name: string; visitors: number }[];
  by_region: { country_code: string; region: string; visitors: number }[];
  by_city: { country_code: string; city: string; visitors: number }[];
  by_method: { gps: number; ip: number };
  recent_countries: { country_code: string; country_name: string; last_seen: string }[];
}
export function shapeLocationAnalytics(raw: unknown): LocationAnalytics {
  const r = (raw ?? {}) as Partial<LocationAnalytics>;
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? v as T[] : []);
  return {
    total: Number(r.total) || 0,
    by_country: arr(r.by_country),
    by_region: arr(r.by_region),
    by_city: arr(r.by_city),
    by_method: { gps: Number(r.by_method?.gps) || 0, ip: Number(r.by_method?.ip) || 0 },
    recent_countries: arr(r.recent_countries),
  };
}
/** Current seasonal experience per detected country, weighted by visitors. */
export function seasonalActivity(
  byCountry: LocationAnalytics["by_country"], date: Date,
  occasions?: Occasion[],
): { country_code: string; country_name: string; visitors: number;
     season: string; greeting: string; emoji: string }[] {
  return byCountry
    .filter((c) => isValidCountryCode(c.country_code))
    .map((c) => {
      const exp = seasonalExperience(c.country_code, date, occasions);
      return {
        country_code: c.country_code,
        country_name: c.country_name || countryNameFor(c.country_code) || c.country_code,
        visitors: Number(c.visitors) || 0,
        season: exp.seasonLabel, greeting: exp.greeting, emoji: exp.emoji,
      };
    })
    .sort((a, b) => b.visitors - a.visitors);
}
