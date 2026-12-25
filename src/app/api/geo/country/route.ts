import { NextResponse, type NextRequest } from "next/server";
import { parseDetectedCountry } from "@/lib/regional/countries";

/* Country detection for registration preselection.
   - Only the deployment platform's own geo header is read, server-side, and
     only when actually running on Vercel (VERCEL=1) — off-platform the
     header could be spoofed by a client, so it is ignored there.
   - The visitor's IP is never read, stored, logged, or returned; internal
     headers are never exposed. Response is just a country code + source.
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
  let detected: string | null = null;
  if (settings.detection_enabled && process.env.VERCEL === "1") {
    detected = parseDetectedCountry(req.headers.get("x-vercel-ip-country"));
  }
  if (detected) {
    return NextResponse.json({ country: detected, source: "ip_detected" },
      { headers: { "Cache-Control": "no-store" } });
  }
  const fb = parseDetectedCountry(settings.fallback_country);
  return NextResponse.json(
    fb ? { country: fb, source: "fallback" } : { country: null, source: null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
