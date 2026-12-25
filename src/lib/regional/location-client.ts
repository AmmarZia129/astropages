"use client";
import {
  parseConsent, shouldRefresh, type ConsentChoice, type ConsentState,
  type DetectionMethod,
} from "./location";

/* Browser side of automatic location detection. Everything is best-effort:
   failures resolve to null/false and never block browsing. The GPS prompt
   is only ever triggered from requestGpsLocation(), which is only called
   from the consent card's explicit "Allow location" click. */
const VISITOR_KEY = "astropages:visitor-id";
const CONSENT_KEY = "astropages:location-consent";
const LAST_KEY = "astropages:location-last";

export interface LastLocation { country: string | null; method: DetectionMethod; at: string }

export function getVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID(); // storage blocked: ephemeral id, still works
  }
}

export const readConsent = (): ConsentState | null => {
  try { return parseConsent(localStorage.getItem(CONSENT_KEY)); } catch { return null; }
};
export function writeConsent(choice: ConsentChoice): void {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice, at: new Date().toISOString() }));
  } catch { /* private mode: choice lasts for this page only */ }
}
export function readLastLocation(): LastLocation | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    if (!raw) return null;
    const j = JSON.parse(raw);
    return j && typeof j.at === "string" ? j as LastLocation : null;
  } catch { return null; }
}
function writeLastLocation(country: string | null, method: DetectionMethod): void {
  try {
    localStorage.setItem(LAST_KEY,
      JSON.stringify({ country, method, at: new Date().toISOString() }));
  } catch { /* ignore */ }
}
/** Country from the last stored detection (GPS beats IP), for preselection. */
export const storedDetectedCountry = (): string | null => readLastLocation()?.country ?? null;

async function post(body: object): Promise<any | null> {
  try {
    const r = await fetch("/api/geo/location", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body), cache: "no-store",
    });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

export async function storeIpLocation(): Promise<LastLocation | null> {
  const j = await post({ visitor_id: getVisitorId(), method: "ip" });
  if (!j || (!j.stored && !j.kept)) return null;
  const last = { country: j.country ?? null, method: (j.method ?? "ip") as DetectionMethod,
    at: new Date().toISOString() };
  writeLastLocation(last.country, last.method);
  return last;
}

export async function storeGpsLocation(latitude: number, longitude: number):
  Promise<LastLocation | null> {
  const j = await post({ visitor_id: getVisitorId(), method: "gps", latitude, longitude });
  if (!j?.stored) return null;
  const last = { country: j.country ?? null, method: "gps" as DetectionMethod,
    at: new Date().toISOString() };
  writeLastLocation(last.country, last.method);
  return last;
}

/** Ask the browser for GPS. Call ONLY from an explicit user click.
    Low accuracy is plenty for country-level personalization. */
export function requestGpsLocation(): Promise<{ latitude: number; longitude: number } | null> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => resolve(null), // denied / unavailable / timeout → IP fallback
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60 * 60 * 1000 },
    );
  });
}

/** True only if permission was already granted — refreshing then never
    shows a prompt. */
export async function gpsPermissionGranted(): Promise<boolean> {
  try {
    if (!navigator.permissions?.query) return false;
    const s = await navigator.permissions.query({ name: "geolocation" as PermissionName });
    return s.state === "granted";
  } catch { return false; }
}

/** Daily refresh for returning visitors who already consented. */
export async function refreshLocationIfDue(): Promise<void> {
  const consent = readConsent();
  if (!consent || consent.choice === "dismissed") return;
  if (!shouldRefresh(readLastLocation(), new Date())) return;
  if (consent.choice === "gps" && await gpsPermissionGranted()) {
    const fix = await requestGpsLocation();
    if (fix && await storeGpsLocation(fix.latitude, fix.longitude)) return;
  }
  await storeIpLocation();
}

/** Attach the anonymous record to the signed-in account. */
export async function linkLocationToAccount(): Promise<void> {
  await post({ visitor_id: getVisitorId(), action: "link" });
}

export async function fetchStoredLocation(): Promise<{
  country_code: string | null; country_name: string | null; region: string | null;
  city: string | null; detection_method: DetectionMethod; updated_at: string;
} | null> {
  try {
    const r = await fetch(`/api/geo/location?visitor_id=${getVisitorId()}`, { cache: "no-store" });
    if (!r.ok) return null;
    return (await r.json()).location ?? null;
  } catch { return null; }
}

export async function deleteStoredLocation(): Promise<boolean> {
  try {
    const r = await fetch("/api/geo/location", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitor_id: getVisitorId() }), cache: "no-store",
    });
    if (r.ok) {
      try { localStorage.removeItem(LAST_KEY); } catch { /* ignore */ }
    }
    return r.ok;
  } catch { return false; }
}
