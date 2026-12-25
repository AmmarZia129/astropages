"use client";
import { browserClient, supabaseConfigured } from "@/lib/supabase/client";
import { mergeOccasions, type Occasion } from "./seasonal";
import { shapeLocationAnalytics, type LocationAnalytics } from "./location";

/* Regional data layer. Production: regional_occasions rows (admin overrides)
   from Supabase + /api/geo/country for detection. Demo mode: overrides in
   localStorage, detection honestly unavailable (no platform geo header). */
export const demoMode = !supabaseConfigured;
const DEMO_KEY = "astropages:regional-occasions";

/* Occasion config is cached briefly so the global effects layer does not
   hit the DB on every navigation; admin edits invalidate the cache and
   propagate within the TTL without a redeploy. */
let occasionsCache: { at: number; value: Occasion[] } | null = null;
let occasionsInflight: Promise<Occasion[]> | null = null;
const OCCASIONS_TTL_MS = 5 * 60 * 1000;
export function invalidateOccasionsCache(): void { occasionsCache = null; }

export async function fetchOccasions(): Promise<Occasion[]> {
  if (occasionsCache && Date.now() - occasionsCache.at < OCCASIONS_TTL_MS)
    return occasionsCache.value;
  if (occasionsInflight) return occasionsInflight;
  occasionsInflight = (async () => {
    const value = await fetchOccasionsUncached();
    occasionsCache = { at: Date.now(), value };
    return value;
  })().finally(() => { occasionsInflight = null; });
  return occasionsInflight;
}
async function fetchOccasionsUncached(): Promise<Occasion[]> {
  if (demoMode) {
    try {
      const raw = localStorage.getItem(DEMO_KEY);
      return mergeOccasions(raw ? JSON.parse(raw) : []);
    } catch { return mergeOccasions([]); }
  }
  const sb = browserClient();
  if (!sb) return mergeOccasions([]);
  const { data, error } = await sb.from("regional_occasions").select("*");
  if (error) return mergeOccasions([]); // migration not run yet: built-ins only
  return mergeOccasions((data ?? []) as Partial<Occasion>[]);
}

export interface DetectedCountry {
  code: string | null; source: "ip_detected" | "fallback" | null;
  region?: string | null; city?: string | null;
}
export async function fetchDetectedCountry(): Promise<DetectedCountry> {
  try {
    const r = await fetch("/api/geo/country", { cache: "no-store" });
    if (!r.ok) return { code: null, source: null };
    const j = await r.json();
    return { code: j.country ?? null, source: j.source ?? null, region: j.region ?? null, city: j.city ?? null };
  } catch { return { code: null, source: null }; }
}

/* ---- Admin (Regional Management) ---- */
export interface CountryCount { country_code: string; country_name: string; users: number }
export async function fetchCountryDistribution(): Promise<CountryCount[]> {
  if (demoMode) {
    // Fictional demo distribution, labelled as demo in the UI.
    return [
      { country_code: "PK", country_name: "Pakistan", users: 3 },
      { country_code: "US", country_name: "United States", users: 2 },
      { country_code: "GB", country_name: "United Kingdom", users: 1 },
      { country_code: "DE", country_name: "Germany", users: 1 },
      { country_code: "", country_name: "Not set", users: 1 },
    ];
  }
  const sb = browserClient();
  if (!sb) throw new Error("Supabase is not configured.");
  const { data, error } = await sb.rpc("admin_country_distribution");
  if (error) throw new Error(error.message);
  return (data ?? []) as CountryCount[];
}

export async function adminSaveOccasion(o: Partial<Occasion> & { id: string }): Promise<void> {
  if (demoMode) {
    let rows: Partial<Occasion>[] = [];
    try { rows = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "[]"); } catch { rows = []; }
    rows = [...rows.filter((r) => r.id !== o.id), o];
    localStorage.setItem(DEMO_KEY, JSON.stringify(rows));
    invalidateOccasionsCache();
    return;
  }
  const sb = browserClient();
  if (!sb) throw new Error("Supabase is not configured.");
  const { error } = await sb.rpc("admin_upsert_occasion", { p_occasion: o });
  if (error) throw new Error(error.message);
  invalidateOccasionsCache();
}
export async function adminDeleteOccasion(id: string): Promise<void> {
  if (demoMode) {
    let rows: Partial<Occasion>[] = [];
    try { rows = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "[]"); } catch { rows = []; }
    localStorage.setItem(DEMO_KEY, JSON.stringify(rows.filter((r) => r.id !== id)));
    invalidateOccasionsCache();
    return;
  }
  const sb = browserClient();
  if (!sb) throw new Error("Supabase is not configured.");
  const { error } = await sb.rpc("admin_delete_occasion", { p_id: id });
  if (error) throw new Error(error.message);
  invalidateOccasionsCache();
}

/* Location analytics: aggregates only (counts by country/region/city,
   GPS vs IP, recent countries). Individual coordinates never leave the DB. */
export async function fetchLocationAnalytics(): Promise<LocationAnalytics> {
  if (demoMode) {
    // Fictional demo aggregates, labelled as demo in the UI.
    return shapeLocationAnalytics({
      total: 8,
      by_country: [
        { country_code: "PK", country_name: "Pakistan", visitors: 4 },
        { country_code: "US", country_name: "United States", visitors: 2 },
        { country_code: "AU", country_name: "Australia", visitors: 1 },
        { country_code: "GB", country_name: "United Kingdom", visitors: 1 },
      ],
      by_region: [{ country_code: "PK", region: "Punjab", visitors: 3 }],
      by_city: [{ country_code: "PK", city: "Lahore", visitors: 2 }],
      by_method: { gps: 3, ip: 5 },
      recent_countries: [
        { country_code: "PK", country_name: "Pakistan", last_seen: new Date().toISOString() },
      ],
    });
  }
  const sb = browserClient();
  if (!sb) throw new Error("Supabase is not configured.");
  const { data, error } = await sb.rpc("admin_location_analytics");
  if (error) throw new Error(error.message);
  return shapeLocationAnalytics(data);
}
