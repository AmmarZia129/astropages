"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Globe2, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { Btn, Card, useToast } from "@/components/ui/ui";
import { Badge, BarChart, ConfirmAction, EmptyState, ErrorState, LoadingRows, inputClsAdmin } from "@/components/admin/ui";
import { useApp } from "@/lib/store";
import { adminActions } from "@/lib/admin/data";
import CountrySelect from "@/components/regional/CountrySelect";
import { countryByCode, flagEmoji, isValidCountryCode } from "@/lib/regional/countries";
import { seasonalExperience, type Occasion } from "@/lib/regional/seasonal";
import {
  adminDeleteOccasion, adminSaveOccasion, demoMode, fetchCountryDistribution,
  fetchLocationAnalytics, fetchOccasions, type CountryCount,
} from "@/lib/regional/data";
import { seasonalActivity, type LocationAnalytics } from "@/lib/regional/location";
import { EFFECT_KINDS, effectForOccasion, isEffectKind } from "@/lib/regional/effects";

/* Regional Management: aggregate country distribution (counts only — no IPs
   are stored anywhere), detection controls, occasion CRUD over the built-in
   calendar, and a live preview of any country's seasonal experience. */
const blank = (): Occasion => ({
  id: "", country_code: "PK", name: "", kind: "fixed", month: 1, day: 1,
  lead_days: 3, greeting: "", emoji: "✨", enabled: true, approximate: false,
});

export default function AdminRegionalPage() {
  const { settings, refreshPlatform } = useApp();
  const toast = useToast();
  const [dist, setDist] = useState<CountryCount[] | null>(null);
  const [loc, setLoc] = useState<LocationAnalytics | null>(null);
  const [locError, setLocError] = useState("");
  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [error, setError] = useState("");
  const [detection, setDetection] = useState(true);
  const [seasonal, setSeasonal] = useState(true);
  const [fallback, setFallback] = useState<string | null>(null);
  const [form, setForm] = useState<Occasion | null>(null);
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState<Occasion | null>(null);
  const [previewCountry, setPreviewCountry] = useState<string | null>("PK");
  const [previewDate, setPreviewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [d, o] = await Promise.all([fetchCountryDistribution(), fetchOccasions()]);
      setDist(d); setOccasions(o);
      try { setLoc(await fetchLocationAnalytics()); setLocError(""); }
      catch (e: any) { setLocError(e.message); }
    } catch (e: any) { setError(e.message); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    setDetection(settings.regional?.detection_enabled !== false);
    setSeasonal(settings.regional?.seasonal_enabled !== false);
    setFallback(settings.regional?.fallback_country || null);
  }, [settings.regional]);

  const saveDetection = async () => {
    setBusy(true);
    try {
      await adminActions.setSetting("regional",
        { detection_enabled: detection, fallback_country: fallback ?? "", seasonal_enabled: seasonal },
        "Regional detection settings");
      await refreshPlatform();
      toast("Regional settings saved (audit-logged).");
    } catch (e: any) { toast(e.message, "err"); }
    setBusy(false);
  };

  const saveOccasion = async () => {
    if (!form) return;
    const id = form.id.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    if (!id || !form.name.trim() || !form.greeting.trim()) {
      toast("ID, name and greeting are required.", "err"); return;
    }
    if (form.country_code !== "*" && !isValidCountryCode(form.country_code)) {
      toast("Country must be a valid ISO code or * for everywhere.", "err"); return;
    }
    setBusy(true);
    try {
      await adminSaveOccasion({ ...form, id });
      toast(`Occasion “${form.name}” saved (audit-logged).`);
      setForm(null); await load();
    } catch (e: any) { toast(e.message, "err"); }
    setBusy(false);
  };

  const preview = useMemo(() => {
    const [y, m, d] = previewDate.split("-").map(Number);
    return seasonalExperience(previewCountry, new Date(y, (m || 1) - 1, d || 1), occasions);
  }, [previewCountry, previewDate, occasions]);

  if (error) return <ErrorState message={`Could not load regional data: ${error}. Has migration 0008_country_seasonal.sql run?`} onRetry={() => void load()} />;
  if (!dist) return <LoadingRows rows={5} />;

  const shown = occasions.filter((o) =>
    !filter || o.country_code === filter.toUpperCase()
    || o.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="space-y-5 max-w-6xl">
      <Card className="p-5">
        <h2 className="font-display font-bold text-lg inline-flex items-center gap-2">
          <Globe2 size={19} className="text-accent" />Regional Management
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Country is a user-chosen personalization preference. Detection uses the
          platform geo header server-side only; IP addresses are never stored or shown.
          {demoMode ? " Demo mode shows a fictional distribution." : ""}
        </p>
      </Card>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <h3 className="font-display font-bold mb-3">Users by country (aggregate)</h3>
          {dist.length
            ? <BarChart label="Users by country" items={dist.map((d) => ({
                label: `${d.country_code ? flagEmoji(d.country_code) + " " : ""}${d.country_name}`,
                count: Number(d.users),
              }))} />
            : <EmptyState title="No country data yet" body="Counts appear as users choose a country." />}
        </Card>

        <Card className="p-5 space-y-4">
          <h3 className="font-display font-bold">Detection &amp; seasonal controls</h3>
          <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
            <input type="checkbox" checked={detection} className="w-4 h-4 accent-violet-600"
              onChange={(e) => setDetection(e.target.checked)} />
            Enable automatic country detection at registration
          </label>
          <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
            <input type="checkbox" checked={seasonal} className="w-4 h-4 accent-violet-600"
              onChange={(e) => setSeasonal(e.target.checked)} />
            Enable seasonal effects &amp; greetings site-wide
          </label>
          <p className="text-xs text-muted-foreground">
            Global switch for the automatic seasonal layer. Each user can also
            turn visuals off in Settings → Appearance → Special Effects.
            Changes apply without a redeploy.
          </p>
          <div>
            <span className="block text-sm font-medium mb-1.5">Fallback country</span>
            <CountrySelect value={fallback} onChange={setFallback} />
            <span className="block text-xs text-muted-foreground mt-1.5">
              Preselected when detection is unavailable or disabled. Leave unset for none
              {fallback ? <> · <button type="button" className="text-accent hover:underline" onClick={() => setFallback(null)}>clear</button></> : null}.
            </span>
          </div>
          <Btn onClick={() => void saveDetection()} disabled={busy}>
            <Save size={15} />{busy ? "Saving…" : "Save regional settings"}
          </Btn>
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="font-display font-bold mb-1">Location analytics (aggregate)</h3>
        <p className="text-xs text-muted-foreground mb-4">
          Consented visitor locations, counts only — individual coordinates are
          never shown. GPS is rounded to ~100 m; IP location is approximate
          city-level. {demoMode ? "Demo mode shows fictional aggregates." : ""}
        </p>
        {locError
          ? <EmptyState title="Location analytics unavailable"
              body={`Has migration 0009_visitor_location.sql run? (${locError})`} />
          : !loc
            ? <LoadingRows rows={3} />
            : loc.total === 0
              ? <EmptyState title="No visitor locations yet"
                  body="Counts appear as visitors consent to location personalization." />
              : (
              <div className="grid lg:grid-cols-2 gap-5">
                <div>
                  <h4 className="text-sm font-semibold mb-2">Visitors by country ({loc.total} total)</h4>
                  <BarChart label="Visitors by country" items={loc.by_country.map((d) => ({
                    label: `${d.country_code ? flagEmoji(d.country_code) + " " : ""}${d.country_name}`,
                    count: Number(d.visitors),
                  }))} />
                  <h4 className="text-sm font-semibold mt-4 mb-2">Detection method</h4>
                  <BarChart label="GPS versus IP detection" items={[
                    { label: "GPS (consented)", count: loc.by_method.gps },
                    { label: "Approximate (IP)", count: loc.by_method.ip },
                  ]} />
                </div>
                <div className="space-y-4 text-sm">
                  <div>
                    <h4 className="font-semibold mb-1.5">Top regions &amp; cities</h4>
                    {loc.by_region.length || loc.by_city.length ? (
                      <ul className="space-y-1 text-muted-foreground">
                        {loc.by_region.slice(0, 5).map((r, i) => (
                          <li key={`r${i}`}>{flagEmoji(r.country_code)} {r.region} — {r.visitors}</li>))}
                        {loc.by_city.slice(0, 5).map((c, i) => (
                          <li key={`c${i}`}>{flagEmoji(c.country_code)} {c.city} — {c.visitors}</li>))}
                      </ul>
                    ) : <p className="text-muted-foreground">No region/city data yet.</p>}
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1.5">Recently detected countries</h4>
                    <ul className="space-y-1 text-muted-foreground">
                      {loc.recent_countries.map((r) => (
                        <li key={r.country_code}>
                          {flagEmoji(r.country_code)} {r.country_name} ·{" "}
                          {new Date(r.last_seen).toLocaleDateString()}
                        </li>))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1.5">Seasonal experience activity (today)</h4>
                    <ul className="space-y-1 text-muted-foreground">
                      {seasonalActivity(loc.by_country, new Date(), occasions).map((s) => (
                        <li key={s.country_code}>
                          {s.emoji} {flagEmoji(s.country_code)} {s.country_name} — {s.season}
                          {" "}· {s.visitors} visitor{s.visitors === 1 ? "" : "s"}
                        </li>))}
                    </ul>
                  </div>
                </div>
              </div>)}
      </Card>

      <Card className="p-5 space-y-4">
        <h3 className="font-display font-bold">Preview a country&apos;s seasonal experience</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <CountrySelect value={previewCountry} onChange={setPreviewCountry} />
          <input type="date" value={previewDate} aria-label="Preview date"
            onChange={(e) => setPreviewDate(e.target.value)} className={inputClsAdmin} />
        </div>
        <div className="rounded-2xl border border-accent/25 bg-gradient-to-r from-accent/10 via-violet2/10 to-transparent px-5 py-4">
          <p className="font-display font-bold">{preview.emoji} {preview.greeting}</p>
          <p className="text-sm text-muted-foreground mt-0.5">
            {flagEmoji(previewCountry)} {countryByCode(previewCountry)?.name} · {preview.seasonLabel}
            {preview.occasion ? ` · ${preview.occasion.occasion.name}${preview.occasion.active ? " (active)" : ` in ${preview.occasion.startsInDays} days`}` : ""}
          </p>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <h3 className="font-display font-bold flex-1">Regional celebrations</h3>
          <input value={filter} onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by country code or name…" aria-label="Filter occasions"
            className={`${inputClsAdmin} w-64`} />
          <Btn onClick={() => setForm(blank())}><Plus size={15} />Add occasion</Btn>
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          Editing a built-in occasion saves an override; deleting removes the override
          (built-ins return) or deletes a custom occasion. Lunar dates are approximate
          and correctable here per year.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
              <th className="py-2 pr-3">Occasion</th><th className="py-2 pr-3">Country</th>
              <th className="py-2 pr-3">Type</th><th className="py-2 pr-3">Effect</th><th className="py-2 pr-3">Greeting</th>
              <th className="py-2 pr-3">Status</th><th className="py-2">Actions</th>
            </tr></thead>
            <tbody>
              {shown.map((o) => (
                <tr key={o.id} className="border-b border-border/60">
                  <td className="py-2.5 pr-3 font-medium">{o.emoji} {o.name}
                    <span className="block text-xs text-muted-foreground">{o.id}</span></td>
                  <td className="py-2.5 pr-3">{o.country_code === "*" ? "🌐 Everywhere"
                    : `${flagEmoji(o.country_code)} ${countryByCode(o.country_code)?.name ?? o.country_code}`}</td>
                  <td className="py-2.5 pr-3 capitalize">{o.kind}{o.approximate ? " (approx.)" : ""}</td>
                  <td className="py-2.5 pr-3">{effectForOccasion(o).label}
                    {o.effect ? <span className="block text-xs text-muted-foreground">admin-set</span> : null}</td>
                  <td className="py-2.5 pr-3">{o.greeting}</td>
                  <td className="py-2.5 pr-3"><Badge tone={o.enabled ? "green" : "red"}>{o.enabled ? "Enabled" : "Disabled"}</Badge></td>
                  <td className="py-2.5 whitespace-nowrap">
                    <button type="button" aria-label={`Edit ${o.name}`} onClick={() => setForm({ ...o })}
                      className="p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil size={15} /></button>
                    <button type="button" aria-label={`Delete ${o.name}`} onClick={() => setDel(o)}
                      className="p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-red-600"><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={7} className="py-6 text-center text-muted-foreground">No occasions match.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      {form && (
        <Card className="p-5 space-y-4">
          <h3 className="font-display font-bold">{form.id ? `Edit occasion` : "Add occasion"}</h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <label className="block text-sm font-medium">ID (slug)
              <input value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })}
                className={`${inputClsAdmin} w-full mt-1.5`} placeholder="pk-independence" /></label>
            <label className="block text-sm font-medium">Name
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={`${inputClsAdmin} w-full mt-1.5`} /></label>
            <label className="block text-sm font-medium">Country code (* = everywhere)
              <input value={form.country_code} maxLength={2}
                onChange={(e) => setForm({ ...form, country_code: e.target.value.toUpperCase() })}
                className={`${inputClsAdmin} w-full mt-1.5`} /></label>
            <label className="block text-sm font-medium">Type
              <select value={form.kind} className={`${inputClsAdmin} w-full mt-1.5`}
                onChange={(e) => setForm({ ...form, kind: e.target.value as Occasion["kind"] })}>
                <option value="fixed">Fixed date</option><option value="range">Date range</option>
                <option value="lunar">Lunar / movable (per-year dates)</option>
                <option value="computed">Computed (Easter / Thanksgiving)</option>
              </select></label>
            <label className="block text-sm font-medium">Greeting
              <input value={form.greeting} onChange={(e) => setForm({ ...form, greeting: e.target.value })}
                className={`${inputClsAdmin} w-full mt-1.5`} /></label>
            <label className="block text-sm font-medium">Emoji
              <input value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })}
                className={`${inputClsAdmin} w-full mt-1.5`} /></label>
            {(form.kind === "fixed" || form.kind === "range") && <>
              <label className="block text-sm font-medium">Start month
                <input type="number" min={1} max={12} value={form.month ?? 1}
                  onChange={(e) => setForm({ ...form, month: Number(e.target.value) })}
                  className={`${inputClsAdmin} w-full mt-1.5`} /></label>
              <label className="block text-sm font-medium">Start day
                <input type="number" min={1} max={31} value={form.day ?? 1}
                  onChange={(e) => setForm({ ...form, day: Number(e.target.value) })}
                  className={`${inputClsAdmin} w-full mt-1.5`} /></label>
            </>}
            {form.kind === "range" && <>
              <label className="block text-sm font-medium">End month
                <input type="number" min={1} max={12} value={form.end_month ?? 1}
                  onChange={(e) => setForm({ ...form, end_month: Number(e.target.value) })}
                  className={`${inputClsAdmin} w-full mt-1.5`} /></label>
              <label className="block text-sm font-medium">End day
                <input type="number" min={1} max={31} value={form.end_day ?? 1}
                  onChange={(e) => setForm({ ...form, end_day: Number(e.target.value) })}
                  className={`${inputClsAdmin} w-full mt-1.5`} /></label>
            </>}
            {form.kind === "computed" && (
              <label className="block text-sm font-medium">Computed rule
                <select value={form.computed ?? "easter"} className={`${inputClsAdmin} w-full mt-1.5`}
                  onChange={(e) => setForm({ ...form, computed: e.target.value as Occasion["computed"] })}>
                  <option value="easter">Easter (computus)</option>
                  <option value="thanksgiving">Thanksgiving (4th Thu of Nov)</option>
                </select></label>
            )}
            <label className="block text-sm font-medium">Visual effect
              <select value={form.effect ?? ""} className={`${inputClsAdmin} w-full mt-1.5`}
                onChange={(e) => setForm({ ...form,
                  effect: isEffectKind(e.target.value) ? e.target.value : null })}>
                <option value="">Automatic (by occasion)</option>
                {EFFECT_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
              </select></label>
            <label className="block text-sm font-medium">Particle count (blank = default)
              <input type="number" min={0} max={220}
                value={form.effect_config?.count ?? ""}
                onChange={(e) => setForm({ ...form, effect_config: {
                  ...(form.effect_config ?? {}),
                  ...(e.target.value === "" ? {} : { count: Number(e.target.value) }),
                } })}
                className={`${inputClsAdmin} w-full mt-1.5`} /></label>
            <label className="block text-sm font-medium">Effect opacity 0.1–1 (blank = default)
              <input type="number" min={0.1} max={1} step={0.05}
                value={form.effect_config?.opacity ?? ""}
                onChange={(e) => setForm({ ...form, effect_config: {
                  ...(form.effect_config ?? {}),
                  ...(e.target.value === "" ? {} : { opacity: Number(e.target.value) }),
                } })}
                className={`${inputClsAdmin} w-full mt-1.5`} /></label>
            <label className="block text-sm font-medium">Lead days (admin preview only)
              <input type="number" min={0} max={60} value={form.lead_days ?? 0}
                onChange={(e) => setForm({ ...form, lead_days: Number(e.target.value) })}
                className={`${inputClsAdmin} w-full mt-1.5`} /></label>
          </div>
          {form.kind === "lunar" && (
            <label className="block text-sm font-medium">Per-year dates (JSON, approximate — correct as announced)
              <textarea rows={5} className={`${inputClsAdmin} w-full mt-1.5 font-mono text-xs`}
                value={JSON.stringify(form.dates ?? {}, null, 1)}
                onChange={(e) => {
                  try { setForm({ ...form, dates: JSON.parse(e.target.value) }); } catch { /* keep typing */ }
                }} />
              <span className="block text-xs text-muted-foreground mt-1">
                Format: {`{"2026":{"start":"2026-02-18","end":"2026-03-19"}}`}
              </span></label>
          )}
          <div className="flex flex-wrap gap-5">
            <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input type="checkbox" checked={form.enabled} className="w-4 h-4 accent-violet-600"
                onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />Enabled</label>
            <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input type="checkbox" checked={!!form.approximate} className="w-4 h-4 accent-violet-600"
                onChange={(e) => setForm({ ...form, approximate: e.target.checked })} />Date approximate</label>
          </div>
          <div className="flex gap-3">
            <Btn onClick={() => void saveOccasion()} disabled={busy}><Save size={15} />{busy ? "Saving…" : "Save occasion"}</Btn>
            <Btn variant="ghost" onClick={() => setForm(null)}>Cancel</Btn>
          </div>
        </Card>
      )}

      <ConfirmAction open={!!del} title="Delete occasion?"
        body={del ? `“${del.name}” will be removed. If it is a built-in occasion, deleting removes your override and the built-in returns.` : ""}
        confirmLabel="Delete" danger busy={busy}
        onCancel={() => setDel(null)}
        onConfirm={async () => {
          if (!del) return; setBusy(true);
          try { await adminDeleteOccasion(del.id); toast("Occasion deleted (audit-logged)."); setDel(null); await load(); }
          catch (e: any) { toast(e.message, "err"); }
          setBusy(false);
        }} />
    </div>
  );
}
