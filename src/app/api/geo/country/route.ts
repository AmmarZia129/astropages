import { NextResponse, type NextRequest } from "next/server";
import { parseDetectedCountry } from "@/lib/regional/countries";
import { parseIpGeoHeaders } from "@/lib/regional/location";

/* Approximate IP location for registration preselection + seasonal greeting.
   - Only the deployment platform's own geo headers are read, server-side,
     and only when actually running on Vercel (VERCEL=1) — off-platform the
     headers could be spoofed by a client, so they are ignored there.
   - The visitor's IP is never read, stored, logged, or returned. Region,
     city and coordinates are the platform's approximate city-level values.
   - Admins can disable detection / set a fallback in platform_settings
     (key "regional"); those values are world-readable non-sensitive config. */
export const dynamic = "force-dynamic";

async function regionalSettings(): Promise<{ detection_enabled: boolean; fallback_country: string }> {
  const fallback = { detection_enabled: true, fallback_country: "" };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return fallback;
  try {
    const r = await fetch(
      `${url}/rest/v1/platform_settings?key=eq.regional&select=value`,
      { headers: { apikey: anon, Authorization: `Bearer ${anon}` }, cache: "no-store" },
    );
    if (!r.ok) return fallback;
    const rows = await r.json();
    const v = rows?.[0]?.value ?? {};
    return {
      detection_enabled: v.detection_enabled !== false,
      fallback_country: typeof v.fallback_country === "string" ? v.fallback_country : "",
    };
  } catch { return fallback; }
}

export async function GET(req: NextRequest) {
  const settings = await regionalSettings();
  const geo = settings.detection_enabled
    ? parseIpGeoHeaders((n) => req.headers.get(n), process.env.VERCEL === "1")
    : { country: null, region: null, city: null, latitude: null, longitude: null };
  if (geo.country) {
    return NextResponse.json(
      { country: geo.country, source: "ip_detected", region: geo.region,
        city: geo.city, latitude: geo.latitude, longitude: geo.longitude },
      { headers: { "Cache-Control": "no-store" } });
  }
  const fb = parseDetectedCountry(settings.fallback_country);
  return NextResponse.json(
    fb ? { country: fb, source: "fallback", region: null, city: null, latitude: null, longitude: null }
       : { country: null, source: null, region: null, city: null, latitude: null, longitude: null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
