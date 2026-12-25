import {NextResponse} from "next/server";
import {z} from "zod";
import {serverClient, supabaseConfigured} from "@/lib/supabase/server";
import {canUseTemplate, isProActive, makeSnapshot, safeUrl, validateSlug} from "@/lib/utilities/logic";
import type {PortfolioData} from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// --- Basic in-memory rate limiter (per IP). Resets on cold start; good
// enough as a first line of defence on a single-instance/serverless deploy.
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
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

const urlField = z.string().max(500).refine(safeUrl, "Enter a valid http(s) URL");

const portfolioSchema = z.object({
  name: z.string().min(1).max(80),
  title: z.string().max(100).default(""),
  intro: z.string().max(240).default(""),
  about: z.string().max(3000).default(""),
  photo: z.string().max(2000).default(""),
  email: z.string().email().or(z.literal("")).default(""),
  location: z.string().max(80).default(""),
  skills: z.array(z.string().max(60)).max(50).default([]),
  education: z.array(z.object({
    id: z.string().max(60),
    institution: z.string().max(160),
    degree: z.string().max(160),
    start: z.string().max(40),
    end: z.string().max(40),
    description: z.string().max(1000),
  })).max(20).default([]),
  experience: z.array(z.object({
    id: z.string().max(60),
    title: z.string().max(160),
    company: z.string().max(160),
    start: z.string().max(40),
    end: z.string().max(40),
    description: z.string().max(1000),
  })).max(20).default([]),
  projects: z.array(z.object({
    id: z.string().max(60),
    title: z.string().min(1).max(100),
    description: z.string().max(1000),
    image: z.string().max(2000),
    technologies: z.array(z.string().max(60)).max(20),
    url: urlField,
    repo: urlField,
  })).max(50).default([]),
  socials: z.object({
    github: urlField.default(""),
    linkedin: urlField.default(""),
    website: urlField.default(""),
    twitter: urlField.default(""),
  }).default({github: "", linkedin: "", website: "", twitter: ""}),
  template: z.enum(["astro-minimal","developer-terminal","bento-grid","creative-studio","cyber-neon","corporate-executive","glass-studio","editorial-magazine","student-launch","photography-gallery","freelancer-pro","cosmic-motion","cyber","minimal","bento","executive"]),
  appearance: z.object({
    accent: z.string().max(32),
    background: z.string().max(32),
    font: z.enum(["modern", "editorial", "technical", "elegant"]),
    radius: z.number().min(0).max(64),
    sections: z.array(z.string().max(40)).max(20),
    hidden: z.array(z.string().max(40)).max(20),
    secondary: z.string().max(32).optional(),
    bgGradient: z.string().max(40).optional(),
    fontSize: z.number().min(12).max(24).optional(),
    mode: z.enum(["light","dark","system","template-default"]).optional(),
    heroLayout: z.enum(["split","centered","minimal"]).optional(),
    projectLayout: z.enum(["grid","list","masonry"]).optional(),
    animations: z.boolean().optional(),
  }),
  availability: z.string().max(120).optional(),
  slug: z.string().refine((s) => validateSlug(s).ok, (s) => ({
    message: validateSlug(s).error ?? "Invalid slug",
  })),
  published: z.boolean().default(false),
  updatedAt: z.string().max(64).default(() => new Date().toISOString()),
  publishedAt: z.string().max(64).nullable().default(null),
});

// Accept either {data: PortfolioData} or the PortfolioData object itself.
const bodySchema = z.union([
  z.object({data: portfolioSchema}),
  portfolioSchema,
]);

function error(message: string, status: number) {
  return NextResponse.json({error: message}, {status});
}

export async function POST(req: Request) {
  if (!supabaseConfigured) {
    return error("Publishing via the API is unavailable in demo mode. Configure Supabase to enable it.", 503);
  }
  if (rateLimited(clientIp(req))) {
    return error("Too many publish requests. Wait a minute and try again.", 429);
  }

  const sb = await serverClient();
  if (!sb) return error("Supabase is not configured.", 503);

  const {data: {user}, error: authError} = await sb.auth.getUser();
  if (authError || !user) return error("Sign in to publish.", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return error("Request body must be JSON.", 400);
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {error: "Invalid portfolio data.", issues: parsed.error.issues.map((i) => ({path: i.path.join("."), message: i.message}))},
      {status: 400},
    );
  }
  const data = ("data" in parsed.data ? parsed.data.data : parsed.data) as PortfolioData;

  // Server-side entitlement check: never trust the client's plan claim.
  const {data: profile, error: profileError} = await sb
    .from("profiles")
    .select("plan, role, status, pro_expires_at")
    .eq("id", user.id)
    .single();
  if (profileError || !profile) return error("Profile not found. Sign in again.", 403);
  if (profile.status === "suspended") return error("This account is suspended.", 403);

  const effectivePlan = isProActive(profile.plan, profile.pro_expires_at) ? "pro" : "free";
  if (!canUseTemplate(effectivePlan, data.template)) {
    return error("That template requires an active Pro plan.", 403);
  }

  const {data: existing, error: slugError} = await sb
    .from("published_portfolios")
    .select("user_id")
    .eq("slug", data.slug)
    .maybeSingle();
  if (slugError) return error(slugError.message, 500);
  if (existing && existing.user_id !== user.id) {
    return error("That slug is already taken.", 409);
  }

  let snapshot;
  try {
    snapshot = makeSnapshot(data);
  } catch (e) {
    return error(e instanceof Error ? e.message : "Invalid slug.", 400);
  }

  const {error: publishError} = await sb.from("published_portfolios").upsert(
    {user_id: user.id, slug: snapshot.slug, snapshot: snapshot.data, published_at: snapshot.publishedAt},
    {onConflict: "user_id"},
  );
  if (publishError) {
    // Unique slug races land here.
    const status = publishError.code === "23505" ? 409 : 500;
    return error(status === 409 ? "That slug is already taken." : publishError.message, status);
  }

  // Keep the draft row in step with the published state.
  const {error: draftError} = await sb.from("portfolios").upsert(
    {
      user_id: user.id,
      slug: snapshot.slug,
      template: snapshot.data.template,
      content: snapshot.data,
      published: true,
      updated_at: new Date().toISOString(),
    },
    {onConflict: "user_id"},
  );
  if (draftError) return error(`Published, but saving the draft failed: ${draftError.message}`, 500);

  return NextResponse.json({
    ok: true,
    slug: snapshot.slug,
    publishedAt: snapshot.publishedAt,
    url: `/p/${snapshot.slug}`,
  });
}
