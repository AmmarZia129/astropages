"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, Loader2, Rocket, ShieldCheck, Sparkles, TriangleAlert } from "lucide-react";
import { z } from "zod";
import { useApp } from "@/lib/store";
import { authSchema } from "@/lib/validation/schemas";
import { Btn, Field, Logo, inputCls, useToast } from "@/components/ui/ui";
import PortfolioView from "@/components/templates/PortfolioView";
import CountrySelect from "@/components/regional/CountrySelect";
import { fetchDetectedCountry } from "@/lib/regional/data";
import { storedDetectedCountry } from "@/lib/regional/location-client";
import { SAMPLE } from "@/types";

const registerSchema = authSchema.extend({
  name: z.string().trim().min(2, "Enter your full name").max(80, "Name is too long"),
});

function Showcase() {
  return (
    <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-surface p-10" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(700px_420px_at_85%_-10%,rgba(139,92,246,.34),transparent),radial-gradient(600px_420px_at_0%_110%,rgba(57,213,255,.26),transparent)]" />
      <div className="relative">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.25em] text-accent">
          <Sparkles size={14} /> Free to start
        </p>
        <h2 className="font-display text-4xl font-extrabold leading-tight mt-4 max-w-md">
          One link that says everything about your work.
        </h2>
        <ul className="mt-5 space-y-2.5 text-sm text-muted2">
          {["Guided 5-step setup — no blank page", "Premium templates for students & professionals", "Publish to your own AstroPages URL"].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span className="grid place-items-center w-5 h-5 rounded-full bg-accent/15 text-accent"><Check size={12} /></span>
              {t}
            </li>
          ))}
        </ul>
      </div>
      <div className="relative mt-10 rounded-2xl border border-border bg-ink shadow-glow overflow-hidden">
        <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-border">
          <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-3 text-xs text-muted2">astropages · /p/your-name</span>
        </div>
        <div className="relative h-[280px] overflow-hidden pointer-events-none">
          <div className="absolute left-0 top-0 w-[1000px] origin-top-left scale-[0.46]">
            <PortfolioView d={{ ...SAMPLE, template: "bento-grid" }} branding={false} />
          </div>
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink to-transparent" />
        </div>
      </div>
      <div className="relative flex gap-6 mt-8 text-sm text-muted2">
        <span className="inline-flex items-center gap-2"><Rocket size={15} className="text-accent" /> Live in minutes</span>
        <span className="inline-flex items-center gap-2"><ShieldCheck size={15} className="text-accent" /> No credit card needed</span>
      </div>
    </aside>
  );
}

export default function RegisterPage() {
  const { demo, ready, user, signUp, settings } = useApp();
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; country?: string }>({});
  const [country, setCountry] = useState<string | null>(null);
  const [countrySource, setCountrySource] = useState<"ip_detected" | "user_selected">("user_selected");
  const [detecting, setDetecting] = useState(true);
  const [detected, setDetected] = useState(false);
  useEffect(() => {
    let alive = true;
    // Consented stored detection (GPS beats IP) preselects instantly.
    const stored = storedDetectedCountry();
    if (stored) { setCountry(stored); setCountrySource("ip_detected"); setDetected(true); setDetecting(false); return; }
    fetchDetectedCountry().then((d) => {
      if (!alive) return;
      if (d.code) { setCountry(d.code); setCountrySource(d.source === "ip_detected" ? "ip_detected" : "user_selected"); setDetected(d.source === "ip_detected"); }
      setDetecting(false);
    }).catch(() => { if (alive) setDetecting(false); });
    return () => { alive = false; };
  }, []);
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const justRegistered = useRef(false);
  useEffect(() => {
    // Don't bounce a user who just registered — they're headed to onboarding.
    if (ready && user && !justRegistered.current) router.replace("/dashboard");
  }, [ready, user, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const parsed = registerSchema.safeParse({ name, email: email.trim(), password });
    if (!parsed.success) {
      const fe: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof typeof errors;
        if (!fe[key]) fe[key] = issue.message;
      }
      setErrors(fe);
      return;
    }
    if (!country) { setErrors({ country: "Please select your country." }); return; }
    setErrors({});
    if (!settings.platform.registration_enabled) { setFormError("Registrations are currently closed."); return; }
    setLoading(true);
    justRegistered.current = true;
    const err = await signUp(parsed.data.email, parsed.data.password, parsed.data.name,
      { code: country, source: countrySource });
    setLoading(false);
    if (err) {
      justRegistered.current = false;
      setFormError(err);
      return;
    }
    toast(
      demo
        ? "Account created — let's build your portfolio."
        : "Account created. If email confirmation is enabled, verify your inbox, then sign in.",
    );
    router.push("/onboarding");
  }

  return (
    <main className="min-h-screen bg-ink grid lg:grid-cols-2">
      <section className="flex flex-col px-5 py-8 sm:px-10">
        <Logo />
        <div className="flex-1 grid place-items-center py-12">
          <div className="w-full max-w-md">
            <h1 className="font-display text-3xl font-extrabold">Create your account</h1>
            {!settings.platform.registration_enabled && (
              <div role="alert" className="mt-4 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
                Registrations are currently closed. Existing users can still sign in.
              </div>
            )}
            <p className="text-muted2 mt-2 text-sm leading-relaxed">
              Already have one?{" "}
              <Link href="/login" className="text-accent font-semibold hover:underline">
                Sign in
              </Link>
            </p>

            {demo && (
              <div className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300" role="note">
                <strong className="font-semibold">Demo mode:</strong> any email + 8+ char
                password signs you in locally. Your account and portfolio live only in
                this browser.
              </div>
            )}
            {formError && (
              <div className="mt-6 flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-50 dark:bg-red-950/60 px-4 py-3 text-sm text-red-800 dark:text-red-100" role="alert">
                <TriangleAlert size={16} className="mt-0.5 shrink-0" /> {formError}
              </div>
            )}

            <form onSubmit={onSubmit} noValidate className="mt-7 space-y-5">
              <Field label="Full name">
                <input
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Alex Carter"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputCls}
                  aria-invalid={!!errors.name}
                />
                {errors.name && <span className="block text-xs text-red-600 dark:text-red-300 mt-1.5">{errors.name}</span>}
              </Field>
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted2 mb-1.5">
                  Select your country
                </span>
                <CountrySelect value={country} loading={detecting}
                  onChange={(code) => { setCountry(code); setCountrySource("user_selected"); setDetected(false); setErrors((e) => ({ ...e, country: undefined })); }} />
                <span className="block text-xs text-muted2 mt-1.5">
                  {detected
                    ? "Automatically detected. You can change this anytime."
                    : country
                      ? "Used for seasonal greetings and regional celebrations. You can change this anytime in Settings."
                      : "Please select your country."}
                </span>
                <span className="block text-xs text-muted2 mt-1">
                  This is a personalization preference, not proof of citizenship or residence.
                  We store only your country choice — never your IP address or precise location.
                </span>
                {errors.country && <span className="block text-xs text-red-600 dark:text-red-300 mt-1.5">{errors.country}</span>}
              </div>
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
              <Field label="Password" hint="At least 8 characters.">
                <span className="relative block">
                  <input
                    type={showPw ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Create a password"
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
              <Btn type="submit" disabled={loading} className="w-full py-3">
                {loading ? <Loader2 size={17} className="animate-spin" /> : null}
                {loading ? "Creating account…" : "Create free account"}
              </Btn>
            </form>
            <p className="text-xs text-muted2 mt-6 text-center">
              Next, a quick 5-step setup builds your first portfolio draft.
            </p>
          </div>
        </div>
      </section>
      <Showcase />
    </main>
  );
}
