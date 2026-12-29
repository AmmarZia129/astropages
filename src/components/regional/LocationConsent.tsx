"use client";
import React, { useEffect, useRef, useState } from "react";
import { MapPin, X } from "lucide-react";
import { Btn } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import { shouldShowConsent } from "@/lib/regional/location";
import {
  linkLocationToAccount, readConsent, refreshLocationIfDue,
  requestGpsLocation, storeGpsLocation, storeIpLocation, writeConsent,
} from "@/lib/regional/location-client";

/* One-time, non-blocking location consent card. The browser GPS prompt is
   NEVER triggered automatically — only from the explicit "Allow location"
   click. Any choice (including dismiss) is remembered, so this never
   repeats. Returning consented visitors get a silent daily refresh, and
   signing in links the anonymous record to the account. */
export default function LocationConsent() {
  const { user, ready } = useApp();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const linkedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (shouldShowConsent(readConsent())) {
      // Keep the first screen to one headline and one main button:
      // only ask after the visitor has scrolled past the hero.
      const onScroll = () => { if (window.scrollY > 600) { setShow(true); window.removeEventListener("scroll", onScroll); } };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      return () => window.removeEventListener("scroll", onScroll);
    }
    void refreshLocationIfDue();
  }, [ready]);

  useEffect(() => {
    if (user && linkedFor.current !== user.id) {
      linkedFor.current = user.id;
      void linkLocationToAccount();
    }
    if (!user) linkedFor.current = null;
  }, [user]);

  if (!show) return null;

  const choose = async (choice: "gps" | "approximate" | "dismissed") => {
    writeConsent(choice);
    setShow(false);
    if (choice === "dismissed") return;
    setBusy(true);
    if (choice === "gps") {
      const fix = await requestGpsLocation();
      if (fix && await storeGpsLocation(fix.latitude, fix.longitude)) { setBusy(false); return; }
      // Denied / unavailable / timeout → approximate IP fallback.
    }
    await storeIpLocation();
    setBusy(false);
  };

  return (
    <div role="dialog" aria-label="Location personalization"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-sm z-50 rounded-2xl border border-border bg-card shadow-xl p-5">
      <button type="button" aria-label="Dismiss location prompt"
        onClick={() => void choose("dismissed")}
        className="absolute right-3 top-3 p-1.5 rounded-lg text-muted2 hover:bg-muted hover:text-mist">
        <X size={16} />
      </button>
      <p className="font-display font-bold text-mist inline-flex items-center gap-2 pr-8">
        <MapPin size={17} className="text-accent" />Personalize your seasons?
      </p>
      <p className="text-sm text-muted2 mt-1.5 leading-relaxed">
        AstroPages can use your location to show the right season, celebrations
        and greetings for your country. GPS coordinates are rounded to about
        100&nbsp;m and stored only with your permission; approximate uses your
        city-level network location. You can delete this anytime in Settings.
      </p>
      <div className="flex flex-wrap gap-2 mt-4">
        <Btn onClick={() => void choose("gps")} disabled={busy}>Allow location</Btn>
        <Btn variant="ghost" onClick={() => void choose("approximate")} disabled={busy}>
          Use approximate
        </Btn>
        <Btn variant="ghost" onClick={() => void choose("dismissed")} disabled={busy}>
          Not now
        </Btn>
      </div>
    </div>
  );
}
