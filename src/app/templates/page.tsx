"use client";
import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import type { TemplateMeta } from "@/types";
import { useApp } from "@/lib/store";
import { canUseTemplate } from "@/lib/utilities/logic";
import { Btn, Logo, useToast } from "@/components/ui/ui";
import ThemeToggle from "@/components/theme/ThemeToggle";
import Gallery from "@/components/templates/Gallery";

function Nav() {
  const { demo, user } = useApp();
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-ink/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted2 md:flex" aria-label="Primary">
          <Link href="/#features" className="transition hover:text-mist">Features</Link>
          <Link href="/templates" className="text-mist">Templates</Link>
          <Link href="/pricing" className="transition hover:text-mist">Pricing</Link>
        </nav>
        <div className="flex items-center gap-2.5">
          <ThemeToggle compact />
          {demo && (
            <span className="hidden rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 lg:inline-block">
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

export default function TemplatesPage() {
  const { ready, user, plan, data, setData, flags } = useApp();
  const toast = useToast();
  const router = useRouter();

  const useTemplate = (t: TemplateMeta) => {
    if (!ready) return;
    if (!user) { router.push("/register"); return; }
    if (!canUseTemplate(plan, t.id)) {
      toast(`${t.name} is a Premium template — upgrade to use it.`, "err");
      router.push("/dashboard/upgrade");
      return;
    }
    setData({ ...data, template: t.id });
    toast(`${t.name} applied to your portfolio. Your content is unchanged.`);
    router.push("/dashboard/editor");
  };

  return (
    <div className="min-h-screen bg-ink font-sans text-mist">
      <Nav />
      <main className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_500px_at_80%_-10%,rgba(57,213,255,.14),transparent),radial-gradient(700px_450px_at_5%_10%,rgba(139,92,246,.16),transparent)]" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-5 py-14">
          <p className="text-xs font-bold uppercase tracking-[.3em] text-accent">Template gallery</p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl font-extrabold tracking-tight">Twelve looks, one identity — yours</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted2">
            Every preview below is the real template rendering live sample content.
            Switch styles anytime — your content carries over untouched.
          </p>
          <div className="mt-10">
            {flags.template_gallery ? <Gallery onUse={useTemplate} /> : (
              <div className="rounded-2xl border border-border bg-card p-10 text-center">
                <h2 className="font-display font-bold text-lg">Template gallery is paused</h2>
                <p className="text-sm text-muted2 mt-2">The gallery is temporarily disabled by the platform team. Your existing portfolio and template are unaffected.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
