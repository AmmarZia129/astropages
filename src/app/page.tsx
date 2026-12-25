"use client";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight, Check, ChevronDown, Eye, FolderKanban, Link2, Lock,
  MonitorSmartphone, MousePointerClick, Palette, PenLine, Rocket,
} from "lucide-react";
import { SAMPLE, TEMPLATES, type TemplateId, type TemplateMeta } from "@/types";
import { useApp } from "@/lib/store";
import { Btn, Card, Logo } from "@/components/ui/ui";
import PortfolioView from "@/components/templates/PortfolioView";
import ThemeToggle from "@/components/theme/ThemeToggle";
import {demoForTemplate} from "@/lib/personas";
import Showcase,{AnnouncementBar} from "@/components/Showcase";
import SeasonalBanner from "@/components/regional/SeasonalBanner";

const FEATURED=TEMPLATES.filter(t=>["cyber-neon","astro-minimal","bento-grid","creative-studio"].includes(t.id));
const DEMO_CHIP = "Demo mode — connect Supabase for real accounts";

function Nav() {
  const { demo, user } = useApp();
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-ink/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted2 md:flex" aria-label="Primary">
          <a href="#features" className="transition hover:text-mist">Features</a>
          <a href="#templates" className="transition hover:text-mist">Templates</a>
          <a href="#pricing" className="transition hover:text-mist">Pricing</a>
        </nav>
        <div className="flex items-center gap-2.5">
          <ThemeToggle compact/>
          {demo && (
            <span className="hidden rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 lg:inline-block">
              {DEMO_CHIP}
            </span>
          )}
          {user ? (
            <Btn href="/dashboard">Open Dashboard <ArrowRight size={15} /></Btn>
          ) : (
            <>
              <Btn href="/login" variant="ghost">Sign in</Btn>
              <Btn href="/register" className="hidden sm:inline-flex">Create Portfolio</Btn>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

/** Scaled-down live render of a template using the sample portfolio. */
function TemplateThumb({ id }: { id: TemplateId }) {
  const d = useMemo(() => demoForTemplate(id), [id]);
  return (
    <div className="relative h-64 overflow-hidden bg-surface" aria-hidden="true">
      <div className="pointer-events-none absolute left-0 top-0 w-[1150px] origin-top-left scale-[0.335]">
        <PortfolioView d={d} branding={false} />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-card to-transparent" />
    </div>
  );
}

function TemplateCard({ t }: { t: TemplateMeta }) {
  return (
    <Card className="overflow-hidden">
      <TemplateThumb id={t.id} />
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-mist">{t.name}</h3>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${t.plan === "pro" ? "bg-violet2/20 text-violet-700 dark:text-violet-300" : "bg-accent/15 text-accent"}`}>
            {t.plan === "pro" ? "Pro" : "Free"}
          </span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted2">{t.description}</p>
        <div className="mt-5 flex gap-2.5">
          <Btn href={`/p/demo-${t.id}`} variant="ghost" className="flex-1">Live Demo</Btn>
          <Btn href="/register" className="flex-1">Use Template</Btn>
        </div>
      </div>
    </Card>
  );
}

const STEPS = [
  { icon: PenLine, title: "Add your details", body: "Enter your name, title, skills, education, experience and projects in a simple guided editor — no code, no design tools." },
  { icon: MousePointerClick, title: "Pick a template & customize", body: "Choose a template, then tune accent colors, background, typography and section order while watching a real-time preview." },
  { icon: Rocket, title: "Publish & share your link", body: "Claim your public AstroPages link and share it on your CV, LinkedIn or applications. Edit anytime and republish in one click." },
];

const FEATURES = [
  { icon: MousePointerClick, title: "No-code editor", body: "Every section — about, skills, projects, education, experience, contact — is edited through simple forms. If you can type, you can build it." },
  { icon: Eye, title: "Real-time preview", body: "See exactly what visitors will see as you type. Switch templates mid-edit and your content carries over instantly." },
  { icon: MonitorSmartphone, title: "Fully responsive", body: "Every template adapts cleanly to phones, tablets and desktops, so your portfolio looks professional on any screen." },
  { icon: Link2, title: "Public portfolio links", body: "Publish to your own AstroPages address and share one clean link instead of attaching files or screenshots." },
  { icon: Palette, title: "Colors & typography", body: "Personalize accent and background colors, font pairing and corner radius so the page feels like you, not a copy." },
  { icon: FolderKanban, title: "Project management", body: "Showcase projects with descriptions, technologies, live links and repositories — add, reorder or remove them anytime." },
];

const FREE_FEATURES = [
  "5 free templates, light & dark",
  "No-code editor with real-time preview",
  "Publish to a public AstroPages link",
  "Skills, education, experience & projects",
  "Accent color, background & typography controls",
  "Fully responsive on every device",
];
const PRO_FEATURES = [
  "Everything in Free",
  "All 7 premium templates",
  "Remove AstroPages branding from your page",
  "Priority access to new templates as they launch",
  "Custom domain support (roadmap — manual configuration on request)",
];

const FAQS = [
  { q: "How does publishing work?", a: "When you are happy with your portfolio, choose your public slug (for example, your-name) and hit Publish. Your page goes live at your AstroPages link immediately, and that link is what you share. You can unpublish at any time to take it offline." },
  { q: "Do I need to know how to code?", a: "No. AstroPages is a fully no-code builder: you fill in forms for your details and projects, pick a template, adjust colors and fonts with simple controls, and publish. There is no HTML, CSS or hosting setup involved." },
  { q: "What is the difference between Free and Pro?", a: "Free ($0) includes 5 free templates, the full editor, and publishing to a public link with AstroPages branding. Pro ($3/month) adds all 7 premium templates and Executive premium templates and removes AstroPages branding from your published page." },
  { q: "Can I edit my portfolio after publishing?", a: "Yes. Your editor keeps a working draft separate from the live page. Make changes whenever you like, preview them, and publish again to update your public page — your link stays the same." },
  { q: "Can I use my own custom domain?", a: "Not self-service yet, and we would rather be honest about that. Custom domains are on the Pro roadmap; in the meantime, Pro members can request manual domain configuration and we will help point their domain at their portfolio." },
];

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      {FAQS.map((f, i) => (
        <Card key={f.q} className="overflow-hidden">
          <button
            type="button"
            onClick={() => setOpen(open === i ? null : i)}
            aria-expanded={open === i}
            className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-display font-semibold text-mist"
          >
            {f.q}
            <ChevronDown size={18} className={`shrink-0 text-accent transition-transform ${open === i ? "rotate-180" : ""}`} />
          </button>
          {open === i && <p className="px-6 pb-5 text-sm leading-relaxed text-muted2">{f.a}</p>}
        </Card>
      ))}
    </div>
  );
}

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <p className="text-xs font-bold uppercase tracking-[.3em] text-accent">{eyebrow}</p>
      <h2 className="mt-3 font-display text-3xl font-extrabold text-mist sm:text-4xl">{title}</h2>
      {sub && <p className="mt-4 leading-relaxed text-muted2">{sub}</p>}
    </div>
  );
}

export default function LandingPage() {
  const { demo, settings } = useApp();
  const [tab, setTab] = useState<TemplateId>("cyber-neon");
  const preview = useMemo(() => demoForTemplate(tab), [tab]);

  return (
    <div className="min-h-screen bg-ink font-sans text-mist">
      <AnnouncementBar />
      <Nav />
      <main>
        <div className="px-5"><SeasonalBanner variant="landing" /></div>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(900px 500px at 80% -10%, rgba(57,213,255,.16), transparent), radial-gradient(700px 450px at 5% 10%, rgba(139,92,246,.18), transparent)" }} />
          <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-16 text-center sm:pt-24">
            <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-4 py-1.5 text-xs font-semibold text-muted2">
              <span className="h-2 w-2 rounded-full bg-accent" /> Your portfolio. Your identity.
            </p>
            <h1 className="mx-auto mt-7 max-w-3xl font-display text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              Build a portfolio that <span className="bg-gradient-to-r from-accent to-violet2 bg-clip-text text-transparent">gets noticed.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted2">
              Create, customize and publish your professional portfolio in minutes. No coding required.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Btn href="/register" className="px-7 py-3.5 text-base">Create My Portfolio <ArrowRight size={17} /></Btn>
              <Btn href="/templates" variant="ghost" className="px-7 py-3.5 text-base">Explore Templates</Btn>
            </div>
            <p className="mt-5 text-sm text-muted2">Start free — no credit card required.</p>

            {/* Browser-frame live preview */}
            <div className="mx-auto mt-14 max-w-5xl text-left">
              <div className="mb-4 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Preview template">
                {FEATURED.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === t.id ? "bg-gradient-to-r from-accent to-violet2 text-white shadow-glow" : "border border-border text-muted2 hover:bg-muted hover:text-mist"}`}
                  >
                    {t.name}{t.plan === "pro" ? " · Pro" : ""}
                  </button>
                ))}
              </div>
              <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card2">
                <div className="flex items-center gap-3 border-b border-border bg-card/80 px-4 py-3">
                  <span className="flex gap-1.5" aria-hidden="true">
                    <span className="h-3 w-3 rounded-full bg-red-400/80" />
                    <span className="h-3 w-3 rounded-full bg-amber-400/80" />
                    <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
                  </span>
                  <span className="mx-auto flex items-center gap-1.5 rounded-lg bg-ink/70 px-4 py-1.5 text-xs text-muted2">
                    <Lock size={12} className="text-accent" /> astropages.app/p/{preview.slug}
                  </span>
                  <span className="w-12" aria-hidden="true" />
                </div>
                <div className="h-[540px] overflow-y-auto">
                  <PortfolioView d={preview} />
                </div>
              </div>
              <p className="mt-4 text-center text-sm text-muted2">
                Live preview with sample content — switch templates above, or{" "}
                <Link href={`/p/demo-${tab}`} className="font-semibold text-accent hover:underline">open this demo full-screen</Link>.
              </p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-7xl px-5 py-20">
          <SectionHead eyebrow="How it works" title="From blank page to published link" sub="Three steps, a few minutes, zero code." />
          <div className="grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Card key={s.title} className="p-7">
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-accent/25 to-violet2/25 text-accent">
                    <s.icon size={22} />
                  </span>
                  <span className="font-display text-4xl font-extrabold text-foreground/10">0{i + 1}</span>
                </div>
                <h3 className="mt-5 font-display text-xl font-bold">{s.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted2">{s.body}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Templates */}
        <section id="templates" className="scroll-mt-20 border-y border-border bg-surface/50">
          <div className="mx-auto max-w-7xl px-5 py-20">
            <SectionHead eyebrow="Templates" title="Twelve looks, one identity — yours" sub="Every template carries the same content, so you can switch styles anytime without re-entering a thing. Open a live demo to see each one at full size." />
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {FEATURED.map((t) => <TemplateCard key={t.id} t={t} />)}
            </div>
            <div className="mt-10 text-center">
              <Btn href="/templates" variant="ghost">Browse all templates <ArrowRight size={15} /></Btn>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20">
          <SectionHead eyebrow="Features" title="Everything you need, nothing you don't" sub="A focused builder for students and professionals who want a credible online presence without maintaining a website." />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Card key={f.title} className="p-7 transition hover:border-accent/40">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent/12 text-accent"><f.icon size={20} /></span>
                <h3 className="mt-4 font-display text-lg font-bold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted2">{f.body}</p>
              </Card>
            ))}
          </div>
        </section>

        <Showcase />

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-20 border-y border-border bg-surface/50">
          <div className="mx-auto max-w-7xl px-5 py-20">
            <SectionHead eyebrow="Pricing" title="Free to start. Pro when you're ready." sub="Publish a real portfolio today on the free plan. Upgrade for premium templates and a branding-free page." />
            <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
              <Card className="flex flex-col p-8">
                <h3 className="font-display text-xl font-bold">Free</h3>
                <p className="mt-4 font-display text-5xl font-extrabold">$0</p>
                <p className="mt-1.5 text-sm text-muted2">forever</p>
                <ul className="mt-7 flex-1 space-y-3 text-sm text-muted2">
                  {settings.plans.free_features.map((f) => (
                    <li key={f} className="flex gap-2.5"><Check size={17} className="mt-0.5 shrink-0 text-accent" />{f}</li>
                  ))}
                </ul>
                <Btn href="/register" variant="ghost" className="mt-8 w-full py-3">Create Free Portfolio</Btn>
              </Card>
              <div className="relative rounded-2xl bg-gradient-to-b from-accent/60 to-violet2/60 p-px shadow-glow">
                <div className="flex h-full flex-col rounded-[15px] bg-card p-8">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-bold">Pro</h3>
                    <span className="rounded-full bg-violet2/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">Most polished</span>
                  </div>
                  <p className="mt-4 font-display text-5xl font-extrabold">${settings.plans.pro_price_usd}<span className="text-lg font-semibold text-muted2">/month</span></p>
                  <p className="mt-1.5 text-sm text-muted2">billed monthly, cancel anytime</p>
                  <ul className="mt-7 flex-1 space-y-3 text-sm text-muted2">
                    {settings.plans.pro_features.map((f) => (
                      <li key={f} className="flex gap-2.5"><Check size={17} className="mt-0.5 shrink-0 text-violet-700 dark:text-violet-300" />{f}</li>
                    ))}
                  </ul>
                  <Btn href="/register" className="mt-8 w-full py-3">Go Pro</Btn>
                </div>
              </div>
            </div>
            <p className="mt-8 text-center text-sm text-muted2">
              Want the full side-by-side? <Link href="/pricing" className="font-semibold text-accent hover:underline">Compare plans in detail</Link>
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-7xl px-5 py-20">
          <SectionHead eyebrow="FAQ" title="Questions, answered honestly" />
          <Faq />
          <div className="mx-auto mt-16 max-w-3xl rounded-3xl border border-accent/25 bg-gradient-to-br from-accent/10 to-violet2/10 p-10 text-center">
            <h2 className="font-display text-3xl font-extrabold">Your work deserves a link, not an attachment.</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted2">Create your free portfolio now and share it anywhere — CVs, applications, social profiles.</p>
            <Btn href="/register" className="mt-7 px-7 py-3.5 text-base">Create My Portfolio <ArrowRight size={17} /></Btn>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface/60">
        <div className="mx-auto max-w-7xl px-5 py-12">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div>
              <Logo />
              <p className="mt-3 text-sm text-muted2">{settings.general.description}</p>
              {settings.general.contact_email&&<p className="mt-1 text-sm text-muted2">{settings.general.contact_email}</p>}
              {demo && (
                <span className="mt-4 inline-block rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  {DEMO_CHIP}
                </span>
              )}
            </div>
            <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted2" aria-label="Footer">
              <a href="#features" className="hover:text-mist">Features</a>
              <Link href="/templates" className="hover:text-mist">Templates</Link>
              <Link href="/pricing" className="hover:text-mist">Pricing</Link>
              <Link href="/login" className="hover:text-mist">Sign in</Link>
              <Link href="/register" className="hover:text-mist">Create Portfolio</Link>
            </nav>
          </div>
          <p className="mt-10 border-t border-border pt-6 text-xs text-muted2">© {new Date().getFullYear()} AstroPages. Built for students and professionals everywhere.</p>
        </div>
      </footer>
    </div>
  );
}
