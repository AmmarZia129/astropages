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
import HomeBranding from "@/components/theme/HomeBranding";
import {demoForTemplate} from "@/lib/personas";
import Showcase,{AnnouncementBar} from "@/components/Showcase";
import GlobalSeasonalEffects from "@/components/regional/GlobalSeasonalEffects";
import Reveal from "@/components/Reveal";
import { alternateType, staggerDelay } from "@/lib/reveal";

const FEATURED=TEMPLATES.filter(t=>["cyber-neon","astro-minimal","bento-grid","creative-studio"].includes(t.id));
const DEMO_CHIP = "Demo mode — connect Supabase for real accounts";

function Nav() {
  const { demo, user } = useApp();
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-ink/85 backdrop-blur">
      <div className="mx-auto flex w-full min-w-0 max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-5 sm:py-3.5">
        <HomeBranding />
        <nav data-nav-links className="hidden items-center gap-8 text-sm font-medium text-muted2 md:flex" aria-label="Primary">
          <a href="#features" className="transition hover:text-mist">Features</a>
          <a href="#templates" className="transition hover:text-mist">Templates</a>
          <a href="#pricing" className="transition hover:text-mist">Pricing</a>
        </nav>
        <div data-nav-actions className="flex shrink-0 items-center gap-1.5 sm:gap-2.5 [&_button]:min-h-[40px]">
          {demo && (
            <span className="hidden rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 lg:inline-block">
              {DEMO_CHIP}
            </span>
          )}
          {user ? (
            <Btn href="/dashboard" className="min-h-[40px] whitespace-nowrap px-3 sm:px-5"><span className="sm:hidden">Dashboard</span><span className="hidden sm:inline">Open Dashboard</span> <ArrowRight size={15} /></Btn>
          ) : (
            <>
              <Btn href="/login" variant="ghost" className="min-h-[40px] whitespace-nowrap px-3 sm:px-5">Sign in</Btn>
              <Btn href="/register" className="hidden min-h-[40px] whitespace-nowrap sm:inline-flex">Create Portfolio</Btn>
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
    <div className="relative h-56 overflow-hidden bg-surface sm:h-64" aria-hidden="true">
      <div className="pointer-events-none absolute left-0 top-0 w-[1150px] origin-top-left scale-[0.285] min-[430px]:scale-[0.34] sm:scale-[0.30] xl:scale-[0.255]">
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
          <Btn href={`/p/demo-${t.id}`} variant="ghost" className="min-h-[44px] flex-1 whitespace-nowrap px-3">Live Demo</Btn>
          <Btn href="/register" className="min-h-[44px] flex-1 whitespace-nowrap px-3">Use Template</Btn>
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
        <Reveal key={f.q} type={alternateType(i)} delay={staggerDelay(i)}>
        <Card className="overflow-hidden">
          <button
            type="button"
            onClick={() => setOpen(open === i ? null : i)}
            aria-expanded={open === i}
            aria-controls={`faq-answer-${i}`}
            className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left font-display font-semibold text-mist sm:px-6"
          >
            {f.q}
            <ChevronDown size={18} className={`shrink-0 text-accent transition-transform ${open === i ? "rotate-180" : ""}`} />
          </button>
          <div id={`faq-answer-${i}`} className={`faq-answer ${open === i ? "open" : ""}`} aria-hidden={open !== i}>
            <div><p className="px-5 pb-5 sm:px-6 text-sm leading-relaxed text-muted2">{f.a}</p></div>
          </div>
        </Card>
        </Reveal>
      ))}
    </div>
  );
}

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <Reveal type="rise"><div className="mx-auto mb-8 max-w-2xl text-center sm:mb-12">
      <p className="text-xs font-bold uppercase tracking-[.3em] text-accent">{eyebrow}</p>
      <h2 className="mt-3 font-display text-[clamp(1.65rem,7vw,2.25rem)] font-extrabold leading-tight text-mist">{title}</h2>
      {sub && <p className="mt-4 leading-relaxed text-muted2">{sub}</p>}
    </div></Reveal>
  );
}

export default function LandingPage() {
  const { demo, settings } = useApp();
  const [tab, setTab] = useState<TemplateId>("cyber-neon");
  const preview = useMemo(() => demoForTemplate(tab), [tab]);

  return (
    <div className="min-h-screen w-full min-w-0 overflow-x-clip bg-ink font-sans text-mist">
      <AnnouncementBar />
      <Nav />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(900px 500px at 80% -10%, rgba(57,213,255,.16), transparent), radial-gradient(700px 450px at 5% 10%, rgba(139,92,246,.18), transparent)" }} />
          <div className="relative mx-auto w-full min-w-0 max-w-7xl px-4 pb-12 pt-12 text-center sm:px-5 sm:pb-16 sm:pt-24">
            {/* Hero intro block: seasonal effects are confined to this
                relative container (headline/CTA/selector), NOT the
                portfolio preview below it. */}
            <div className="relative">
              <GlobalSeasonalEffects />
              <div className="relative z-10">
            <div data-brand-start aria-hidden className="mx-auto mb-5 h-11 sm:mb-6 sm:h-14" />
            <p className="mx-auto inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-muted/60 px-3.5 py-1.5 text-[11px] font-semibold text-muted2 sm:px-4 sm:text-xs">
              <span className="h-2 w-2 rounded-full bg-accent" /> Your portfolio. Your identity.
            </p>
            <h1 className="mx-auto mt-6 max-w-3xl font-display text-[clamp(2.3rem,11vw,3.75rem)] font-extrabold leading-[1.05] tracking-tight sm:mt-7">
              Build a portfolio that <span className="bg-gradient-to-r from-accent to-violet2 bg-clip-text text-transparent">gets noticed.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl px-1 text-base leading-relaxed text-muted2 sm:mt-6 sm:text-lg">
              Create, customize and publish your professional portfolio in minutes. No coding required.
            </p>
            <div className="mx-auto mt-8 flex w-full max-w-sm flex-col items-stretch justify-center gap-3 sm:mt-9 sm:max-w-none sm:flex-row sm:items-center sm:gap-3.5">
              <Btn href="/register" className="min-h-[50px] w-full whitespace-nowrap px-7 py-3.5 text-base sm:w-auto">Create My Portfolio <ArrowRight size={17} /></Btn>
              <Btn href="/templates" variant="ghost" className="min-h-[50px] w-full whitespace-nowrap px-7 py-3.5 text-base sm:w-auto">Explore Templates</Btn>
            </div>
            <p className="mt-5 text-sm text-muted2">Start free — no credit card required.</p>

              <div className="mx-auto mt-10 flex max-w-5xl gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-14 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0" role="tablist" aria-label="Preview template">
                {FEATURED.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`min-h-[42px] shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${tab === t.id ? "bg-gradient-to-r from-accent to-violet2 text-white shadow-glow" : "border border-border text-muted2 hover:bg-muted hover:text-mist"}`}
                  >
                    {t.name}{t.plan === "pro" ? " · Pro" : ""}
                  </button>
                ))}
              </div>
              </div>
            </div>
            {/* Browser-frame live preview (outside seasonal-effects hero) */}
            <Reveal type="preview" className="mx-auto mt-4 w-full min-w-0 max-w-5xl text-left">
              <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-card2">
                <div className="flex min-w-0 items-center gap-2 border-b border-border bg-card/80 px-3 py-3 sm:gap-3 sm:px-4">
                  <span className="flex gap-1.5" aria-hidden="true">
                    <span className="h-3 w-3 rounded-full bg-red-400/80" />
                    <span className="h-3 w-3 rounded-full bg-amber-400/80" />
                    <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
                  </span>
                  <span className="mx-auto flex min-w-0 flex-1 items-center justify-center gap-1.5 truncate rounded-lg bg-ink/70 px-3 py-1.5 text-xs text-muted2 sm:flex-none sm:px-4">
                    <Lock size={12} className="text-accent" /> astropages.app/p/{preview.slug}
                  </span>
                  <span className="hidden w-12 shrink-0 sm:block" aria-hidden="true" />
                </div>
                <div className="h-[430px] min-w-0 overflow-x-clip overflow-y-auto sm:h-[540px]">
                  <div key={tab} className="ui-fade"><PortfolioView d={preview} /></div>
                </div>
              </div>
              <p className="mt-4 text-center text-sm text-muted2">
                Live preview with sample content — switch templates above, or{" "}
                <Link href={`/p/demo-${tab}`} className="font-semibold text-accent hover:underline">open this demo full-screen</Link>.
              </p>
            </Reveal>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto w-full min-w-0 max-w-7xl overflow-x-clip px-4 py-14 sm:px-5 sm:py-20">
          <SectionHead eyebrow="How it works" title="From blank page to published link" sub="Three steps, a few minutes, zero code." />
          <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} type={i === 1 ? "rise" : alternateType(i)} delay={staggerDelay(i)} className="h-full [&>*]:h-full">
              <Card className="min-w-0 p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-accent/25 to-violet2/25 text-accent">
                    <s.icon size={22} />
                  </span>
                  <span className="font-display text-4xl font-extrabold text-foreground/10">0{i + 1}</span>
                </div>
                <h3 className="mt-5 font-display text-xl font-bold">{s.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted2">{s.body}</p>
              </Card>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Templates */}
        <section id="templates" className="scroll-mt-20 border-y border-border bg-surface/50">
          <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-14 sm:px-5 sm:py-20">
            <SectionHead eyebrow="Templates" title="Twelve looks, one identity — yours" sub="Every template carries the same content, so you can switch styles anytime without re-entering a thing. Open a live demo to see each one at full size." />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4">
              {FEATURED.map((t, i) => <Reveal key={t.id} type="pop" delay={staggerDelay(i)} className="h-full [&>*]:h-full"><TemplateCard t={t} /></Reveal>)}
            </div>
            <Reveal type="rise"><div className="mt-10 text-center">
              <Btn href="/templates" variant="ghost" className="min-h-[44px]">Browse all templates <ArrowRight size={15} /></Btn>
            </div></Reveal>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto w-full min-w-0 max-w-7xl scroll-mt-20 px-4 py-14 sm:px-5 sm:py-20">
          <SectionHead eyebrow="Features" title="Everything you need, nothing you don't" sub="A focused builder for students and professionals who want a credible online presence without maintaining a website." />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} type="pop" delay={staggerDelay(i % 3)} className="h-full [&>*]:h-full">
              <Card className="min-w-0 p-6 transition hover:border-accent/40 sm:p-7">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent/12 text-accent"><f.icon size={20} /></span>
                <h3 className="mt-4 font-display text-lg font-bold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted2">{f.body}</p>
              </Card>
              </Reveal>
            ))}
          </div>
        </section>

        <Showcase />

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-20 border-y border-border bg-surface/50">
          <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-14 sm:px-5 sm:py-20">
            <SectionHead eyebrow="Pricing" title="Free to start. Pro when you're ready." sub="Publish a real portfolio today on the free plan. Upgrade for premium templates and a branding-free page." />
            <div className="mx-auto grid max-w-4xl grid-cols-1 gap-5 sm:gap-6 md:grid-cols-2">
              <Reveal type="left" className="h-full [&>*]:h-full"><Card className="flex min-w-0 flex-col p-6 sm:p-8">
                <h3 className="font-display text-xl font-bold">Free</h3>
                <p className="mt-4 font-display text-[clamp(2.4rem,10vw,3rem)] font-extrabold">$0</p>
                <p className="mt-1.5 text-sm text-muted2">forever</p>
                <ul className="mt-7 flex-1 space-y-3 text-sm text-muted2">
                  {settings.plans.free_features.map((f) => (
                    <li key={f} className="flex gap-2.5"><Check size={17} className="mt-0.5 shrink-0 text-accent" />{f}</li>
                  ))}
                </ul>
                <Btn href="/register" variant="ghost" className="mt-8 w-full py-3">Create Free Portfolio</Btn>
              </Card></Reveal>
              <Reveal type="right" delay={staggerDelay(1)} className="h-full [&>*]:h-full"><div className="relative rounded-2xl bg-gradient-to-b from-accent/60 to-violet2/60 p-px shadow-glow">
                <div className="flex h-full min-w-0 flex-col rounded-[15px] bg-card p-6 sm:p-8">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-bold">Pro</h3>
                    <span className="rounded-full bg-violet2/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">Most polished</span>
                  </div>
                  <p className="mt-4 font-display text-[clamp(2.4rem,10vw,3rem)] font-extrabold">${settings.plans.pro_price_usd}<span className="text-lg font-semibold text-muted2">/month</span></p>
                  <p className="mt-1.5 text-sm text-muted2">billed monthly, cancel anytime</p>
                  <ul className="mt-7 flex-1 space-y-3 text-sm text-muted2">
                    {settings.plans.pro_features.map((f) => (
                      <li key={f} className="flex gap-2.5"><Check size={17} className="mt-0.5 shrink-0 text-violet-700 dark:text-violet-300" />{f}</li>
                    ))}
                  </ul>
                  <Btn href="/register" className="mt-8 w-full py-3">Go Pro</Btn>
                </div>
              </div></Reveal>
            </div>
            <p className="mt-8 text-center text-sm text-muted2">
              Want the full side-by-side? <Link href="/pricing" className="font-semibold text-accent hover:underline">Compare plans in detail</Link>
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto w-full min-w-0 max-w-7xl overflow-x-clip px-4 py-14 sm:px-5 sm:py-20">
          <SectionHead eyebrow="FAQ" title="Questions, answered honestly" />
          <Faq />
          <Reveal type="pop"><div className="mx-auto mt-12 max-w-3xl rounded-3xl border border-accent/25 bg-gradient-to-br from-accent/10 to-violet2/10 p-6 text-center sm:mt-16 sm:p-10">
            <h2 className="font-display text-[clamp(1.6rem,7vw,1.875rem)] font-extrabold leading-tight">Your work deserves a link, not an attachment.</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted2">Create your free portfolio now and share it anywhere — CVs, applications, social profiles.</p>
            <Btn href="/register" className="mt-7 min-h-[50px] w-full whitespace-nowrap px-7 py-3.5 text-base sm:w-auto">Create My Portfolio <ArrowRight size={17} /></Btn>
          </div></Reveal>
        </section>
      </main>

      <footer className="border-t border-border bg-surface/60">
        <Reveal type="rise"><div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-10 sm:px-5 sm:py-12">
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
        </div></Reveal>
      </footer>
    </div>
  );
}
