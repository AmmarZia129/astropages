"use client";
import Shell from "@/components/dashboard/Shell";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BarChart3, ExternalLink, FileDown, FolderOpen, Inbox, MonitorSmartphone } from "lucide-react";
import { Card, Skeleton } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import { fetchAnalytics } from "@/lib/user/data";
import type { AnalyticsSummary } from "@/lib/utilities/logic";
import { uniqueProjectSlugs } from "@/lib/utilities/logic";

const RANGES = [7, 30, 90] as const;

function BarList({ rows, empty }: { rows: { label: string; count: number }[]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-muted2">{empty}</p>;
  const max = Math.max(...rows.map(r => r.count), 1);
  return (
    <ul className="space-y-2.5">
      {rows.map(r => (
        <li key={r.label}>
          <div className="flex justify-between text-sm gap-3">
            <span className="truncate">{r.label}</span>
            <span className="font-semibold shrink-0">{r.count.toLocaleString()}</span>
          </div>
          <div className="h-2 rounded-full bg-muted mt-1 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-accent to-violet2"
              style={{ width: `${Math.max(4, (r.count / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function AnalyticsPage() {
  const { user, data, flags } = useApp();
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState("");
  const projectNames = useMemo(() => {
    const slugs = uniqueProjectSlugs(data.projects);
    const map = new Map<string, string>();
    data.projects.forEach(p => map.set(slugs.get(p.id) ?? "", p.title || "Untitled project"));
    return map;
  }, [data.projects]);

  useEffect(() => {
    if (!user) return;
    let live = true;
    setSummary(null); setError("");
    fetchAnalytics(user.id, data.slug, days)
      .then(s => { if (live) setSummary(s); })
      .catch(e => { if (live) setError(e?.message ?? "Analytics could not be loaded."); });
    return () => { live = false; };
  }, [user, data.slug, days]);

  if (!flags.portfolio_analytics) return (
    <Shell title="Analytics"><Card className="p-8 text-center">
      <BarChart3 className="mx-auto text-muted2" size={32} />
      <h1 className="font-display font-bold text-xl mt-3">Analytics is turned off</h1>
      <p className="text-sm text-muted2 mt-2">The platform administrator has disabled portfolio analytics.</p>
    </Card></Shell>
  );

  const maxDay = Math.max(...(summary?.byDay.map(d => d.views) ?? [0]), 1);
  const total = summary ? Object.values(summary.totals).reduce((x, y) => x + y, 0) : 0;
  const cards = summary ? [
    { label: "Portfolio page views", value: summary.totals.portfolio_view, icon: BarChart3 },
    { label: "Project page views", value: summary.totals.project_view, icon: FolderOpen },
    { label: "Contact submissions", value: summary.totals.contact_submit, icon: Inbox },
    { label: "Résumé downloads", value: summary.totals.resume_download, icon: FileDown },
    { label: "External link clicks", value: summary.totals.external_click, icon: ExternalLink },
  ] : [];

  return (
    <Shell title="Analytics"><div>
      <div className="flex flex-wrap items-center gap-3 mb-2">
        <h1 className="font-display font-bold text-2xl">Analytics</h1>
        <label className="text-sm text-muted2">Portfolio
          <select aria-label="Portfolio" className="ml-2 rounded-xl border border-border bg-card px-3 py-2 text-sm text-mist">
            <option>{data.name || "My portfolio"}{data.slug ? ` (/p/${data.slug})` : ""}</option>
          </select></label>
        <span className="flex-1" />
        <div className="flex gap-1.5" role="group" aria-label="Date range">
          {RANGES.map(r => (
            <button key={r} type="button" onClick={() => setDays(r)} aria-pressed={days === r}
              className={`rounded-xl px-3.5 py-2 text-sm font-medium ${days === r ? "bg-accent/20 text-accent border border-accent/40" : "border border-border text-muted2 hover:bg-muted"}`}>
              {r} days</button>
          ))}
        </div>
      </div>
      <p className="text-sm text-muted2 mb-5">
        Real tracked events only — page views, not unique visitors. No IP addresses or personal
        visitor data are stored; referrers and device types are aggregated by day.
      </p>
      {!data.published && (
        <Card className="p-5 mb-5 text-sm">
          Your portfolio is not published yet, so there is nothing to track.{" "}
          <Link href="/dashboard/publishing" className="font-semibold text-accent hover:underline">Publish it</Link>{" "}
          and share the link to start collecting real views.
        </Card>
      )}
      {error && <Card className="p-5 mb-5 text-sm text-red-600 dark:text-red-300" role="alert">{error}</Card>}
      {summary === null && !error ? <Skeleton className="h-72" /> : summary && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
            {cards.map(c => (
              <Card key={c.label} className="p-4">
                <c.icon size={17} className="text-accent" />
                <p className="font-display font-bold text-2xl mt-2">{c.value.toLocaleString()}</p>
                <p className="text-xs text-muted2 mt-0.5">{c.label}</p>
              </Card>
            ))}
          </div>
          <Card className="p-5 mb-5">
            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="font-display font-bold">Portfolio views over time</h2>
              <span className="text-sm text-muted2">
                {summary.viewsDeltaPct === null
                  ? "No views in the previous period to compare with."
                  : `${summary.viewsDeltaPct >= 0 ? "▲" : "▼"} ${Math.abs(summary.viewsDeltaPct)}% vs previous ${days} days (${summary.previousViews.toLocaleString()} views)`}
              </span>
            </div>
            {total === 0 ? (
              <div className="text-center py-10">
                <BarChart3 className="mx-auto text-muted2" size={28} />
                <p className="font-display font-bold mt-3">No tracked activity yet</p>
                <p className="text-sm text-muted2 mt-1">
                  Share your published link — views, project opens, messages and downloads will appear here.
                </p>
              </div>
            ) : (
              <div className="mt-5 flex items-end gap-[3px] h-36" role="img"
                aria-label={`Bar chart of portfolio page views for the last ${days} days, ${summary.totals.portfolio_view} total`}>
                {summary.byDay.map(d => (
                  <div key={d.day} title={`${d.day}: ${d.views} views`}
                    className="flex-1 min-w-[3px] rounded-t bg-gradient-to-t from-accent/50 to-violet2"
                    style={{ height: `${Math.max(2, (d.views / maxDay) * 100)}%` }} />
                ))}
              </div>
            )}
            <div className="flex justify-between text-xs text-muted2 mt-2">
              <span>{summary.byDay[0]?.day}</span><span>{summary.byDay[summary.byDay.length - 1]?.day}</span>
            </div>
          </Card>
          <div className="grid md:grid-cols-3 gap-5">
            <Card className="p-5">
              <h2 className="font-display font-bold mb-4">Most viewed projects</h2>
              <BarList empty="No project page views yet."
                rows={summary.topProjects.map(p => ({ label: projectNames.get(p.slug) ?? p.slug, count: p.views }))} />
            </Card>
            <Card className="p-5">
              <h2 className="font-display font-bold mb-4">Traffic sources</h2>
              <BarList empty="No referrer data yet."
                rows={summary.sources.map(s => ({ label: s.source, count: s.views }))} />
            </Card>
            <Card className="p-5">
              <h2 className="font-display font-bold mb-4 inline-flex items-center gap-2">
                <MonitorSmartphone size={16} className="text-accent" />Devices</h2>
              <BarList empty="No device data yet."
                rows={summary.devices.map(d => ({ label: d.device, count: d.views }))} />
            </Card>
          </div>
        </>
      )}
    </div></Shell>
  );
}
