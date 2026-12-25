"use client";
import React, { useEffect, useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { Btn, Card, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import CountrySelect from "./CountrySelect";
import { countryByCode, flagEmoji } from "@/lib/regional/countries";
import {
  browserTimezone, humanTimezone, isValidTimezone, localDateInTimezone,
  timezoneOptions, type Occasion,
} from "@/lib/regional/seasonal";
import { resolveActiveSeasonal } from "@/lib/regional/effects";
import { fetchDetectedCountry, fetchOccasions } from "@/lib/regional/data";
import {
  deleteStoredLocation, fetchStoredLocation, readConsent, writeConsent,
} from "@/lib/regional/location-client";

/* Regional Preferences — intentionally minimal: country + flag, region when
   available, human-readable timezone, and one short seasonal greeting.
   Seasonal effects themselves are automatic everywhere (global layer in
   the root layout); the single on/off control is Settings → Appearance →
   Special Effects. No calendars, countdowns, previews, or per-celebration
   toggles here. */
export default function RegionalSettings() {
  const { regional, saveCountry, saveTimezone, settings } = useApp();
  const toast = useToast();
  const [country, setCountry] = useState<string | null>(regional.countryCode);
  const [detected, setDetected] = useState<{ code: string | null; region?: string | null; city?: string | null }>({ code: null });
  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [busy, setBusy] = useState(false);
  const [changing, setChanging] = useState(false);
  const [fixingTz, setFixingTz] = useState(false);
  const [storedLoc, setStoredLoc] = useState<Awaited<ReturnType<typeof fetchStoredLocation>>>(null);
  const [locBusy, setLocBusy] = useState(false);
  const [consent, setConsent] = useState<string | null>(null);
  const browserTz = useMemo(browserTimezone, []);
  const tz = regional.timezone || browserTz;

  useEffect(() => { setCountry(regional.countryCode); }, [regional.countryCode]);
  useEffect(() => {
    void fetchDetectedCountry().then(setDetected).catch(() => {});
    void fetchOccasions().then(setOccasions).catch(() => {});
    void fetchStoredLocation().then(setStoredLoc).catch(() => {});
    setConsent(readConsent()?.choice ?? null);
  }, []);

  const saved = countryByCode(regional.countryCode);
  const basedIn = saved ?? countryByCode(detected.code);
  const region = [storedLoc?.city, storedLoc?.region].filter(Boolean).join(", ")
    || [detected.city, detected.region].filter(Boolean).join(", ") || null;
  const today = localDateInTimezone(tz);
  const active = resolveActiveSeasonal({
    countryCode: basedIn?.code, date: today, occasions,
    globalEnabled: settings.regional?.seasonal_enabled !== false,
    specialEffects: regional.specialEffects,
  });

  const save = async () => {
    if (!country) { toast("Please select your country.", "err"); return; }
    setBusy(true);
    const err = await saveCountry(country, "user_selected");
    setBusy(false);
    if (!err) setChanging(false);
    toast(err ?? `Location set to ${countryByCode(country)?.name}.`,
      err ? "err" : "ok");
  };

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="font-display font-bold inline-flex items-center gap-2">
          <MapPin size={17} className="text-accent" />Regional Preferences
        </h3>
        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <dt className="text-muted2 w-24 shrink-0">Country</dt>
            <dd className="text-mist font-medium">
              {basedIn ? `${flagEmoji(basedIn.code)} ${basedIn.name}` : "Not set yet"}
              {saved
                ? <span className="text-xs text-muted2 font-normal"> (saved)</span>
                : detected.code
                  ? <span className="text-xs text-muted2 font-normal"> (detected automatically)</span>
                  : null}
            </dd>
            <button type="button" className="text-accent text-sm font-medium hover:underline"
              onClick={() => setChanging((v) => !v)}>
              {changing ? "Cancel" : "Change"}
            </button>
          </div>
          {region && (
            <div className="flex flex-wrap items-baseline gap-x-3">
              <dt className="text-muted2 w-24 shrink-0">Region</dt>
              <dd className="text-mist">{region}</dd>
            </div>
          )}
          <div className="flex flex-wrap items-baseline gap-x-3">
            <dt className="text-muted2 w-24 shrink-0">Time zone</dt>
            <dd className="text-mist">{humanTimezone(tz, today)}</dd>
            <button type="button" className="text-muted2 text-xs hover:underline"
              onClick={() => setFixingTz((v) => !v)}>
              Time zone wrong?
            </button>
          </div>
          {active.greeting && (
            <div className="flex flex-wrap items-baseline gap-x-3">
              <dt className="text-muted2 w-24 shrink-0">Greeting</dt>
              <dd className="text-mist font-medium">{active.emoji} {active.greeting}</dd>
            </div>
          )}
        </dl>
        {(changing || !basedIn) && (
          <div className="mt-4 space-y-2">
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
          <div className="mt-4">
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

      {/* Privacy: detected-location data controls */}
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
    </div>
  );
}
