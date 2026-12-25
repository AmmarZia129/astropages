"use client";
import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, MailCheck, ShieldCheck, TriangleAlert } from "lucide-react";
import { useApp } from "@/lib/store";
import { authSchema } from "@/lib/validation/schemas";
import { Btn, Field, Logo, inputCls } from "@/components/ui/ui";

const emailSchema = authSchema.pick({ email: true });

export default function ResetPasswordPage() {
  const { demo, reset } = useApp();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const parsed = emailSchema.safeParse({ email: email.trim() });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Enter a valid email");
      return;
    }
    setError("");
    setLoading(true);
    const err = await reset(parsed.data.email);
    setLoading(false);
    if (err) {
      setFormError(err);
      return;
    }
    setSent(true);
  }

  return (
    <main className="min-h-screen bg-ink grid lg:grid-cols-2">
      <section className="flex flex-col px-5 py-8 sm:px-10">
        <Logo />
        <div className="flex-1 grid place-items-center py-12">
          <div className="w-full max-w-md">
            <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-muted2 hover:text-mist mb-6">
              <ArrowLeft size={15} /> Back to sign in
            </Link>

            {sent ? (
              <div>
                <span className="grid place-items-center w-14 h-14 rounded-2xl bg-emerald-400/15 text-emerald-700 dark:text-emerald-300">
                  <MailCheck size={26} />
                </span>
                <h1 className="font-display text-3xl font-extrabold mt-5">Check your inbox</h1>
                <p className="text-muted2 mt-3 leading-relaxed text-sm">
                  {demo ? (
                    <>
                      <strong className="text-amber-700 dark:text-amber-300">Demo mode:</strong> no email was
                      actually sent — demo accounts sign in locally with any email and an
                      8+ character password.
                    </>
                  ) : (
                    <>
                      If an account exists for <strong className="text-mist">{email.trim()}</strong>,
                      we&apos;ve sent a password-reset link. It expires soon, so use it
                      promptly — and check your spam folder if it doesn&apos;t arrive.
                    </>
                  )}
                </p>
                <div className="flex flex-wrap gap-3 mt-7">
                  <Btn href="/login">Go to sign in</Btn>
                  <Btn
                    variant="ghost"
                    onClick={() => {
                      setSent(false);
                      setFormError("");
                    }}
                  >
                    Use a different email
                  </Btn>
                </div>
              </div>
            ) : (
              <div>
                <h1 className="font-display text-3xl font-extrabold">Reset your password</h1>
                <p className="text-muted2 mt-2 text-sm leading-relaxed">
                  Enter the email you signed up with and we&apos;ll send you a secure
                  reset link.
                </p>

                {demo && (
                  <div className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300" role="note">
                    <strong className="font-semibold">Demo mode:</strong> any email + 8+
                    char password signs you in locally — no reset email is sent.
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
                      aria-invalid={!!error}
                    />
                    {error && <span className="block text-xs text-red-600 dark:text-red-300 mt-1.5">{error}</span>}
                  </Field>
                  <Btn type="submit" disabled={loading} className="w-full py-3">
                    {loading ? <Loader2 size={17} className="animate-spin" /> : null}
                    {loading ? "Sending reset link…" : "Send reset link"}
                  </Btn>
                </form>
              </div>
            )}
          </div>
        </div>
      </section>

      <aside className="relative hidden lg:flex flex-col justify-center overflow-hidden bg-surface p-10" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(700px_420px_at_85%_-10%,rgba(57,213,255,.26),transparent),radial-gradient(600px_420px_at_0%_110%,rgba(139,92,246,.3),transparent)]" />
        <div className="relative max-w-md">
          <span className="grid place-items-center w-14 h-14 rounded-2xl bg-gradient-to-br from-accent to-violet2 text-ink shadow-glow">
            <ShieldCheck size={26} />
          </span>
          <h2 className="font-display text-4xl font-extrabold leading-tight mt-6">
            Locked out? You&apos;ll be back in a minute.
          </h2>
          <ul className="mt-6 space-y-3 text-sm text-muted2">
            {[
              "We email a one-time, expiring reset link",
              "Your portfolio draft stays exactly as you left it",
              "Published pages stay live while you reset",
            ].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <CheckCircle2 size={16} className="text-accent shrink-0" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </main>
  );
}
