"use client";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useApp } from "@/lib/store";
import { flagEmoji, resolveCountryPreference } from "@/lib/regional/countries";
import { browserTimezone, localDateInTimezone, seasonalExperience, type Occasion } from "@/lib/regional/seasonal";
import { fetchDetectedCountry, fetchOccasions } from "@/lib/regional/data";
import { storedDetectedCountry } from "@/lib/regional/location-client";
import { effectForOccasion, effectForSeason } from "@/lib/regional/effects";
import SeasonalEffects from "./SeasonalEffects";

/* Subtle seasonal greeting for dashboard + landing. Saved country preference
   always wins; detection only fills the gap for visitors. Dismissible per
   occasion/season; no animation beyond a fade, so reduced-motion is safe.
   Public portfolio pages are never affected. */
export default function SeasonalBanner({ variant = "dashboard" }: { variant?: "dashboard" | "landing" }) {
  const { regional, settings, user } = useApp();
  const [detected, setDetected] = useState<string | null>(null);
  const [occasions, setOccasions] = useState<Occasion[] | null>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => { void fetchOccasions().then(setOccasions).catch(() => setOccasions([])); }, []);
  useEffect(() => {
    if (regional.countryCode) return; // saved preference always wins
    // Consented stored detection (GPS beats IP) first, then live IP lookup.
    const stored = storedDetectedCountry();
    if (stored) { setDetected(stored); return; }
    void fetchDetectedCountry().then((d) => setDetected(d.code));
  }, [regional.countryCode]);

  const resolved = resolveCountryPreference({
    saved: regional.countryCode, detected,
    fallback: settings.regional?.fallback_country || null,
  });
  const tz = regional.timezone || browserTimezone();
  const exp = useMemo(
    () => seasonalExperience(resolved.code, localDateInTimezone(tz),
      occasions ?? undefined, regional.disabledOccasions),
    [resolved.code, tz, occasions, regional.disabledOccasions],
  );
  const key = `astropages:seasonal-dismissed:${exp.occasion?.occasion.id ?? exp.season}:${resolved.code ?? ""}:${new Date().getFullYear()}`;
  useEffect(() => {
    try { setDismissed(localStorage.getItem(key) === "1"); } catch { setDismissed(false); }
  }, [key]);

  if (!resolved.code || dismissed || occasions === null) return null;
  const occ = exp.occasion;
  const when = occ && !occ.active
    ? occ.startsInDays === 1 ? "tomorrow" : `in ${occ.startsInDays} days` : null;
  return (
    <div role="status"
      className={`relative overflow-hidden rounded-2xl border border-accent/25 bg-gradient-to-r from-accent/10 via-violet2/10 to-transparent px-5 py-4 ${variant === "landing" ? "mx-auto max-w-7xl mt-6" : "mb-6"}`}>
      <SeasonalEffects density={0.55}
        spec={occ?.active ? effectForOccasion(occ.occasion) : effectForSeason(exp.season)} />
      <div className="relative flex items-start gap-3.5 pr-8">
        <span aria-hidden="true" className="text-2xl leading-none mt-0.5">{exp.emoji}</span>
        <div className="min-w-0">
          <p className="font-display font-bold text-mist">
            {exp.greeting}{when ? <span className="font-normal text-muted2"> — {occ!.occasion.name} {when}</span> : null}
          </p>
          <p className="text-sm text-muted2 mt-0.5">
            {flagEmoji(resolved.code)} {exp.country?.name} · {exp.seasonLabel}
            {occ?.occasion.approximate && occ.active ? " · date approximate" : ""}
            {user && variant === "dashboard" && (
              <> · <Link href="/dashboard/settings" className="text-accent font-medium hover:underline">Regional preferences</Link></>
            )}
          </p>
        </div>
      </div>
      <button type="button" aria-label="Dismiss seasonal greeting"
        onClick={() => { try { localStorage.setItem(key, "1"); } catch {} setDismissed(true); }}
        className="absolute right-3 top-3 p-1.5 rounded-lg text-muted2 hover:bg-muted hover:text-mist">
        <X size={16} />
      </button>
    </div>
  );
}
