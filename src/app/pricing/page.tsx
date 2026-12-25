"use client";
import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Crown, Minus } from "lucide-react";
import { useApp } from "@/lib/store";
import { Btn, Card, Logo } from "@/components/ui/ui";
import LogoTheme from "@/components/theme/LogoTheme";

function Nav() {
  const { demo, user } = useApp();
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-ink/85 backdrop-blur">
      <div className="mx-auto flex w-full min-w-0 max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-5 sm:py-3.5">
        <LogoTheme />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted2 md:flex" aria-label="Primary">
          <Link href="/#features" className="transition hover:text-mist">Features</Link>
          <Link href="/templates" className="transition hover:text-mist">Templates</Link>
          <Link href="/pricing" className="text-mist">Pricing</Link>
        </nav>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {demo && (
            <span className="hidden rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 lg:inline-block">
              Demo mode — connect Supabase for real accounts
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

type Cell = boolean | string;
const ROWS: { label: string; free: Cell; pro: Cell }[] = [
  { label: "Price", free: "$0 forever", pro: "__PRO_PRICE__" },
  { label: "5 free templates (Astro Minimal, Developer Terminal, Cyber Neon, Student Launch, Cosmic Motion)", free: true, pro: true },
  { label: "7 premium templates (Bento Grid, Creative Studio, Corporate Executive, Glass Studio, Editorial Magazine, Photography Gallery, Freelancer Pro)", free: false, pro: true },
  { label: "No-code editor with real-time preview", free: true, pro: true },
  { label: "Publish to a public AstroPages link", free: true, pro: true },
  { label: "Skills, education, experience & projects", free: true, pro: true },
  { label: "Accent color, background & typography controls", free: true, pro: true },
  { label: "Section ordering & show/hide controls", free: true, pro: true },
  { label: "Fully responsive on every device", free: true, pro: true },
  { label: "Edit & republish anytime", free: true, pro: true },
  { label: "AstroPages branding on your page", free: "Shown", pro: "Removed" },
  { label: "New templates as they launch", free: "Free templates", pro: "All templates, priority access" },
  { label: "Custom domain", free: false, pro: "Roadmap — manual configuration on request" },
];

function CellValue({ v, pro = false }: { v: Cell; pro?: boolean }) {
  if (v === true) return <Check size={18} className={`mx-auto ${pro ? "text-violet-700 dark:text-violet-300" : "text-accent"}`} aria-label="Included" />;
  if (v === false) return <Minus size={18} className="mx-auto text-muted-foreground" aria-label="Not included" />;
  return <span className="text-sm text-muted2">{v}</span>;
}

const FAQS = [
  { q: "Is the free plan really free?", a: "Yes — $0, no credit card required. You get two templates, the full editor, and a published public link. The only difference on your page is a small “Built with AstroPages” line in the footer." },
  { q: "How do I upgrade to Pro?", a: "Create your free account first, then open the Upgrade page in your dashboard and submit a payment request with your payment details. Once it is approved, Pro activates on your account and the premium templates unlock immediately." },
  { q: "What happens if I stop paying for Pro?", a: "Your account returns to the free plan. Your content and published link stay intact, AstroPages branding returns to your page, and if you were using a premium template you will be asked to switch to a free one before republishing." },
  { q: "Can I use my own custom domain?", a: "Not self-service yet. Custom domains are on the Pro roadmap; until then, Pro members can request manual configuration and we will help point their domain at their portfolio." },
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

export default function PricingPage() {
  const { user, plan, settings } = useApp();
  const proHref = user ? "/dashboard/upgrade" : "/register";
  const freeHref = user ? "/dashboard/editor" : "/register";

  return (
    <div className="min-h-screen bg-ink font-sans text-mist">
      <Nav />
      <main className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(800px 420px at 85% -5%, rgba(57,213,255,.14), transparent), radial-gradient(650px 400px at 0% 0%, rgba(139,92,246,.16), transparent)" }} />
        <div className="relative mx-auto max-w-7xl px-5 py-16 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[.3em] text-accent">Pricing</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">Simple pricing, honest limits</h1>
            <p className="mt-5 leading-relaxed text-muted2">
              Publish a real portfolio for free. Upgrade to Pro for premium templates and a
              branding-free page — nothing about your content or link changes.
            </p>
            {user && (
              <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-4 py-1.5 text-sm text-muted2">
                <Check size={15} className="text-accent" />
                You are currently on the <strong className="capitalize text-mist">{plan}</strong> plan
              </p>
            )}
          </div>

          {/* Plan cards */}
          <div className="mx-auto mt-14 grid max-w-4xl gap-6 md:grid-cols-2">
            <Card className="flex flex-col p-8">
              <h2 className="font-display text-xl font-bold">Free</h2>
              <p className="mt-4 font-display text-5xl font-extrabold">$0</p>
              <p className="mt-1.5 text-sm text-muted2">forever · no credit card required</p>
              <p className="mt-5 flex-1 text-sm leading-relaxed text-muted2">
                Everything a student or early professional needs to get a credible portfolio online:
                two polished templates, the full no-code editor, and a public link you can share anywhere.
              </p>
              <Btn href={freeHref} variant="ghost" className="mt-8 w-full py-3">
                {user ? "Open the Editor" : "Create Free Portfolio"}
              </Btn>
            </Card>
            <div className="relative rounded-2xl bg-gradient-to-b from-accent/60 to-violet2/60 p-px shadow-glow">
              <div className="flex h-full flex-col rounded-[15px] bg-card p-8">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold">Pro</h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-violet2/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                    <Crown size={12} /> Premium
                  </span>
                </div>
                <p className="mt-4 font-display text-5xl font-extrabold">${settings.plans.pro_price_usd}<span className="text-lg font-semibold text-muted2">/month</span></p>
                <p className="mt-1.5 text-sm text-muted2">billed monthly · cancel anytime</p>
                <p className="mt-5 flex-1 text-sm leading-relaxed text-muted2">
                  All 7 premium templates, no AstroPages branding on your page,
                  and priority access to new templates as they launch.
                </p>
                {user && plan === "pro" ? (
                  <Btn href="/dashboard/editor" className="mt-8 w-full py-3">You&apos;re on Pro — Open the Editor</Btn>
                ) : (
                  <Btn href={proHref} className="mt-8 w-full py-3">{user ? "Upgrade to Pro" : "Go Pro"}</Btn>
                )}
              </div>
            </div>
          </div>

          {/* Comparison table */}
          <div className="mx-auto mt-16 max-w-4xl">
            <h2 className="text-center font-display text-3xl font-extrabold">Compare plans</h2>
            <Card className="mt-8 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th scope="col" className="px-6 py-4 font-display text-sm font-bold text-muted2">Feature</th>
                    <th scope="col" className="w-40 px-6 py-4 text-center font-display text-sm font-bold">Free</th>
                    <th scope="col" className="w-40 px-6 py-4 text-center font-display text-sm font-bold text-violet-700 dark:text-violet-300">Pro</th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((r, i) => (
                    <tr key={r.label} className={i % 2 ? "bg-muted/30" : ""}>
                      <th scope="row" className="px-6 py-3.5 text-sm font-medium text-mist">{r.label}</th>
                      <td className="px-6 py-3.5 text-center"><CellValue v={r.free} /></td>
                      <td className="px-6 py-3.5 text-center"><CellValue v={r.pro==="__PRO_PRICE__"?`$${settings.plans.pro_price_usd} / month`:r.pro} pro /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <p className="mt-5 text-center text-sm text-muted2">
              Still deciding? <Link href="/templates" className="font-semibold text-accent hover:underline">See the templates</Link> or{" "}
              <Link href="/p/demo-bento" className="font-semibold text-accent hover:underline">open a Pro demo</Link> first.
            </p>
          </div>

          {/* FAQ */}
          <div className="mt-20">
            <h2 className="mb-10 text-center font-display text-3xl font-extrabold">Pricing questions</h2>
            <Faq />
          </div>
        </div>
      </main>
      <footer className="border-t border-border bg-surface/60">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 py-10 md:flex-row md:items-center">
          <div>
            <Logo />
            <p className="mt-3 text-sm text-muted2">Your portfolio. Your identity.</p>
          </div>
          <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted2" aria-label="Footer">
            <Link href="/#features" className="hover:text-mist">Features</Link>
            <Link href="/templates" className="hover:text-mist">Templates</Link>
            <Link href="/pricing" className="hover:text-mist">Pricing</Link>
            <Link href="/login" className="hover:text-mist">Sign in</Link>
            <Link href="/register" className="hover:text-mist">Create Portfolio</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
