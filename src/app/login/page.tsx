"use client";
import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Rocket, ShieldCheck, Sparkles, TriangleAlert } from "lucide-react";
import { useApp } from "@/lib/store";
import { authSchema } from "@/lib/validation/schemas";
import { Btn, Field, Logo, inputCls } from "@/components/ui/ui";
import PortfolioView from "@/components/templates/PortfolioView";
import { SAMPLE } from "@/types";

function Showcase() {
  return (
    <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-surface p-10" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(700px_420px_at_85%_-10%,rgba(57,213,255,.28),transparent),radial-gradient(600px_420px_at_0%_110%,rgba(139,92,246,.32),transparent)]" />
      <div className="relative">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.25em] text-accent">
          <Sparkles size={14} /> Your portfolio. Your identity.
        </p>
        <h2 className="font-display text-4xl font-extrabold leading-tight mt-4 max-w-md">
          Welcome back to the portfolio that works as hard as you do.
        </h2>
        <p className="text-muted2 mt-3 max-w-md leading-relaxed">
          Pick up where you left off — edit, preview and publish your professional
          page in minutes. No coding required.
        </p>
      </div>
      <div className="relative mt-10 rounded-2xl border border-border bg-ink shadow-glow overflow-hidden">
        <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-border">
          <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-3 text-xs text-muted2">astropages · /p/alex-carter</span>
        </div>
        <div className="relative h-[300px] overflow-hidden pointer-events-none">
          <div className="absolute left-0 top-0 w-[1000px] origin-top-left scale-[0.46]">
            <PortfolioView d={SAMPLE} branding={false} />
          </div>
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink to-transparent" />
        </div>
      </div>
      <div className="relative flex gap-6 mt-8 text-sm text-muted2">
        <span className="inline-flex items-center gap-2"><Rocket size={15} className="text-accent" /> Publish in minutes</span>
        <span className="inline-flex items-center gap-2"><ShieldCheck size={15} className="text-accent" /> Your data stays yours</span>
      </div>
    </aside>
  );
}

function LoginForm() {
  const { demo, ready, user, signIn } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next") || "/dashboard";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ready && user) router.replace(next);
  }, [ready, user, next, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const parsed = authSchema.safeParse({ email: email.trim(), password });
    if (!parsed.success) {
      const fe: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as "email" | "password";
        if (!fe[key]) fe[key] = issue.message;
      }
      setErrors(fe);
      return;
    }
    setErrors({});
    setLoading(true);
    const err = await signIn(parsed.data.email, parsed.data.password);
    setLoading(false);
    if (err) {
      setFormError(err);
      return;
    }
    router.push(next);
  }

  return (
    <main className="min-h-screen bg-ink grid lg:grid-cols-2">
      <section className="flex flex-col px-5 py-8 sm:px-10">
        <Logo />
        <div className="flex-1 grid place-items-center py-12">
          <div className="w-full max-w-md">
            <h1 className="font-display text-3xl font-extrabold">Sign in</h1>
            <p className="text-muted2 mt-2 text-sm leading-relaxed">
              New to AstroPages?{" "}
              <Link href="/register" className="text-accent font-semibold hover:underline">
                Create a free account
              </Link>
            </p>

            {demo && (
              <div className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300" role="note">
                <strong className="font-semibold">Demo mode:</strong> any email + 8+ char
                password signs you in locally. Nothing leaves this browser.
              </div>
            )}
            {formError && (
              <div className="mt-6 flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-50 dark:bg-red-950/60 px-4 py-3 text-sm text-red-800 dark:text-red-100" role="alert">
                <TriangleAlert size={16} className="mt-0.5 shrink-0" /> {formError}
              </div>
            )}

            <form onSubmit={onSubmit} noValidate className="mt-7 space-y-5">
              <Field label="Email">
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputCls}
                  aria-invalid={!!errors.email}
                />
                {errors.email && <span className="block text-xs text-red-600 dark:text-red-300 mt-1.5">{errors.email}</span>}
              </Field>
              <Field label="Password">
                <span className="relative block">
                  <input
                    type={showPw ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputCls} pr-11`}
                    aria-invalid={!!errors.password}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted2 hover:text-mist"
                    aria-label={showPw ? "Hide password" : "Show password"}
                  >
                    {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </span>
                {errors.password && <span className="block text-xs text-red-600 dark:text-red-300 mt-1.5">{errors.password}</span>}
              </Field>
              <div className="flex justify-end">
                <Link href="/reset-password" className="text-sm text-accent hover:underline">
                  Forgot your password?
                </Link>
              </div>
              <Btn type="submit" disabled={loading} className="w-full py-3">
                {loading ? <Loader2 size={17} className="animate-spin" /> : null}
                {loading ? "Signing in…" : "Sign in"}
              </Btn>
            </form>
            <p className="text-xs text-muted2 mt-6 text-center">
              By signing in you agree to use AstroPages for your own portfolio.
            </p>
          </div>
        </div>
      </section>
      <Showcase />
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-ink grid place-items-center"><Loader2 className="animate-spin text-accent" /></main>}>
      <LoginForm />
    </Suspense>
  );
}
