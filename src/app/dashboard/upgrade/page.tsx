"use client";
import React, { useState } from "react";
import { Check, Crown, Clock, CheckCircle2, XCircle, Send, Landmark } from "lucide-react";
import Shell from "@/components/dashboard/Shell";
import { Btn, Card, Field, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import { isProActive } from "@/lib/utilities/logic";
import { upgradeSchema } from "@/lib/validation/schemas";

const FREE_FEATURES = [
  "5 free templates, light & dark",
  "Full portfolio editor with live preview",
  "Projects, skills, education & experience sections",
  "Accent, background and font presets",
  "Publish at your own AstroPages URL",
];
const PRO_FEATURES = [
  "Everything in Free",
  "All 7 premium templates",
  "Custom accent and background colours",
  "Reorder portfolio sections",
  "A more distinctive, premium identity",
];
const METHODS: { value: "bank" | "easypaisa" | "jazzcash" | "other"; label: string }[] = [
  { value: "bank", label: "Bank transfer" },
  { value: "easypaisa", label: "Easypaisa" },
  { value: "jazzcash", label: "JazzCash" },
  { value: "other", label: "Other" },
];

const fmt = (iso?: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
};

export default function UpgradePage() {
  const { plan, proExpires, myRequest, submitUpgrade, demo, user, settings } = useApp();
  const proPrice = `$${settings.plans.pro_price_usd}`;
  const toast = useToast();
  const [method, setMethod] = useState<"bank" | "easypaisa" | "jazzcash" | "other">("easypaisa");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pro = isProActive(plan, proExpires);
  const expiry = fmt(proExpires);
  const pending = myRequest?.status === "pending";

  const submit = async () => {
    const parsed = upgradeSchema.safeParse({ method, note: note.trim() || undefined });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form and try again.");
      return;
    }
    setError(null);
    setBusy(true);
    const err = await submitUpgrade(parsed.data.method, parsed.data.note ?? "");
    setBusy(false);
    if (err) { setError(err); toast(err, "err"); }
    else toast("Upgrade request submitted. We will confirm payment details with you.");
  };

  const statusBadge = myRequest && (
    myRequest.status === "pending"
      ? <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 text-amber-700 dark:text-amber-300 px-3 py-1.5 text-xs font-bold"><Clock size={13} />Pending review</span>
      : myRequest.status === "approved"
        ? <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 px-3 py-1.5 text-xs font-bold"><CheckCircle2 size={13} />Approved</span>
        : <span className="inline-flex items-center gap-1.5 rounded-full bg-red-400/15 text-red-600 dark:text-red-300 px-3 py-1.5 text-xs font-bold"><XCircle size={13} />Rejected</span>
  );

  return (
    <Shell title="Upgrade to Pro">
      <div className="max-w-4xl space-y-6">
        <div>
          <h2 className="font-display font-bold text-xl">AstroPages Pro</h2>
          <p className="text-sm text-muted2 mt-0.5">Premium templates and advanced customisation for {proPrice}/month.</p>
        </div>

        {pro && (
          <Card className="p-5 border-amber-400/40">
            <p className="font-display font-bold text-lg inline-flex items-center gap-2 text-amber-700 dark:text-amber-300"><Crown size={20} />You are on Pro</p>
            <p className="text-sm text-muted2 mt-1.5">
              {expiry ? `Your Pro plan is active until ${expiry}.` : "Your Pro plan is active with no expiry date set."}
              {demo && " (Demo mode: this plan was set with the demo toggle, not a real payment.)"}
            </p>
            <div className="flex flex-wrap gap-3 mt-4">
              <Btn href="/dashboard/templates">Browse Pro templates</Btn>
              <Btn variant="ghost" href="/dashboard/appearance">Advanced appearance</Btn>
            </div>
          </Card>
        )}

        {/* Plan comparison */}
        <div className="grid md:grid-cols-2 gap-5">
          <Card className={`p-6 ${!pro ? "border-accent/50" : ""}`}>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-lg">Free</h3>
              {!pro && <span className="rounded-full bg-accent/15 text-accent px-2.5 py-0.5 text-[11px] font-bold uppercase">Current plan</span>}
            </div>
            <p className="font-display text-3xl font-extrabold mt-3">$0<span className="text-sm font-medium text-muted2"> / forever</span></p>
            <ul className="space-y-2.5 mt-5 text-sm text-muted2">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex gap-2.5"><Check size={16} className="text-emerald-400 shrink-0 mt-0.5" />{f}</li>
              ))}
            </ul>
          </Card>

          <Card className={`p-6 ${pro ? "border-amber-400/50" : "border-violet2/50"}`}>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-lg inline-flex items-center gap-2"><Crown size={18} className="text-amber-700 dark:text-amber-300" />Pro</h3>
              {pro && <span className="rounded-full bg-amber-400/15 text-amber-700 dark:text-amber-300 px-2.5 py-0.5 text-[11px] font-bold uppercase">Current plan</span>}
            </div>
            <p className="font-display text-3xl font-extrabold mt-3">{proPrice}<span className="text-sm font-medium text-muted2"> / month</span></p>
            <ul className="space-y-2.5 mt-5 text-sm text-muted2">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex gap-2.5"><Check size={16} className="text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />{f}</li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Existing request status */}
        {myRequest && (
          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-display font-bold">Your latest upgrade request</h3>
              {statusBadge}
            </div>
            <dl className="grid sm:grid-cols-3 gap-3 mt-4 text-sm">
              <div><dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Method</dt><dd className="text-mist mt-0.5">{METHODS.find((m) => m.value === myRequest.method)?.label ?? myRequest.method}</dd></div>
              <div><dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Submitted</dt><dd className="text-mist mt-0.5">{fmt(myRequest.created_at) ?? "—"}</dd></div>
              <div><dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Decided</dt><dd className="text-mist mt-0.5">{fmt(myRequest.decided_at) ?? "Awaiting review"}</dd></div>
            </dl>
            {myRequest.note && <p className="text-sm text-muted2 mt-3">Your note: <span className="text-mist">{myRequest.note}</span></p>}
            {myRequest.status === "approved" && fmt(myRequest.pro_expires_at) && (
              <p className="text-sm text-emerald-700 dark:text-emerald-300 mt-3">Pro active until {fmt(myRequest.pro_expires_at)}.</p>
            )}
            {myRequest.status === "rejected" && (
              <p className="text-sm text-muted2 mt-3">This request was not approved — usually because payment could not be verified. You can submit a new request below.</p>
            )}
          </Card>
        )}

        {/* Manual payment + request form */}
        {!pro && (
          <Card className="p-6 space-y-5">
            <div>
              <h3 className="font-display font-bold text-lg inline-flex items-center gap-2"><Landmark size={18} className="text-accent" />How manual payment works</h3>
              <ol className="list-decimal ml-5 mt-3 space-y-1.5 text-sm text-muted2 leading-relaxed">
                <li>Submit the request form below with your preferred payment method.</li>
                <li>We confirm the payment details for that method (bank transfer, Easypaisa or JazzCash) — <span className="text-mist">AstroPages never collects card details on this page.</span></li>
                <li>You send {proPrice} (USD) and share the transaction reference.</li>
                <li>An admin verifies the payment and activates Pro on your account for one month. Your status above updates when it is decided.</li>
              </ol>
              {demo && <p className="text-sm text-amber-700 dark:text-amber-300 mt-3">Demo mode: submitting stores the request in this browser only, so you can see the full flow. No real payment is taken.</p>}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Payment method">
                <select className={inputCls} value={method} onChange={(e) => setMethod(e.target.value as typeof method)}>
                  {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </Field>
              <Field label="Account email">
                <input className={inputCls} value={user?.email ?? ""} disabled placeholder="Sign in first" />
              </Field>
            </div>
            <Field label="Note (optional)" hint="Transaction reference, sender name/number, or anything that helps us verify your payment. Max 500 characters.">
              <textarea className={inputCls} rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Paid via Easypaisa, transaction ID 123456789" />
            </Field>
            {error && <p className="text-sm text-red-600 dark:text-red-300" role="alert">{error}</p>}
            <div className="flex flex-wrap items-center gap-3">
              <Btn onClick={submit} disabled={busy || pending}>
                <Send size={15} />{busy ? "Submitting…" : pending ? "Request pending review" : "Submit upgrade request"}
              </Btn>
              {pending && <span className="text-sm text-muted2">You already have a request awaiting review — no need to submit another.</span>}
            </div>
          </Card>
        )}
      </div>
    </Shell>
  );
}
