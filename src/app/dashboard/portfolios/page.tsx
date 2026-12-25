"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, ExternalLink, History, Layers, PenLine, Share2 } from "lucide-react";
import Shell from "@/components/dashboard/Shell";
import PortfolioView from "@/components/templates/PortfolioView";
import ShareDialog from "@/components/share/ShareDialog";
import { Btn, Card, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import { fetchVersions, type PortfolioVersion } from "@/lib/user/data";
import { templateMeta } from "@/types";

export default function MyPortfoliosPage() {
  const { user, data } = useApp();
  const toast = useToast();
  const [origin, setOrigin] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [copies, setCopies] = useState<PortfolioVersion[]>([]);
  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => {
    if (user) fetchVersions(user.id)
      .then(v => setCopies(v.filter(x => x.kind === "duplicate")))
      .catch(() => setCopies([]));
  }, [user]);
  const publicUrl = data.slug ? `${origin}/p/${data.slug}` : "";
  const unpublishedChanges = data.published && data.publishedAt &&
    new Date(data.updatedAt) > new Date(data.publishedAt);

  return (
    <Shell title="My Portfolios" subtitle="Your active portfolio and saved copies">
      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <Card className="overflow-hidden">
          <div className="h-64 overflow-hidden pointer-events-none" aria-hidden="true">
            <div className="origin-top-left scale-[0.42] w-[238%]">
              <PortfolioView d={data} />
            </div>
          </div>
          <div className="p-5 border-t border-border">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display font-bold text-lg">{data.name || "My portfolio"}</h2>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${data.published ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted2"}`}>
                {data.published ? "Published" : "Draft"}</span>
              {unpublishedChanges && (
                <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2.5 py-1 text-xs font-bold">
                  Unpublished changes</span>
              )}
            </div>
            <p className="text-sm text-muted2 mt-1.5">
              {templateMeta(data.template).name} template
              {data.slug ? <> · <Link className="text-accent hover:underline" href={`/p/${data.slug}`}>/p/{data.slug}</Link></> : " · no public URL yet"}
              {" "}· updated {new Date(data.updatedAt).toLocaleDateString()}
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              <Btn href="/dashboard/portfolios/main/edit"><PenLine size={15} />Edit</Btn>
              {data.published && data.slug && (
                <>
                  <Btn variant="ghost" href={`/p/${data.slug}`}><ExternalLink size={15} />View live</Btn>
                  <Btn variant="ghost" onClick={() => setShareOpen(true)}><Share2 size={15} />Share</Btn>
                  <Btn variant="ghost" onClick={() =>
                    void navigator.clipboard.writeText(publicUrl).then(() => toast("Public link copied."))}>
                    <Copy size={15} />Copy link</Btn>
                </>
              )}
              <Btn variant="ghost" href="/dashboard/portfolios/main/history"><History size={15} />Versions & duplicates</Btn>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="font-display font-bold inline-flex items-center gap-2">
            <Layers size={17} className="text-accent" />Saved copies</h2>
          <p className="text-sm text-muted2 mt-1.5">
            Duplicates are stored as draft copies with their own unique URL slug.
            AstroPages keeps one active publishable portfolio per account — restore a
            copy from Version history to make it active (your current draft is backed up first).
          </p>
          {copies.length === 0 ? (
            <p className="text-sm text-muted2 mt-4">No duplicates yet.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {copies.map(c => (
                <li key={c.id} className="flex items-center gap-3 rounded-xl border border-border px-4 py-3">
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold text-sm truncate">{c.name}</span>
                    <span className="block text-xs text-muted2">
                      /p/{c.slug} · saved {new Date(c.created_at).toLocaleDateString()}</span>
                  </span>
                  <Btn variant="ghost" href="/dashboard/portfolios/main/history">Restore</Btn>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5">
            <Btn variant="ghost" href="/dashboard/portfolios/main/history">
              <Copy size={15} />Duplicate my portfolio</Btn>
          </div>
        </Card>
      </div>
      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} data={data} url={publicUrl} />
    </Shell>
  );
}
