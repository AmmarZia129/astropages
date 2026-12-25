"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Globe2, Save } from "lucide-react";
import { Btn, Card, Field, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import CountrySelect from "./CountrySelect";
import { countryByCode, flagEmoji } from "@/lib/regional/countries";
import {
  browserTimezone, isValidTimezone, localDateInTimezone, nextOccasion,
  occasionsFor, seasonalExperience, timezoneOptions, type Occasion,
} from "@/lib/regional/seasonal";
import { fetchDetectedCountry, fetchOccasions } from "@/lib/regional/data";

/* Dashboard → Settings → Regional Preferences. Changes apply immediately
   (no logout), refresh seasonal greetings, and never touch portfolio content. */
export default function RegionalSettings() {
  const { regional, saveCountry, saveTimezone, toggleOccasion } = useApp();
  const toast = useToast();
  const [country, setCountry] = useState<string | null>(regional.countryCode);
  const [detected, setDetected] = useState<string | null>(null);
  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [busy, setBusy] = useState(false);
  const browserTz = useMemo(browserTimezone, []);
  const tz = regional.timezone || browserTz;

  useEffect(() => { setCountry(regional.countryCode); }, [regional.countryCode]);
  useEffect(() => {
    void fetchDetectedCountry().then((d) => setDetected(d.code)).catch(() => {});
    void fetchOccasions().then(setOccasions).catch(() => {});
  }, []);

  const saved = countryByCode(regional.countryCode);
  const detectedCountry = countryByCode(detected);
  const today = localDateInTimezone(tz);
  const exp = seasonalExperience(regional.countryCode, today, occasions, regional.disabledOccasions);
  const upcoming = nextOccasion(regional.countryCode, today, occasions, regional.disabledOccasions);
  const countryOccasions = occasions.filter((o) =>
    o.enabled && (o.country_code === "*" || o.country_code === regional.countryCode));
  const activeNow = occasionsFor(regional.countryCode, today, occasions, []);

  const save = async () => {
    if (!country) { toast("Please select your country.", "err"); return; }
    setBusy(true);
    const err = await saveCountry(country, "user_selected");
    setBusy(false);
    toast(err ?? `Country set to ${countryByCode(country)?.name}. Seasonal experience updated.`,
      err ? "err" : "ok");
  };

  return (
    <Card className="p-5 space-y-5" >
      <div>
        <h3 className="font-display font-bold inline-flex items-center gap-2">
          <Globe2 size={17} className="text-accent" />Regional Preferences
        </h3>
        <p className="text-sm text-muted2 mt-1 leading-relaxed">
          Your country personalizes seasonal greetings and celebrations in AstroPages.
          It is a preference, not proof of citizenship or residence — we store only
          this choice, never your IP address or precise location.
        </p>
      </div>

      {!saved && (
        <div className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-mist" role="note">
          You haven&apos;t chosen a country yet. Pick one below to personalize your
          seasonal experience — it&apos;s optional and changeable anytime.
        </div>
      )}

      <dl className="grid sm:grid-cols-3 gap-4 text-sm">
        <div>
          <dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Selected country</dt>
          <dd className="text-mist mt-0.5">{saved ? `${flagEmoji(saved.code)} ${saved.name} (${saved.code})` : "Not set"}</dd>
        </div>
        <div>
          <dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Detected country</dt>
          <dd className="text-mist mt-0.5">
            {detectedCountry ? `${flagEmoji(detectedCountry.code)} ${detectedCountry.name} (${detectedCountry.code})` : "Unavailable"}
          </dd>
        </div>
        <div>
          <dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Current experience</dt>
          <dd className="text-mist mt-0.5">
            {exp.emoji} {exp.greeting} · {exp.seasonLabel}
            {upcoming ? <span className="block text-xs text-muted2 mt-0.5">
              Next: {upcoming.occasion.name} in {upcoming.startsInDays} day{upcoming.startsInDays === 1 ? "" : "s"}
              {upcoming.occasion.approximate ? " (approx.)" : ""}</span> : null}
          </dd>
        </div>
      </dl>

      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-muted2 mb-1.5">
          Change country
        </span>
        <CountrySelect value={country} onChange={setCountry} />
        <span className="block text-xs text-muted2 mt-1.5">
          Your saved country always takes priority over automatic detection.
        </span>
      </div>
      <Btn onClick={() => void save()} disabled={busy || !country || country === regional.countryCode}>
        <Save size={15} />{busy ? "Saving…" : "Save country"}
      </Btn>

      <Field label="Time zone" hint={`Browser time zone: ${browserTz}. Seasonal dates use your local date.`}>
        <select className={inputCls} value={tz} aria-label="Time zone"
          onChange={(e) => {
            const v = e.target.value;
            if (isValidTimezone(v)) void saveTimezone(v === browserTz ? null : v)
              .then(() => toast(`Time zone set to ${v}.`));
          }}>
          {timezoneOptions().map((z) => <option key={z} value={z}>{z}</option>)}
        </select>
      </Field>

      {saved && countryOccasions.length > 0 && (
        <div>
          <h4 className="font-display font-bold text-sm">Celebrations shown to you</h4>
          <p className="text-xs text-muted2 mt-1">
            Choose which occasions appear in your seasonal greeting. Nothing is
            assumed about your beliefs — switch any of them off.
          </p>
          <ul className="mt-3 space-y-2">
            {countryOccasions.map((o) => {
              const on = !regional.disabledOccasions.includes(o.id);
              const live = activeNow.some((a) => a.occasion.id === o.id && a.active);
              return (
                <li key={o.id} className="flex items-center gap-3 rounded-xl border border-border px-3.5 py-2.5">
                  <span aria-hidden="true">{o.emoji}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium text-mist truncate">{o.name}</span>
                    <span className="block text-xs text-muted2 truncate">
                      {o.greeting}{o.approximate ? " · lunar date approximate" : ""}{live ? " · happening now" : ""}
                    </span>
                  </span>
                  <input type="checkbox" checked={on} className="w-4 h-4 accent-violet-600 shrink-0"
                    aria-label={`Show ${o.name}`}
                    onChange={(e) => void toggleOccasion(o.id, e.target.checked)} />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}
