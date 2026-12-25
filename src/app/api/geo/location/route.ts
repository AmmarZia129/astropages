import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { serverClient } from "@/lib/supabase/server";
import {
  countryNameFor, isValidVisitorId, nearestCountry, parseIpGeoHeaders,
  shouldStoreLocation, validateLocationInput, type VisitorLocation,
} from "@/lib/regional/location";

/* Visitor location storage — server-controlled writes only.
   - POST {visitor_id, method:"gps", latitude, longitude}: coordinates the
     visitor explicitly consented to share; rounded to ~100 m; country named
     by offline nearest-centroid lookup, falling back to the IP country.
   - POST {visitor_id, method:"ip"}: location derived HERE from platform
     geo headers; client-supplied location fields are ignored (anti-spoof).
   - POST {visitor_id, action:"link"}: attach the anonymous record to the
     signed-in account (login/registration). Auth is verified server-side.
   - GET ?visitor_id=…: own summary (no coordinates returned).
   - DELETE {visitor_id}: delete own record; the random visitor UUID, known
     only to that browser, is the ownership proof. Signed-in users also
     delete any row linked to their account.
   Raw IPs are never read, stored, or logged. A GPS record is never
   overwritten by IP data younger than 30 days. Failure never blocks
   browsing — clients treat every error here as "no personalization". */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const hits = new Map<string, number[]>();
function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > 10;
}

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

async function currentUserId(): Promise<string | null> {
  try {
    const sb = await serverClient();
    if (!sb) return null;
    const { data: { user } } = await sb.auth.getUser();
    return user?.id ?? null;
  } catch { return null; }
}

const err = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
const ok = (body: object) =>
  NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });

export async function POST(req: NextRequest) {
  let body: any;
  try { body = await req.json(); } catch { return err("Request body must be JSON.", 400); }
  if (!isValidVisitorId(body?.visitor_id)) return err("Invalid visitor id.", 400);
  if (rateLimited(body.visitor_id)) return err("Too many location updates. Try again later.", 429);
  if (body.action !== "link") {
    const check = validateLocationInput(body);
    if (!check.ok) return err(check.error, 400);
  }
  const db = serviceClient();
  if (!db) return err("Location storage is not configured on this deployment.", 503);
  const userId = await currentUserId();
  const now = new Date();

  const { data: existing } = await db.from("visitor_locations")
    .select("*").eq("visitor_id", body.visitor_id).maybeSingle();
  const prev = existing as VisitorLocation | null;

  if (body.action === "link") {
    if (!userId) return err("Sign in to link location.", 401);
    if (!prev) return ok({ stored: false, linked: false });
    if (prev.user_id !== userId) {
      const { error } = await db.from("visitor_locations")
        .update({ user_id: userId, updated_at: now.toISOString() })
        .eq("visitor_id", body.visitor_id);
      if (error) return err("Could not link location.", 500);
    }
    return ok({ stored: true, linked: true, country: prev.country_code, method: prev.detection_method });
  }

  const parsed = validateLocationInput(body);
  if (!parsed.ok) return err(parsed.error, 400);
  const input = parsed.value;
  const ipGeo = parseIpGeoHeaders((n) => req.headers.get(n), process.env.VERCEL === "1");

  let row: Omit<VisitorLocation, "created_at">;
  if (input.method === "gps") {
    const code = nearestCountry(input.latitude!, input.longitude!) ?? ipGeo.country;
    row = {
      visitor_id: input.visitor_id,
      user_id: userId ?? prev?.user_id ?? null,
      country_code: code, country_name: countryNameFor(code),
      // No external reverse geocoder: region/city stay unknown for GPS,
      // unless the IP city is in the same country (approximate, labelled ip).
      region: code && code === ipGeo.country ? ipGeo.region : null,
      city: code && code === ipGeo.country ? ipGeo.city : null,
      latitude: input.latitude!, longitude: input.longitude!,
      detection_method: "gps", updated_at: now.toISOString(),
    };
  } else {
    if (!ipGeo.country && ipGeo.latitude === null)
      return ok({ stored: false, reason: "unavailable" }); // detection failed: no-op, never block
    row = {
      visitor_id: input.visitor_id,
      user_id: userId ?? prev?.user_id ?? null,
      country_code: ipGeo.country, country_name: countryNameFor(ipGeo.country),
      region: ipGeo.region, city: ipGeo.city,
      latitude: ipGeo.latitude, longitude: ipGeo.longitude,
      detection_method: "ip", updated_at: now.toISOString(),
    };
  }

  if (!shouldStoreLocation(prev, input.method, now)) {
    // Keep the more accurate GPS record; still link the account if needed.
    if (userId && prev && prev.user_id !== userId) {
      await db.from("visitor_locations").update({ user_id: userId })
        .eq("visitor_id", input.visitor_id);
    }
    return ok({ stored: false, kept: prev?.detection_method,
      country: prev?.country_code ?? null, method: prev?.detection_method ?? null });
  }

  const { error } = await db.from("visitor_locations")
    .upsert({ ...row, created_at: prev?.created_at ?? now.toISOString() },
      { onConflict: "visitor_id" });
  if (error) return err("Could not store location.", 500);
  return ok({ stored: true, country: row.country_code, method: row.detection_method });
}

export async function GET(req: NextRequest) {
  const visitorId = req.nextUrl.searchParams.get("visitor_id");
  if (!isValidVisitorId(visitorId)) return err("Invalid visitor id.", 400);
  const db = serviceClient();
  if (!db) return err("Location storage is not configured on this deployment.", 503);
  const { data } = await db.from("visitor_locations")
    .select("country_code,country_name,region,city,detection_method,updated_at")
    .eq("visitor_id", visitorId).maybeSingle();
  return ok({ location: data ?? null }); // summary only — coordinates never returned
}

export async function DELETE(req: NextRequest) {
  let body: any;
  try { body = await req.json(); } catch { return err("Request body must be JSON.", 400); }
  if (!isValidVisitorId(body?.visitor_id)) return err("Invalid visitor id.", 400);
  if (rateLimited(body.visitor_id)) return err("Too many requests. Try again later.", 429);
  const db = serviceClient();
  if (!db) return err("Location storage is not configured on this deployment.", 503);
  const userId = await currentUserId();
  const { error } = await db.from("visitor_locations").delete()
    .eq("visitor_id", body.visitor_id);
  if (error) return err("Could not delete location data.", 500);
  if (userId) {
    await db.from("visitor_locations").delete().eq("user_id", userId);
  }
  return ok({ deleted: true });
}
