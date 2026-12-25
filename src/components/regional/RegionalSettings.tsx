"use client";
import React, { useEffect, useMemo, useState } from "react";
import { CalendarDays, Eye, Globe2, MapPin, Sparkles, X } from "lucide-react";
import { Btn, Card, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import CountrySelect from "./CountrySelect";
import SeasonalEffects from "./SeasonalEffects";
import { countryByCode, flagEmoji } from "@/lib/regional/countries";
import {
  browserTimezone, calendarEntries, formatDateRange, humanTimezone,
  isValidTimezone, localDateInTimezone, seasonWindow, seasonalExperience,
  timezoneOptions, type CalendarEntry, type Occasion,
} from "@/lib/regional/seasonal";
import {
  closePreview, effectForOccasion, effectForSeason, openPreview,
  type EffectSpec, type PreviewState,
} from "@/lib/regional/effects";
import { fetchDetectedCountry, fetchOccasions } from "@/lib/regional/data";
import {
  deleteStoredLocation, fetchStoredLocation, readConsent, writeConsent,
} from "@/lib/regional/location-client";

/* Seasonal Experience Dashboard (Settings → Regional Preferences).
   Answers three questions at a glance: where am I based, what am I seeing
   now, what's coming next. Calendar is fully dynamic from the regional
   occasion calendar + local date; previews are temporary overlays of the
   real effects and never change the calendar or preferences. */
interface PreviewItem { title: string; greeting: string; emoji: string;
  spec: EffectSpec; dates: string }
const daysLabel = (e: CalendarEntry) => e.state === "active"
  ? `Active now · ${e.daysLeft} day${e.daysLeft === 1 ? "" : "s"} left`
  : e.daysRemaining === 1 ? "Starts tomorrow" : `In ${e.daysRemaining} days`;

export default function RegionalSettings() {
  const { regional, saveCountry, saveTimezone, toggleOccasion } = useApp();
  const toast = useToast();
  const [country, setCountry] = useState<string | null>(regional.countryCode);
  const [detected, setDetected] = useState<string | null>(null);
  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [busy, setBusy] = useState(false);
  const [changing, setChanging] = useState(false);
  const [fixingTz, setFixingTz] = useState(false);
  const [preview, setPreview] = useState<PreviewState<PreviewItem>>(closePreview());
  const [storedLoc, setStoredLoc] = useState<Awaited<ReturnType<typeof fetchStoredLocation>>>(null);
  const [locBusy, setLocBusy] = useState(false);
  const [consent, setConsent] = useState<string | null>(null);
  const browserTz = useMemo(browserTimezone, []);
  const tz = regional.timezone || browserTz;

  useEffect(() => { setCountry(regional.countryCode); }, [regional.countryCode]);
  useEffect(() => {
    void fetchDetectedCountry().then((d) => setDetected(d.code)).catch(() => {});
    void fetchOccasions().then(setOccasions).catch(() => {});
    void fetchStoredLocation().then(setStoredLoc).catch(() => {});
    setConsent(readConsent()?.choice ?? null);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPreview(closePreview()); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const saved = countryByCode(regional.countryCode);
  const basedIn = saved ?? countryByCode(detected);
  const today = localDateInTimezone(tz);
  const exp = seasonalExperience(regional.countryCode ?? detected, today,
    occasions, regional.disabledOccasions);
  const win = seasonWindow(regional.countryCode ?? detected, today);
  const entries = calendarEntries(regional.countryCode ?? detected, today,
    occasions, regional.disabledOccasions);
  const timeline = entries.filter((e) => e.userEnabled);
  const activeEntry = timeline.find((e) => e.state === "active") ?? null;
  const upcoming = timeline.filter((e) => e.state === "upcoming");
  const next = upcoming[0] ?? null;
  const disabled = entries.filter((e) => !e.userEnabled);
  const activeSpec = activeEntry ? effectForOccasion(activeEntry.occasion)
    : effectForSeason(exp.season);

  const save = async () => {
    if (!country) { toast("Please select your country.", "err"); return; }
    setBusy(true);
    const err = await saveCountry(country, "user_selected");
    setBusy(false);
    if (!err) setChanging(false);
    toast(err ?? `Location set to ${countryByCode(country)?.name}. Seasonal experience updated.`,
      err ? "err" : "ok");
  };
  const previewEntry = (e: CalendarEntry) => setPreview(openPreview({
    title: e.occasion.name, greeting: e.occasion.greeting, emoji: e.occasion.emoji,
    spec: effectForOccasion(e.occasion),
    dates: `${formatDateRange(e.start, e.end)}${e.occasion.approximate ? " (approx.)" : ""} · ${daysLabel(e)}`,
  }));
  const previewSeason = () => setPreview(openPreview({
    title: `${exp.seasonLabel} experience`, greeting: exp.greeting, emoji: exp.emoji,
    spec: effectForSeason(exp.season), dates: formatDateRange(win.start, win.end),
  }));

  return (
    <div className="space-y-5">
      {/* Header + status */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-display font-bold text-lg inline-flex items-center gap-2 flex-1">
            <Sparkles size={18} className="text-accent" />Seasonal Experience
          </h3>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold text-mist">
            <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
            Automatic mode
          </span>
        </div>
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4 text-sm">
          <div>
            <dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Based in</dt>
            <dd className="text-mist mt-0.5 font-medium">
              {basedIn ? `${flagEmoji(basedIn.code)} ${basedIn.name}` : "Not set yet"}
            </dd>
            <dd className="text-xs text-muted2">{humanTimezone(tz, today)}</dd>
          </div>
          <div>
            <dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Seeing now</dt>
            <dd className="text-mist mt-0.5 font-medium">{exp.emoji} {activeEntry?.occasion.name ?? exp.seasonLabel}</dd>
            <dd className="text-xs text-muted2">{activeSpec.label}</dd>
          </div>
          <div>
            <dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Coming next</dt>
            <dd className="text-mist mt-0.5 font-medium">
              {next ? `${next.occasion.emoji} ${next.occasion.name}` : "—"}
            </dd>
            <dd className="text-xs text-muted2">{next ? daysLabel(next) : "Nothing scheduled"}</dd>
          </div>
          <div>
            <dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Effects</dt>
            <dd className="text-mist mt-0.5 font-medium">
              {timeline.length} celebration{timeline.length === 1 ? "" : "s"} on
            </dd>
            <dd className="text-xs text-muted2">
              {disabled.length ? `Off: ${disabled.map((d) => d.occasion.name).join(", ")}` : "None disabled"}
            </dd>
          </div>
        </dl>

        {/* Location row */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 pt-4 border-t border-border text-sm">
          <span className="inline-flex items-center gap-1.5 text-mist">
            <MapPin size={15} className="text-accent" />
            {basedIn ? `${flagEmoji(basedIn.code)} ${basedIn.name}` : "Choose your country"}
            {saved ? <span className="text-xs text-muted2">(saved)</span>
              : detected ? <span className="text-xs text-muted2">(detected)</span> : null}
          </span>
          <span className="text-muted2">{humanTimezone(tz, today)}</span>
          <button type="button" className="text-accent font-medium hover:underline"
            onClick={() => setChanging((v) => !v)}>
            {changing ? "Cancel" : "Change location"}
          </button>
          <button type="button" className="text-muted2 hover:underline text-xs"
            onClick={() => setFixingTz((v) => !v)}>
            Time zone wrong?
          </button>
        </div>
        {(changing || !basedIn) && (
          <div className="mt-3 space-y-2">
            <CountrySelect value={country} onChange={setCountry} />
            <p className="text-xs text-muted2">
              Your saved country always takes priority over automatic detection.
              It personalizes seasons only — it is not proof of citizenship or residence.
            </p>
            <Btn onClick={() => void save()} disabled={busy || !country || country === regional.countryCode}>
              {busy ? "Saving…" : "Save location"}
            </Btn>
          </div>
        )}
        {fixingTz && (
          <div className="mt-3">
            <select className={inputCls} value={tz} aria-label="Correct time zone"
              onChange={(e) => {
                const v = e.target.value;
                if (isValidTimezone(v)) void saveTimezone(v === browserTz ? null : v)
                  .then(() => { setFixingTz(false); toast(`Time zone set to ${humanTimezone(v)}.`); });
              }}>
              {timezoneOptions().map((z) => <option key={z} value={z}>{humanTimezone(z, today)}</option>)}
            </select>
          </div>
        )}
      </Card>

      {/* Active experience hero */}
      <div className="relative overflow-hidden rounded-2xl border border-accent/25 bg-gradient-to-br from-accent/15 via-violet2/10 to-transparent p-6">
        <SeasonalEffects spec={activeSpec} />
        <div className="relative">
          <p className="text-xs uppercase tracking-wider font-semibold text-muted2">
            Active now · {activeSpec.label}
          </p>
          <p className="font-display font-bold text-2xl text-mist mt-1">
            {exp.emoji} {exp.greeting}
          </p>
          <p className="text-sm text-muted2 mt-1">
            {activeEntry
              ? `${activeEntry.occasion.name} · ${formatDateRange(activeEntry.start, activeEntry.end)}${activeEntry.occasion.approximate ? " (approx.)" : ""} · ${daysLabel(activeEntry)}`
              : `${exp.seasonLabel} in ${basedIn?.name ?? "your region"} · ${formatDateRange(win.start, win.end)}`}
          </p>
          <Btn variant="ghost" className="mt-4"
            onClick={() => activeEntry ? previewEntry(activeEntry) : previewSeason()}>
            <Eye size={15} />Preview effects
          </Btn>
        </div>
      </div>

      {/* Upcoming timeline */}
      <Card className="p-5">
        <h4 className="font-display font-bold inline-flex items-center gap-2">
          <CalendarDays size={16} className="text-accent" />Upcoming celebrations
        </h4>
        {upcoming.length ? (
          <ol className="mt-4 space-y-3">
            {upcoming.map((e) => (
              <li key={e.occasion.id}
                className="relative flex gap-4 rounded-2xl border border-border bg-gradient-to-r from-accent/5 to-transparent px-4 py-3.5 overflow-hidden">
                <span aria-hidden="true" className="text-3xl leading-none mt-0.5">{e.occasion.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-mist">{e.occasion.name}
                    <span className="ml-2 text-xs font-medium text-accent">{daysLabel(e)}</span>
                  </p>
                  <p className="text-xs text-muted2 mt-0.5">
                    {formatDateRange(e.start, e.end)}{e.occasion.approximate ? " · date approximate" : ""}
                    {" "}· {effectForOccasion(e.occasion).label} · “{e.occasion.greeting}”
                  </p>
                </div>
                <button type="button" onClick={() => previewEntry(e)}
                  className="self-center shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-mist hover:bg-muted">
                  <Eye size={13} />Preview
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted2 mt-3">
            No upcoming celebrations for {basedIn?.name ?? "your country"} yet —
            seasonal greetings still follow your local season automatically.
          </p>
        )}
      </Card>

      {/* Celebration preferences */}
      {entries.length > 0 && (
        <Card className="p-5">
          <h4 className="font-display font-bold inline-flex items-center gap-2">
            <Globe2 size={16} className="text-accent" />Celebrations shown to you
          </h4>
          <p className="text-xs text-muted2 mt-1">
            Relevant to {basedIn?.name ?? "your country"} only. Nothing is assumed
            about your beliefs — switch any of them off, including religious occasions.
          </p>
          <div className="grid sm:grid-cols-2 gap-3 mt-4">
            {entries.map((e) => (
              <div key={e.occasion.id}
                className={`rounded-2xl border px-4 py-3.5 ${e.userEnabled ? "border-border" : "border-border opacity-60"}`}>
                <div className="flex items-start gap-3">
                  <span aria-hidden="true" className="text-2xl leading-none">{e.occasion.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-mist">{e.occasion.name}</p>
                    <p className="text-xs text-muted2 mt-0.5 leading-relaxed">{e.description}</p>
                    <p className="text-xs text-muted2 mt-1">{daysLabel(e)}</p>
                  </div>
                  <input type="checkbox" checked={e.userEnabled}
                    className="w-4 h-4 accent-violet-600 shrink-0 mt-1"
                    aria-label={`Show ${e.occasion.name}`}
                    onChange={(ev) => void toggleOccasion(e.occasion.id, ev.target.checked)} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Detected location data */}
      <Card className="p-5">
        <h4 className="font-display font-bold text-sm">Detected location data</h4>
        <p className="text-xs text-muted2 mt-1 leading-relaxed">
          {storedLoc
            ? <>Stored: {storedLoc.country_code ? `${flagEmoji(storedLoc.country_code)} ` : ""}
                {[storedLoc.city, storedLoc.region, storedLoc.country_name].filter(Boolean).join(", ") || "Unknown"}
                {" "}· via {storedLoc.detection_method === "gps" ? "GPS (rounded to ~100 m)" : "approximate network location"}
                {" "}· updated {new Date(storedLoc.updated_at).toLocaleDateString()}.
                Coordinates are never shown to other users; admins see counts only.</>
            : consent === "dismissed"
              ? "You declined location detection, so no location data is stored for this browser."
              : "No detected location is stored for this browser yet."}
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <Btn variant="ghost" disabled={locBusy || !storedLoc}
            onClick={() => {
              if (!window.confirm("Delete your stored location data? Seasonal personalization will fall back to your saved country.")) return;
              setLocBusy(true);
              void deleteStoredLocation().then((done) => {
                setLocBusy(false);
                if (done) { setStoredLoc(null); toast("Location data deleted."); }
                else toast("Could not delete location data. Try again.", "err");
              });
            }}>
            {locBusy ? "Deleting…" : "Delete my location data"}
          </Btn>
          {consent && consent !== "dismissed" && (
            <Btn variant="ghost" disabled={locBusy}
              onClick={() => {
                writeConsent("dismissed"); setConsent("dismissed");
                toast("Location detection off for this browser. Stored data is unchanged — delete it above if you wish.");
              }}>
              Turn off detection
            </Btn>
          )}
        </div>
      </Card>

      {/* Temporary preview overlay — never changes calendar or preferences */}
      {preview.previewing && (
        <div role="dialog" aria-modal="true" aria-label={`Preview ${preview.previewing.title}`}
          className="fixed inset-0 z-[80] grid place-items-center bg-black/60 p-4"
          onClick={() => setPreview(closePreview())}>
          <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-accent/30 bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}>
            <div className="relative h-72 bg-gradient-to-br from-accent/20 via-violet2/15 to-transparent">
              <SeasonalEffects spec={preview.previewing.spec} density={1.4} />
              <div className="relative h-full grid place-items-center text-center px-6">
                <div>
                  <p className="text-5xl" aria-hidden="true">{preview.previewing.emoji}</p>
                  <p className="font-display font-bold text-2xl text-mist mt-2">
                    {preview.previewing.greeting}
                  </p>
                  <p className="text-sm text-muted2 mt-1">
                    {preview.previewing.title} · {preview.previewing.spec.label}
                  </p>
                  <p className="text-xs text-muted2 mt-0.5">{preview.previewing.dates}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 px-5 py-4">
              <p className="flex-1 text-xs text-muted2">
                Temporary preview — this does not activate the experience or change your calendar.
              </p>
              <Btn variant="ghost" onClick={() => setPreview(closePreview())}>
                <X size={15} />Close preview
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
