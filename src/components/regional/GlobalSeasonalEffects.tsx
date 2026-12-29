"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { useApp } from "@/lib/store";
import { resolveCountryPreference } from "@/lib/regional/countries";
import {
  browserTimezone, localDateInTimezone, BUILTIN_OCCASIONS, type Occasion,
} from "@/lib/regional/seasonal";
import { resolveActiveSeasonal } from "@/lib/regional/effects";
import { fetchDetectedCountry, fetchOccasions } from "@/lib/regional/data";
import { storedDetectedCountry } from "@/lib/regional/location-client";
import SeasonalEffects from "./SeasonalEffects";

/* Homepage-hero seasonal layer, mounted ONLY inside the landing hero
   container (headline/CTA/template-selector block, not the portfolio
   preview). The particle canvas is absolutely positioned in that hero
   and scrolls away with it; the greeting pill stays floating
   bottom-left on the homepage only. Country comes
   from the saved preference when signed in, else IP detection; the effect
   and the single greeting activate/deactivate automatically by local date.
   Detection failure never blocks the site. No GPS is requested here. */
export default function GlobalSeasonalEffects() {
  const { ready, regional, settings } = useApp();
  const [detected, setDetected] = useState<string | null>(null);
  const [occasions, setOccasions] = useState<Occasion[]>(BUILTIN_OCCASIONS);
  const [dayTick, setDayTick] = useState(() => new Date().toDateString());
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [pastHero, setPastHero] = useState(false);
  const lastDetect = useRef(0);

  useEffect(() => {
    void fetchOccasions().then(setOccasions).catch(() => {});
  }, []);
  useEffect(() => {
    if (regional.countryCode) return; // saved preference always wins
    const stored = storedDetectedCountry();
    if (stored) setDetected(stored);
    lastDetect.current = Date.now();
    void fetchDetectedCountry().then((d) => { if (d.code) setDetected(d.code); })
      .catch(() => {});
  }, [regional.countryCode]);
  /* Re-check detection when returning to the tab (travel/VPN change),
     throttled; and roll the experience over at local midnight. */
  useEffect(() => {
    const onFocus = () => {
      if (!regional.countryCode && Date.now() - lastDetect.current > 5 * 60 * 1000) {
        lastDetect.current = Date.now();
        void fetchDetectedCountry().then((d) => { if (d.code) setDetected(d.code); })
          .catch(() => {});
        void fetchOccasions().then(setOccasions).catch(() => {});
      }
    };
    const timer = setInterval(() => {
      const today = new Date().toDateString();
      setDayTick((prev) => (prev === today ? prev : today));
    }, 60 * 1000);
    window.addEventListener("focus", onFocus);
    return () => { window.removeEventListener("focus", onFocus); clearInterval(timer); };
  }, [regional.countryCode]);

  const resolved = resolveCountryPreference({
    saved: regional.countryCode, detected,
    fallback: settings.regional?.fallback_country || null,
  });
  const tz = regional.timezone || browserTimezone();
  const active = useMemo(() => resolveActiveSeasonal({
    countryCode: resolved.code,
    date: localDateInTimezone(tz),
    occasions,
    globalEnabled: settings.regional?.seasonal_enabled !== false,
    specialEffects: regional.specialEffects,
    // dayTick rolls the experience over at midnight without a refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [resolved.code, tz, occasions, settings.regional?.seasonal_enabled,
    regional.specialEffects, dayTick]);

  const greetKey = `astropages:seasonal-greeting:${active.occasionId ?? active.season}:${resolved.code ?? ""}:${new Date().getFullYear()}`;
  useEffect(() => {
    try { setDismissedKey(localStorage.getItem(greetKey) === "1" ? greetKey : null); }
    catch { setDismissedKey(null); }
  }, [greetKey]);

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!ready || !regional.specialEffects) return null; // homepage-only; OFF hides effects + greeting // avoid flashing effects before the toggle loads
  return (
    <>
      {active.spec && <SeasonalEffects spec={active.spec} />}
      {pastHero && active.greeting && dismissedKey !== greetKey && (
        <div role="status"
          style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 1rem)" }}
          className="fixed left-4 z-[35] flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-accent/25 bg-card/90 py-1.5 pl-3.5 pr-1.5 text-sm font-medium text-mist shadow-lg backdrop-blur">
          <span className="min-w-0 truncate">{active.greeting}</span>
          <button type="button" aria-label="Dismiss seasonal greeting"
            onClick={() => {
              try { localStorage.setItem(greetKey, "1"); } catch { /* ignore */ }
              setDismissedKey(greetKey);
            }}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted2 hover:bg-muted hover:text-mist">
            <X size={14} />
          </button>
        </div>
      )}
    </>
  );
}
