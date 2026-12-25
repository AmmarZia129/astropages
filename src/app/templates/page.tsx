"use client";
import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Crown, Users } from "lucide-react";
import { SAMPLE, TEMPLATES, type TemplateId, type TemplateMeta } from "@/types";
import { useApp } from "@/lib/store";
import { canUseTemplate } from "@/lib/utilities/logic";
import { Btn, Card, Logo, useToast } from "@/components/ui/ui";
import PortfolioView from "@/components/templates/PortfolioView";

function Nav() {
  const { demo, user } = useApp();
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-ink/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted2 md:flex" aria-label="Primary">
          <Link href="/#features" className="transition hover:text-mist">Features</Link>
          <Link href="/templates" className="text-mist">Templates</Link>
          <Link href="/pricing" className="transition hover:text-mist">Pricing</Link>
        </nav>
        <div className="flex items-center gap-2.5">
          {demo && (
            <span className="hidden rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold text-amber-200 lg:inline-block">
              Demo mode — connect Supabase for real accounts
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
  const d = useMemo(() => ({ ...structuredClone(SAMPLE), template: id }), [id]);
  return (
    <div className="relative h-72 overflow-hidden bg-surface" aria-hidden="true">
      <div className="pointer-events-none absolute left-0 top-0 w-[1150px] origin-top-left scale-[0.46]">
        <PortfolioView d={d} branding={false} />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-card to-transparent" />
    </div>
  );
}

export default function TemplatesPage() {
  const { ready, user, plan, data, setData } = useApp();
  const toast = useToast();
  const router = useRouter();

  const useTemplate = (t: TemplateMeta) => {
    if (!ready) return;
    if (!user) {
      router.push("/register");
      return;
    }
    if (!canUseTemplate(plan, t.id)) {
      toast(`${t.name} is a Pro template — upgrade to use it.`, "err");
      router.push("/dashboard/upgrade");
      return;
    }
    setData({ ...data, template: t.id });
    toast(`${t.name} applied to your portfolio.`);
    router.push("/dashboard/editor");
  };

  return (
    <div className="min-h-screen bg-ink font-sans text-mist">
      <Nav />
      <main className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(800px 420px at 85% -5%, rgba(57,213,255,.14), transparent), radial-gradient(650px 400px at 0% 0%, rgba(139,92,246,.16), transparent)" }} />
        <div className="relative mx-auto max-w-7xl px-5 py-16 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[.3em] text-accent">Templates</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">Pick a look that fits your story</h1>
            <p className="mt-5 leading-relaxed text-muted2">
              Two templates are free forever; the two premium designs come with Pro. Your content stays
              the same whichever you choose — switch anytime in the editor. Open a live demo to explore
              each one at full size.
            </p>
            {user && (
              <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-muted2">
                <Check size={15} className="text-accent" />
                You are on the <strong className="capitalize text-mist">{plan}</strong> plan
                {plan === "free" && <> — <Link href="/dashboard/upgrade" className="font-semibold text-accent hover:underline">upgrade for premium templates</Link></>}
              </p>
            )}
          </div>

          <div className="mt-14 grid gap-7 md:grid-cols-2">
            {TEMPLATES.map((t) => {
              const locked = !!user && !canUseTemplate(plan, t.id);
              const active = !!user && data.template === t.id;
              return (
                <Card key={t.id} className="overflow-hidden">
                  <TemplateThumb id={t.id} />
                  <div className="p-6">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-display text-2xl font-bold">{t.name}</h2>
                      <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${t.plan === "pro" ? "bg-violet2/20 text-violet-200" : "bg-accent/15 text-accent"}`}>
                        {t.plan === "pro" && <Crown size={12} />}
                        {t.plan === "pro" ? "Pro" : "Free"}
                      </span>
                    </div>
                    <p className="mt-2.5 leading-relaxed text-muted2">{t.description}</p>
                    <p className="mt-4 flex items-start gap-2 text-sm text-muted2">
                      <Users size={16} className="mt-0.5 shrink-0 text-accent" />
                      <span><span className="font-semibold text-mist">Best for:</span> {t.audience}</span>
                    </p>
                    {active && (
                      <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-accent/12 px-3 py-1 text-xs font-semibold text-accent">
                        <Check size={13} /> Currently applied to your portfolio
                      </p>
                    )}
                    <div className="mt-6 flex gap-3">
                      <Btn href={`/p/demo-${t.id}`} variant="ghost" className="flex-1 py-3">Live Demo</Btn>
                      <Btn onClick={() => useTemplate(t)} className="flex-1 py-3">
                        {locked ? <>Upgrade to Use <Crown size={15} /></> : active ? "Open in Editor" : "Use Template"}
                      </Btn>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="mx-auto mt-16 max-w-3xl rounded-3xl border border-accent/25 bg-gradient-to-br from-accent/10 to-violet2/10 p-10 text-center">
            <h2 className="font-display text-3xl font-extrabold">Not sure which one?</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted2">
              Start with a free template and your real content — you can preview every other template
              with your own details in the editor before deciding.
            </p>
            <Btn href={user ? "/dashboard/editor" : "/register"} className="mt-7 px-7 py-3.5 text-base">
              {user ? "Open the Editor" : "Create My Portfolio"} <ArrowRight size={17} />
            </Btn>
          </div>
        </div>
      </main>
      <footer className="border-t border-white/10 bg-surface/60">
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
