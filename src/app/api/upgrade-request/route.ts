import {NextResponse} from "next/server";
import {serverClient, supabaseConfigured} from "@/lib/supabase/server";
import {upgradeSchema} from "@/lib/validation/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// --- Basic in-memory rate limiter (per IP). Resets on cold start.
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_REQUESTS;
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

function error(message: string, status: number) {
  return NextResponse.json({error: message}, {status});
}

export async function POST(req: Request) {
  if (!supabaseConfigured) {
    return error("Upgrade requests via the API are unavailable in demo mode. Configure Supabase to enable them.", 503);
  }
  if (rateLimited(clientIp(req))) {
    return error("Too many requests. Wait a minute and try again.", 429);
  }

  const sb = await serverClient();
  if (!sb) return error("Supabase is not configured.", 503);

  const {data: {user}, error: authError} = await sb.auth.getUser();
  if (authError || !user) return error("Sign in to request an upgrade.", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return error("Request body must be JSON.", 400);
  }
  const parsed = upgradeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {error: "Invalid upgrade request.", issues: parsed.error.issues.map((i) => ({path: i.path.join("."), message: i.message}))},
      {status: 400},
    );
  }

  const {data: profile, error: profileError} = await sb
    .from("profiles")
    .select("plan, status, pro_expires_at")
    .eq("id", user.id)
    .single();
  if (profileError || !profile) return error("Profile not found. Sign in again.", 403);
  if (profile.status === "suspended") return error("This account is suspended.", 403);
  if (profile.plan === "pro" && (!profile.pro_expires_at || new Date(profile.pro_expires_at) > new Date())) {
    return error("Pro is already active on this account.", 409);
  }

  const {data: pending, error: pendingError} = await sb
    .from("upgrade_requests")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "pending")
    .limit(1)
    .maybeSingle();
  if (pendingError) return error(pendingError.message, 500);
  if (pending) return error("You already have a pending upgrade request.", 409);

  const {data: request, error: insertError} = await sb
    .from("upgrade_requests")
    .insert({user_id: user.id, method: parsed.data.method, note: parsed.data.note ?? ""})
    .select()
    .single();
  if (insertError) return error(insertError.message, 500);

  return NextResponse.json({ok: true, request}, {status: 201});
}
