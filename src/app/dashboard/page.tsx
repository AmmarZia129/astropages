"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Copy,
  Crown,
  ExternalLink,
  FolderGit2,
  LayoutTemplate,
  Loader2,
  Palette,
  PenLine,
  Rocket,
  Share2,
  Inbox,
  BarChart3,
} from "lucide-react";
import Shell from "@/components/dashboard/Shell";
import PortfolioView from "@/components/templates/PortfolioView";
import { Btn, Card, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import { templateMeta } from "@/types";
import { completion, readiness, readinessProgress } from "@/lib/utilities/logic";
import ShareDialog from "@/components/share/ShareDialog";
import { fetchAnalytics, fetchMessages, type ContactMessage } from "@/lib/user/data";
import Reveal from "@/components/Reveal";
import { staggerDelay } from "@/lib/reveal";

function Ring({ pct }: { pct: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative w-24 h-24 shrink-0" role="img" aria-label={`Portfolio ${pct}% complete`}>
      <svg viewBox="0 0 84 84" className="w-24 h-24 -rotate-90">
        <circle cx="42" cy="42" r={r} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="8" />
        <circle
          cx="42" cy="42" r={r} fill="none" stroke="url(#ringGrad)" strokeWidth="8"
          strokeLinecap="round" strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          className="transition-all duration-700"
        />
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#39D5FF" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute inset-0 grid place-items-center font-display font-extrabold text-xl">
        {pct}%
      </span>
    </div>
  );
}

export default function DashboardPage() {
  const { data, plan, publish, unpublish, onboarded, user, regional } = useApp();
  const toast = useToast();
  const [origin, setOrigin] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);

  const [shareOpen, setShareOpen] = useState(false);
  const [previewed, setPreviewed] = useState(false);
  const [recent, setRecent] = useState<ContactMessage[]>([]);
  const [views30, setViews30] = useState<number | null>(null);
  useEffect(() => {
    setOrigin(window.location.origin);
    try { setPreviewed(localStorage.getItem("astropages:previewed") === "1"); } catch {}
  }, []);
  useEffect(() => {
    if (!user) return;
    fetchMessages(user.id).then(m => setRecent(m.filter(x => x.status !== "archived").slice(0, 3))).catch(() => setRecent([]));
    fetchAnalytics(user.id, data.slug, 30).then(a => setViews30(a.totals.portfolio_view)).catch(() => setViews30(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const pct = completion(data);
  const template = templateMeta(data.template);
  const publicUrl = data.slug ? `${origin}/p/${data.slug}` : "";
  const updated = data.updatedAt
    ? new Date(data.updatedAt).toLocaleString(undefined, {
        day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
      })
    : "—";

  const checklist = readiness(data, previewed);
  const missing = checklist.filter((c) => !c.done && !c.optional);
  const readyPct = readinessProgress(checklist);

  async function copyUrl() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast("Public URL copied to clipboard.");
    } catch {
      toast("Copy failed — select the URL and copy it manually.", "err");
    }
  }

  async function onPublish() {
    setPublishing(true);
    const err = await publish();
    setPublishing(false);
    if (err) toast(err, "err");
    else toast(data.slug ? `Published — live at /p/${data.slug}` : "Published!");
  }

  async function onUnpublish() {
    setUnpublishing(true);
    await unpublish();
    setUnpublishing(false);
    toast("Unpublished. Your draft is safe in the editor.");
  }

  const actions = [
    { href: "/dashboard/portfolios/main/edit", label: "Edit portfolio", desc: "Name, story, skills & more", Icon: PenLine },
    { href: "/dashboard/projects", label: "Manage projects", desc: `${data.projects.length} project${data.projects.length === 1 ? "" : "s"} so far`, Icon: FolderGit2 },
    { href: "/dashboard/templates", label: "Change template", desc: template ? `Currently ${template.name}` : "Pick a look", Icon: LayoutTemplate },
    { href: "/dashboard/appearance", label: "Appearance", desc: "Colours, fonts & sections", Icon: Palette },
    { href: "/dashboard/publishing", label: "Publishing", desc: data.published ? "Live — manage your URL" : "Go live with your URL", Icon: Rocket },
    ...(plan === "pro"
      ? []
      : [{ href: "/dashboard/upgrade", label: "Upgrade to Pro", desc: "Unlock every template", Icon: Crown }]),
  ];

  return (
    <Shell
      title="Overview"
      subtitle={data.name ? `Welcome back, ${data.name.split(" ")[0]}` : "Your portfolio at a glance"}
    >
      {user && !regional.countryCode && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card/80 px-5 py-4">
          <div className="flex-1 min-w-52">
            <p className="font-display font-bold">🌍 Personalize your seasons</p>
            <p className="text-sm text-muted2 mt-0.5">
              Choose your country for seasonal greetings and regional celebrations.
              Optional — a preference only, never your IP or precise location.
            </p>
          </div>
          <Btn href="/dashboard/settings" variant="ghost">Choose country <ArrowRight size={15} /></Btn>
        </div>
      )}
      {!onboarded && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-accent/30 bg-accent/10 px-5 py-4">
          <div className="flex-1 min-w-52">
            <p className="font-display font-bold">Finish your 5-step setup</p>
            <p className="text-sm text-muted2 mt-0.5">
              A guided pass through your details, story, skills, a project and a template.
            </p>
          </div>
          <Btn href="/onboarding">
            Continue setup <ArrowRight size={15} />
          </Btn>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6 min-w-0">
          {/* Status row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Reveal type="pop" delay={staggerDelay(0)} className="h-full [&>*]:h-full"><Card className="p-5 h-full">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted2">Status</p>
              <p className="mt-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${
                    data.published ? "bg-emerald-400/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-400/15 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${data.published ? "bg-emerald-400" : "bg-amber-400"}`} />
                  {data.published ? "Published" : "Draft"}
                </span>
              </p>
              <p className="text-xs text-muted2 mt-2.5 leading-relaxed">
                {data.published && data.publishedAt
                  ? `Live since ${new Date(data.publishedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`
                  : "Only you can see this draft."}
              </p>
            </Card></Reveal>
            <Reveal type="pop" delay={staggerDelay(1)} className="h-full [&>*]:h-full"><Card className="p-5 h-full">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted2">Template</p>
              <p className="font-display font-bold mt-2 leading-snug">{template?.name || data.template}</p>
              <p className="text-xs text-muted2 mt-1.5">
                <span className={`font-bold uppercase tracking-wider ${template?.plan === "pro" ? "text-violet-700 dark:text-violet-300" : "text-emerald-700 dark:text-emerald-300"}`}>
                  {template?.plan}
                </span>{" "}
                · your plan: <span className="uppercase font-semibold text-mist">{plan}</span>
              </p>
              <Link href="/dashboard/templates" className="inline-block text-xs font-semibold text-accent hover:underline mt-2">
                Change template →
              </Link>
            </Card></Reveal>
            <Reveal type="pop" delay={staggerDelay(2)} className="h-full [&>*]:h-full"><Card className="p-5 h-full">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted2">Projects</p>
              <p className="font-display font-extrabold text-3xl mt-1.5">{data.projects.length}</p>
              <p className="text-xs text-muted2 mt-1">
                {data.skills.length} skill{data.skills.length === 1 ? "" : "s"} ·{" "}
                {data.education.length} education entr{data.education.length === 1 ? "y" : "ies"}
              </p>
              <Link href="/dashboard/projects" className="inline-block text-xs font-semibold text-accent hover:underline mt-2">
                {data.projects.length ? "Manage projects →" : "Add your first project →"}
              </Link>
            </Card></Reveal>
            <Reveal type="pop" delay={staggerDelay(3)} className="h-full [&>*]:h-full"><Card className="p-5 h-full">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted2">Last updated</p>
              <p className="font-display font-bold mt-2 leading-snug">{updated}</p>
              <p className="text-xs text-muted2 mt-1.5 leading-relaxed">
                Changes save automatically as you edit.
              </p>
            </Card></Reveal>
          </div>

          {/* Completion + public URL */}
          <Reveal type="left"><Card className="p-6">
            <div className="flex flex-wrap items-center gap-6">
              <Ring pct={pct} />
              <div className="flex-1 min-w-56">
                <h2 className="font-display font-bold text-lg">
                  {pct === 100
                    ? "Your portfolio is complete 🎉"
                    : pct >= 70
                      ? "Almost there — a few touches left"
                      : "Let's build your portfolio"}
                </h2>
                <div
                  className="mt-3 h-2.5 rounded-full bg-muted overflow-hidden"
                  role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
                  aria-label="Portfolio completion"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-accent to-violet2 transition-all duration-700"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-sm text-muted2 mt-2.5">
                  {missing.length
                    ? `${missing.length} step${missing.length === 1 ? "" : "s"} left: ${missing[0].label.toLowerCase()} next.`
                    : "Everything's in place. Share your link with the world."}
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-border pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted2">Public URL</p>
              {data.slug ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <code className="flex-1 min-w-52 truncate rounded-xl bg-ink/70 border border-border px-3.5 py-2.5 text-sm text-accent">
                    {publicUrl || `/p/${data.slug}`}
                  </code>
                  <Btn variant="ghost" onClick={() => void copyUrl()}>
                    <Copy size={15} /> Copy
                  </Btn>
                  {data.published ? (
                    <a
                      href={`/p/${data.slug}`} target="_blank" rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-mist hover:bg-muted transition"
                    >
                      Visit <ExternalLink size={14} />
                    </a>
                  ) : (
                    <span className="text-xs text-muted2">Publish to make this link live.</span>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted2 mt-2">
                  No URL chosen yet.{" "}
                  <Link href="/dashboard/publishing" className="text-accent font-semibold hover:underline">
                    Pick your slug in Publishing →
                  </Link>
                </p>
              )}
              <div className="flex flex-wrap gap-3 mt-5">
                <Btn onClick={() => void onPublish()} disabled={publishing}>
                  {publishing ? <Loader2 size={15} className="animate-spin" /> : <Rocket size={15} />}
                  {publishing ? "Publishing…" : data.published ? "Publish changes" : "Publish portfolio"}
                </Btn>
                {data.published && (
                  <Btn variant="ghost" onClick={() => void onUnpublish()} disabled={unpublishing}>
                    {unpublishing ? <Loader2 size={15} className="animate-spin" /> : null}
                    {unpublishing ? "Unpublishing…" : "Unpublish"}
                  </Btn>
                )}
                <Btn variant="ghost" href="/dashboard/editor">
                  <PenLine size={15} /> Open editor
                </Btn>
              </div>
            </div>
          </Card></Reveal>

          {/* Checklist / empty-state prompts */}
          <Reveal type="right"><Card className="p-6">
            <h2 className="font-display font-bold text-lg">
              {missing.length ? `Portfolio readiness — ${readyPct}%` : "Portfolio ready to share"}
            </h2>
            {missing.length ? (
              <ul className="mt-4 space-y-1">
                {checklist.map((c) => (
                  <li key={c.id}>
                    {c.done ? (
                      <span className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted2">
                        <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                        <span className="line-through decoration-white/30">{c.label}</span>
                      </span>
                    ) : (
                      <Link
                        href={c.href}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted transition group"
                      >
                        <Circle size={18} className="text-muted2 shrink-0 group-hover:text-accent" />
                        <span className="flex-1">{c.label}</span>
                        <ArrowRight size={15} className="text-muted2 group-hover:text-accent" />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted2 mt-3 leading-relaxed">
                Name, headline, biography, a project, contact method, preview and a live URL — your portfolio is
                ready to share on applications, LinkedIn and your CV.
              </p>
            )}
          </Card></Reveal>

          {/* Recent messages + analytics */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Reveal type="left" className="h-full [&>*]:h-full"><Card className="p-5 h-full">
              <h2 className="font-display font-bold inline-flex items-center gap-2">
                <Inbox size={16} className="text-accent" />Recent messages</h2>
              {recent.length === 0 ? (
                <p className="text-sm text-muted2 mt-2">No messages yet. Visitors can reach you through your portfolio contact form.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {recent.map(m => (
                    <li key={m.id} className="text-sm">
                      <Link href="/dashboard/inbox" className="hover:text-accent">
                        <span className={m.status === "unread" ? "font-bold" : "font-medium"}>{m.sender_name}</span>
                        <span className="text-muted2"> — {m.subject}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <Link href="/dashboard/inbox" className="inline-block mt-3 text-sm font-semibold text-accent hover:underline">Open inbox →</Link>
            </Card></Reveal>
            <Reveal type="right" className="h-full [&>*]:h-full"><Card className="p-5 h-full">
              <h2 className="font-display font-bold inline-flex items-center gap-2">
                <BarChart3 size={16} className="text-accent" />Last 30 days</h2>
              <p className="font-display font-extrabold text-3xl mt-2">
                {views30 === null ? "—" : views30.toLocaleString()}</p>
              <p className="text-sm text-muted2">portfolio page views (real tracked events)</p>
              <Link href="/dashboard/analytics" className="inline-block mt-3 text-sm font-semibold text-accent hover:underline">View analytics →</Link>
            </Card></Reveal>
          </div>

          {/* Quick actions */}
          <div>
            <Reveal type="rise"><h2 className="font-display font-bold text-lg mb-4">Quick actions</h2></Reveal>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {actions.map(({ href, label, desc, Icon }, ai) => (
                <Reveal key={href} type="pop" delay={staggerDelay(ai)} className="h-full [&>*]:block [&>*]:h-full"><Link href={href} className="group">
                  <Card className="p-5 h-full transition group-hover:border-accent/40 group-hover:-translate-y-0.5">
                    <span className="grid place-items-center w-10 h-10 rounded-xl bg-gradient-to-br from-accent/25 to-violet2/25 text-accent">
                      <Icon size={19} />
                    </span>
                    <p className="font-display font-bold mt-3">{label}</p>
                    <p className="text-xs text-muted2 mt-1">{desc}</p>
                  </Card>
                </Link></Reveal>
              ))}
            </div>
          </div>
        </div>

        {/* Live preview */}
        <Reveal type="preview" className="min-w-0"><Card className="overflow-hidden xl:sticky xl:top-24">
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-border">
              <p className="font-display font-bold text-sm">Live preview</p>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
                  data.published ? "bg-emerald-400/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-400/15 text-amber-700 dark:text-amber-300"
                }`}
              >
                {data.published ? "Published" : "Draft"}
              </span>
            </div>
            <div className="relative h-[460px] overflow-hidden bg-ink" aria-hidden="true">
              <div className="absolute left-0 top-0 w-[900px] origin-top-left scale-[0.42] pointer-events-none">
                <PortfolioView d={data} branding={false} />
              </div>
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-card to-transparent" />
            </div>
            <div className="flex flex-wrap gap-3 px-5 py-4 border-t border-border">
              <Btn href="/dashboard/portfolios/main/edit" className="flex-1">
                <PenLine size={15} /> Edit
              </Btn>
              {data.published && data.slug ? (
                <>
                <a
                  href={`/p/${data.slug}`} target="_blank" rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-mist hover:bg-muted transition"
                >
                  View live <ExternalLink size={14} />
                </a>
                <Btn variant="ghost" onClick={() => setShareOpen(true)} className="flex-1">
                  <Share2 size={15} /> Share
                </Btn>
                </>
              ) : (
                <Btn variant="ghost" href="/dashboard/templates" className="flex-1">
                  <LayoutTemplate size={15} /> Templates
                </Btn>
              )}
            </div>
          </Card></Reveal>
      </div>
      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} data={data} url={publicUrl} />
    </Shell>
  );
}
