"use client";
import { browserClient, supabaseConfigured } from "@/lib/supabase/client";
import { normalizePortfolio, uid, type PortfolioData } from "@/types";
import {
  aggregateAnalytics, deviceCategory, referrerLabel, validateContact,
  type AnalyticsEvent, type AnalyticsEventType, type AnalyticsSummary, type ContactInput,
} from "@/lib/utilities/logic";

/* User-features data layer: contact inbox, version history, résumés,
   analytics. Production = Supabase tables/RPCs from migration 0005 with
   owner-only RLS. Demo mode = clearly-labelled localStorage data so every
   screen is explorable without Supabase; it never touches real data. */

export const demoMode = !supabaseConfigured;
const sb = () => { const c = browserClient(); if (!c) throw new Error("Supabase is not configured."); return c; };
async function rpc<T = any>(fn: string, args?: Record<string, any>): Promise<T> {
  const { data, error } = await sb().rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}
const read = <T,>(k: string, f: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch { return f; } };
const write = (k: string, v: any) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* ---------------- Contact inbox ---------------- */
export interface ContactMessage {
  id: string; slug: string; sender_name: string; sender_email: string;
  subject: string; message: string; status: "unread" | "read" | "archived"; created_at: string;
}
const MSG_KEY = "astropages:demo-messages";
function demoMessages(): ContactMessage[] {
  const existing = read<ContactMessage[] | null>(MSG_KEY, null);
  if (existing) return existing;
  const seed: ContactMessage[] = [
    { id: "demo-m1", slug: "alex-carter", sender_name: "Maya Rahman", sender_email: "maya@example.com",
      subject: "Internship opportunity", status: "unread",
      message: "Hi Alex, I saw your cybersecurity study platform and would love to talk about a summer internship with our team.",
      created_at: new Date(Date.now() - 36e5).toISOString() },
    { id: "demo-m2", slug: "alex-carter", sender_name: "Daniel Osei", sender_email: "daniel@example.com",
      subject: "Question about Network Visualizer", status: "read",
      message: "Great project! Which libraries did you use for the packet animation, and is the code public?",
      created_at: new Date(Date.now() - 864e5).toISOString() },
  ];
  write(MSG_KEY, seed);
  return seed;
}
export async function submitContactMessage(slug: string, input: ContactInput): Promise<void> {
  const err = validateContact(input);
  if (err) throw new Error(err);
  if (demoMode) {
    const all = demoMessages();
    const hourAgo = Date.now() - 36e5;
    if (all.filter(m => m.sender_email === input.email.toLowerCase() && +new Date(m.created_at) > hourAgo).length >= 5)
      throw new Error("Too many messages from this email. Try again later.");
    all.unshift({ id: "demo-m" + Date.now(), slug, sender_name: input.name.trim(),
      sender_email: input.email.trim().toLowerCase(), subject: input.subject.trim(),
      message: input.message.trim(), status: "unread", created_at: new Date().toISOString() });
    write(MSG_KEY, all);
    recordDemoEvent("contact_submit", slug);
    return;
  }
  await rpc("submit_contact_message", { p_slug: slug, p_name: input.name, p_email: input.email,
    p_subject: input.subject, p_message: input.message, p_honeypot: input.honeypot ?? "" });
}
export async function fetchMessages(userId: string): Promise<ContactMessage[]> {
  if (demoMode) return demoMessages();
  const { data, error } = await sb().from("contact_messages").select("*")
    .eq("owner_id", userId).order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []) as ContactMessage[];
}
export async function setMessageStatus(id: string, status: ContactMessage["status"]): Promise<void> {
  if (demoMode) { write(MSG_KEY, demoMessages().map(m => m.id === id ? { ...m, status } : m)); return; }
  const { error } = await sb().from("contact_messages").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}
export async function deleteMessage(id: string): Promise<void> {
  if (demoMode) { write(MSG_KEY, demoMessages().filter(m => m.id !== id)); return; }
  const { error } = await sb().from("contact_messages").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
export async function unreadCount(userId: string): Promise<number> {
  try {
    if (demoMode) return demoMessages().filter(m => m.status === "unread").length;
    const { count, error } = await sb().from("contact_messages")
      .select("id", { count: "exact", head: true }).eq("owner_id", userId).eq("status", "unread");
    return error ? 0 : (count ?? 0);
  } catch { return 0; }
}

/* ---------------- Version history ---------------- */
export interface PortfolioVersion {
  id: string; name: string; kind: "manual" | "published" | "backup" | "duplicate";
  slug: string; snapshot: PortfolioData; created_at: string;
}
export const VERSION_LIMIT = 50;
const VER_KEY = "astropages:demo-versions";
export async function fetchVersions(userId: string): Promise<PortfolioVersion[]> {
  if (demoMode) return read<PortfolioVersion[]>(VER_KEY, []);
  const { data, error } = await sb().from("portfolio_versions")
    .select("id,name,kind,slug,snapshot,created_at").eq("user_id", userId)
    .order("created_at", { ascending: false }).limit(VERSION_LIMIT);
  if (error) throw new Error(error.message);
  return ((data ?? []) as any[]).map(v => ({ ...v, snapshot: normalizePortfolio(v.snapshot) }));
}
export async function createVersion(userId: string, name: string,
  kind: PortfolioVersion["kind"], snapshot: PortfolioData): Promise<PortfolioVersion> {
  const row: PortfolioVersion = { id: uid() + Date.now().toString(36), name: name.slice(0, 120) || "Untitled version",
    kind, slug: snapshot.slug, snapshot: structuredClone(snapshot), created_at: new Date().toISOString() };
  if (demoMode) {
    const all = read<PortfolioVersion[]>(VER_KEY, []);
    if (all.length >= VERSION_LIMIT) throw new Error(`Version limit reached (${VERSION_LIMIT}). Delete an older version first.`);
    write(VER_KEY, [row, ...all]);
    return row;
  }
  const { data, error } = await sb().from("portfolio_versions")
    .insert({ user_id: userId, name: row.name, kind, slug: row.slug, snapshot: row.snapshot })
    .select("id,name,kind,slug,snapshot,created_at").single();
  if (error) throw new Error(error.message);
  return { ...(data as any), snapshot: normalizePortfolio((data as any).snapshot) };
}
export async function renameVersion(id: string, name: string): Promise<void> {
  if (demoMode) { write(VER_KEY, read<PortfolioVersion[]>(VER_KEY, []).map(v => v.id === id ? { ...v, name } : v)); return; }
  const { error } = await sb().from("portfolio_versions").update({ name: name.slice(0, 120) }).eq("id", id);
  if (error) throw new Error(error.message);
}
export async function deleteVersion(id: string): Promise<void> {
  if (demoMode) { write(VER_KEY, read<PortfolioVersion[]>(VER_KEY, []).filter(v => v.id !== id)); return; }
  const { error } = await sb().from("portfolio_versions").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/* ---------------- Résumés ---------------- */
export type ResumeTemplateId = "minimal-professional" | "modern-developer" | "student-internship" | "corporate-executive" | "creative-portfolio";
export interface ResumeData {
  name: string; title: string; email: string; phone: string; location: string; website: string;
  summary: string; skills: string[]; languages: string[];
  education: PortfolioData["education"]; experience: PortfolioData["experience"];
  projects: { id: string; title: string; description: string; technologies: string[] }[];
  certifications: NonNullable<PortfolioData["certifications"]>;
  achievements: NonNullable<PortfolioData["achievements"]>;
  sections: string[]; hidden: string[]; hidePersonal: boolean;
  fontScale: number; spacing: "compact" | "comfortable" | "spacious";
}
export interface ResumeDoc {
  id: string; name: string; template: ResumeTemplateId; data: ResumeData;
  is_public: boolean; uploaded_pdf_url: string; updated_at: string; created_at: string;
}
export const RESUME_SECTIONS = ["summary", "experience", "projects", "education", "skills", "certifications", "achievements", "languages"];
export function resumeFromPortfolio(d: PortfolioData): ResumeData {
  return {
    name: d.name, title: d.title, email: d.email, phone: d.phone ?? "", location: d.location,
    website: d.socials.website || d.socials.linkedin || d.socials.github || "",
    summary: d.about || d.intro, skills: [...d.skills], languages: [...(d.languages ?? [])],
    education: structuredClone(d.education), experience: structuredClone(d.experience),
    projects: d.projects.map(p => ({ id: p.id, title: p.title, description: p.description, technologies: [...p.technologies] })),
    certifications: structuredClone(d.certifications ?? []),
    achievements: structuredClone(d.achievements ?? []),
    sections: [...RESUME_SECTIONS], hidden: [], hidePersonal: false,
    fontScale: 1, spacing: "comfortable",
  };
}
export const RESUME_LIMIT = 10;
const RES_KEY = "astropages:demo-resumes";
export async function fetchResumes(userId: string): Promise<ResumeDoc[]> {
  if (demoMode) return read<ResumeDoc[]>(RES_KEY, []);
  const { data, error } = await sb().from("resume_documents").select("*")
    .eq("user_id", userId).order("updated_at", { ascending: false }).limit(RESUME_LIMIT);
  if (error) throw new Error(error.message);
  return (data ?? []) as ResumeDoc[];
}
export async function saveResume(userId: string, doc: ResumeDoc): Promise<ResumeDoc> {
  const saved = { ...doc, updated_at: new Date().toISOString() };
  if (demoMode) {
    const all = read<ResumeDoc[]>(RES_KEY, []);
    const i = all.findIndex(r => r.id === doc.id);
    if (i < 0 && all.length >= RESUME_LIMIT) throw new Error(`Résumé limit reached (${RESUME_LIMIT} saved versions). Delete one first.`);
    if (i >= 0) all[i] = saved; else all.unshift(saved);
    write(RES_KEY, all);
    return saved;
  }
  const payload = { user_id: userId, name: doc.name, template: doc.template, data: doc.data,
    is_public: doc.is_public, uploaded_pdf_url: doc.uploaded_pdf_url, updated_at: saved.updated_at };
  const isNew = doc.id.startsWith("new-");
  const q = isNew
    ? sb().from("resume_documents").insert(payload).select("*").single()
    : sb().from("resume_documents").update(payload).eq("id", doc.id).select("*").single();
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data as ResumeDoc;
}
export async function deleteResume(id: string): Promise<void> {
  if (demoMode) { write(RES_KEY, read<ResumeDoc[]>(RES_KEY, []).filter(r => r.id !== id)); return; }
  const { error } = await sb().from("resume_documents").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
/** Upload an existing PDF résumé. Production: private `resumes` bucket,
    returns a signed URL (7 days). Demo: object URL for this session only. */
export async function uploadResumePdf(userId: string, file: File): Promise<string> {
  if (file.type !== "application/pdf") throw new Error("Only PDF files are supported.");
  if (file.size > 5 * 1024 * 1024) throw new Error("PDF must be 5 MB or smaller.");
  if (demoMode) return URL.createObjectURL(file);
  const path = `${userId}/${Date.now()}-resume.pdf`;
  const { error } = await sb().storage.from("resumes").upload(path, file, { contentType: "application/pdf" });
  if (error) throw new Error(error.message);
  const { data, error: signErr } = await sb().storage.from("resumes").createSignedUrl(path, 60 * 60 * 24 * 7);
  if (signErr || !data) throw new Error(signErr?.message ?? "Upload saved but link creation failed.");
  return data.signedUrl;
}

/* ---------------- Analytics ---------------- */
const EVT_KEY = "astropages:demo-analytics";
function recordDemoEvent(type: AnalyticsEventType, slug: string, project = "") {
  const all = read<AnalyticsEvent[]>(EVT_KEY, []);
  all.push({ type, day: new Date().toISOString().slice(0, 10), project_slug: project || null,
    referrer: referrerLabel(document.referrer, location.hostname),
    device: deviceCategory(navigator.userAgent), count: 1 });
  write(EVT_KEY, all.slice(-5000));
  void slug;
}
/** Fire-and-forget privacy-conscious event tracking. Aggregate counters only:
    event type, day, project slug, referrer *label* (e.g. "Google"/"Direct"),
    device category. No IPs, cookies or visitor ids. Deduped per session. */
export function trackEvent(type: AnalyticsEventType, slug: string, project = "") {
  if (!slug || slug.startsWith("demo-")) return;
  try {
    const key = `astropages:evt:${type}:${slug}:${project}:${new Date().toISOString().slice(0, 10)}`;
    if (type === "portfolio_view" || type === "project_view") {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    }
  } catch {}
  if (demoMode) { recordDemoEvent(type, slug, project); return; }
  void rpc("track_portfolio_event", { p_slug: slug, p_event: type, p_project: project,
    p_referrer: referrerLabel(document.referrer, location.hostname),
    p_device: deviceCategory(navigator.userAgent) }).catch(() => {});
}
export async function fetchAnalytics(userId: string, slug: string, days: number): Promise<AnalyticsSummary> {
  if (demoMode) return aggregateAnalytics(read<AnalyticsEvent[]>(EVT_KEY, []), days);
  const since = new Date(Date.now() - (days * 2) * 864e5).toISOString().slice(0, 10);
  const { data, error } = await sb().from("portfolio_analytics_daily")
    .select("event_type,day,project_slug,referrer,device,count")
    .eq("owner_id", userId).eq("slug", slug).gte("day", since).limit(5000);
  if (error) throw new Error(error.message);
  const events: AnalyticsEvent[] = ((data ?? []) as any[]).map(r => ({
    type: r.event_type, day: r.day, project_slug: r.project_slug || null,
    referrer: r.referrer, device: r.device, count: Number(r.count) }));
  /* aggregateAnalytics expects the *display* window; previous period is the
     equal window before it, so pass days and let it split. */
  return aggregateAnalytics(events, days);
}
