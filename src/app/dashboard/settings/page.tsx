"use client";
import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Crown, LogOut, ShieldAlert, FlaskConical, Save } from "lucide-react";
import Shell from "@/components/dashboard/Shell";
import { Btn, Card, Field, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import ThemeToggle from "@/components/theme/ThemeToggle";
import RegionalSettings from "@/components/regional/RegionalSettings";
import Reveal from "@/components/Reveal";
import { staggerDelay } from "@/lib/reveal";

const fmt = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
};

export default function SettingsPage() {
  const { user, plan, role, proExpires, data, setData, demo, setDemoPlan, signOut, settings, regional, setSpecialEffects } = useApp();
  const toast = useToast();
  const router = useRouter();
  const [name, setName] = useState(data.name);
  const [signingOut, setSigningOut] = useState(false);
  const touched = useRef(false);

  useEffect(() => { if (!touched.current) setName(data.name); }, [data.name]);

  const expiry = fmt(proExpires);
  const nameValid = name.trim().length >= 2 && name.trim().length <= 80;
  const nameDirty = name.trim() !== data.name;

  const saveName = () => {
    if (!nameValid) { toast("Name must be between 2 and 80 characters.", "err"); return; }
    setData({ ...data, name: name.trim() });
    touched.current = false;
    toast("Name updated. Republish to show it on your live page.");
  };

  const onSignOut = async () => {
    setSigningOut(true);
    await signOut();
    toast("Signed out.");
    router.push("/login");
  };

  return (
    <Shell title="Settings">
      <div className="max-w-3xl space-y-5">
        <div>
          <h2 className="font-display font-bold text-xl">Account settings</h2>
          <p className="text-sm text-muted2 mt-0.5">Your account, plan and display name.</p>
        </div>

        <Reveal type="rise" delay={staggerDelay(0)}>        <Card className="p-5">
          <h3 className="font-display font-bold mb-4">Account</h3>
          <dl className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Email</dt>
              <dd className="text-mist mt-0.5 break-all">{user?.email ?? "Not signed in"}</dd>
            </div>
            <div>
              <dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Plan</dt>
              <dd className="mt-0.5">
                {plan === "pro"
                  ? <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 text-amber-700 dark:text-amber-300 px-3 py-1 text-xs font-bold"><Crown size={13} />Pro</span>
                  : <span className="inline-flex items-center rounded-full bg-muted text-muted2 px-3 py-1 text-xs font-bold">Free</span>}
              </dd>
            </div>
            <div>
              <dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Pro expiry</dt>
              <dd className="text-mist mt-0.5">
                {plan === "pro" ? (expiry ? `Active until ${expiry}` : "Active (no expiry set)") : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Role</dt>
              <dd className="text-mist mt-0.5 capitalize">{role}</dd>
            </div>
          </dl>
          {plan !== "pro" && (
            <div className="mt-5"><Btn href="/dashboard/upgrade"><Crown size={15} />Upgrade to Pro — ${settings.plans.pro_price_usd}/month</Btn></div>
          )}
        </Card></Reveal>

        <Reveal type="left" delay={staggerDelay(1)}>        <Card className="p-5 space-y-4">
          <div>
            <h3 className="font-display font-bold">Appearance</h3>
            <p className="text-sm text-muted2 mt-0.5">Theme for the AstroPages app. Your published portfolio keeps its own appearance, set in Appearance.</p>
          </div>
          <ThemeToggle />
          <div className="flex items-start justify-between gap-4 pt-4 border-t border-border">
            <div>
              <p className="text-sm font-semibold text-mist" id="special-effects-label">Special Effects</p>
              <p className="text-sm text-muted2 mt-0.5">
                Enjoy automatic seasonal decorations across AstroPages.
              </p>
            </div>
            <button type="button" role="switch" aria-checked={regional.specialEffects}
              aria-labelledby="special-effects-label"
              onClick={() => void setSpecialEffects(!regional.specialEffects)}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${regional.specialEffects ? "bg-accent" : "bg-muted"}`}>
              <span aria-hidden="true"
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${regional.specialEffects ? "left-6" : "left-1"}`} />
            </button>
          </div>
        </Card></Reveal>

        <RegionalSettings />

        <Reveal type="right" delay={staggerDelay(2)}>        <Card className="p-5 space-y-4">
          <h3 className="font-display font-bold">Display name</h3>
          <Field label="Name shown on your portfolio" hint="This is the name in your portfolio hero and page title.">
            <input className={inputCls} value={name} maxLength={80}
              onChange={(e) => { touched.current = true; setName(e.target.value); }}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); saveName(); } }}
              placeholder="Your name" />
          </Field>
          {!nameValid && name.length > 0 && <p className="text-sm text-red-600 dark:text-red-300">Name must be between 2 and 80 characters.</p>}
          <Btn onClick={saveName} disabled={!nameValid || !nameDirty}><Save size={15} />Save name</Btn>
        </Card></Reveal>

        {demo && (
          <Reveal type="left" delay={staggerDelay(3)}>          <Card className="p-5 border-dashed">
            <h3 className="font-display font-bold inline-flex items-center gap-2"><FlaskConical size={17} className="text-accent" />Demo mode</h3>
            <p className="text-sm text-muted2 mt-1.5 leading-relaxed">
              This deployment has no Supabase backend configured, so accounts and data live only in this browser.
              Use this labelled toggle to preview Free vs Pro behaviour — it is not a real subscription and no payment is involved.
            </p>
            <div className="inline-flex rounded-xl border border-border overflow-hidden mt-4" role="group" aria-label="Demo plan">
              {(["free", "pro"] as const).map((p) => (
                <button key={p} type="button" aria-pressed={plan === p}
                  onClick={() => { setDemoPlan(p); toast(`Demo plan set to ${p === "pro" ? "Pro" : "Free"}.`); }}
                  className={`px-4 py-2 text-sm font-medium capitalize ${plan === p ? "bg-accent/20 text-accent" : "text-muted2 hover:bg-muted"}`}>
                  {p}
                </button>
              ))}
            </div>
          </Card></Reveal>
        )}

        <Reveal type="right" delay={staggerDelay(3)}>        <Card className="p-5">
          <h3 className="font-display font-bold mb-2">Session</h3>
          <p className="text-sm text-muted2 mb-4">Sign out of AstroPages on this device. Your saved draft stays on your account{demo ? " in this browser" : ""}.</p>
          <Btn variant="ghost" onClick={onSignOut} disabled={signingOut}>
            <LogOut size={15} />{signingOut ? "Signing out…" : "Sign out"}
          </Btn>
        </Card></Reveal>

        <Reveal type="left" delay={staggerDelay(3)}>        <Card className="p-5 border-red-500/30">
          <h3 className="font-display font-bold text-red-600 dark:text-red-300 inline-flex items-center gap-2"><ShieldAlert size={17} />Danger zone</h3>
          <p className="text-sm text-muted2 mt-2 leading-relaxed">
            Account deletion is not self-service yet, so this button is disabled rather than pretending to work.
            {demo
              ? " In demo mode your data exists only in this browser — clearing this site's browser storage removes it, and an admin would handle deletion on a real deployment."
              : " Deleting an account requires an administrator using the Supabase Auth admin API (it must remove your auth user, profile, portfolio and published page together). Contact the AstroPages admin to request deletion."}
          </p>
          <button type="button" disabled aria-disabled="true"
            className="mt-4 rounded-xl px-5 py-2.5 text-sm font-semibold bg-red-500/20 text-red-600 dark:text-red-300/60 cursor-not-allowed">
            Delete account (admin only)
          </button>
        </Card></Reveal>
      </div>
    </Shell>
  );
}
