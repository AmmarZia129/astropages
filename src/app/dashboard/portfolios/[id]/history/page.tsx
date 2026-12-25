"use client";
import Shell from "@/components/dashboard/Shell";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Eye, History, Pencil, Rocket, RotateCcw, Trash2, X } from "lucide-react";
import PortfolioView from "@/components/templates/PortfolioView";
import { Btn, Card, Confirm, Field, Skeleton, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import {
  VERSION_LIMIT, createVersion, deleteVersion, fetchVersions, renameVersion,
  type PortfolioVersion,
} from "@/lib/user/data";
import { duplicateSlug, restoreVersion } from "@/lib/utilities/logic";

const KIND_LABEL: Record<PortfolioVersion["kind"], string> = {
  manual: "Saved manually", published: "Published snapshot",
  backup: "Automatic backup", duplicate: "Duplicate draft",
};

export default function HistoryPage() {
  const { user, data, setData, saveNow, flags } = useApp();
  const toast = useToast();
  const [versions, setVersions] = useState<PortfolioVersion[] | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<PortfolioVersion | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; body: string; action: () => void } | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setError("");
    try { setVersions(await fetchVersions(user.id)); }
    catch (e: any) { setError(e?.message ?? "Version history could not be loaded."); setVersions([]); }
  }, [user]);
  useEffect(() => { void load(); }, [load]);

  if (!flags.version_history) return (
    <Shell title="Version History"><Card className="p-8 text-center">
      <History className="mx-auto text-muted2" size={32} />
      <h1 className="font-display font-bold text-xl mt-3">Version history is turned off</h1>
      <p className="text-sm text-muted2 mt-2">The platform administrator has disabled version history.</p>
    </Card></Shell>
  );

  const saveNamed = async () => {
    if (!user || busy) return;
    setBusy(true);
    try {
      await createVersion(user.id, name.trim() || `Version ${new Date().toLocaleDateString()}`, "manual", data);
      setName(""); toast("Version saved."); await load();
    } catch (e: any) { toast(e?.message ?? "Could not save the version.", "err"); }
    setBusy(false);
  };
  const duplicate = async () => {
    if (!user || busy) return;
    setBusy(true);
    try {
      const taken = (versions ?? []).map(v => v.slug).concat(data.slug);
      const slug = duplicateSlug(data.slug || data.name || "portfolio", taken);
      const copy = { ...structuredClone(data), slug, published: false, publishedAt: null };
      await createVersion(user.id, `${data.name || "Portfolio"} copy`, "duplicate", copy);
      toast(`Duplicate saved as a draft copy with URL /p/${slug}. Restore it here to make it your active draft.`);
      await load();
    } catch (e: any) { toast(e?.message ?? "Could not duplicate.", "err"); }
    setBusy(false);
  };
  const restore = (v: PortfolioVersion) => setConfirm({
    title: `Restore “${v.name}”?`,
    body: "Your current draft is saved as an automatic backup first, then this version becomes your draft. Your live published portfolio does not change until you publish again.",
    action: async () => {
      if (!user) return;
      setBusy(true);
      try {
        await createVersion(user.id, `Backup before restore · ${new Date().toLocaleString()}`, "backup", data);
        setData(restoreVersion(data, v.snapshot));
        await saveNow(true);
        toast("Restored to your draft. Publish when you are ready to update the live site.");
        await load();
      } catch (e: any) { toast(e?.message ?? "Restore failed.", "err"); }
      setBusy(false);
    },
  });

  return (
    <Shell title="Version History"><div>
      <div className="flex flex-wrap items-center gap-3 mb-2">
        <h1 className="font-display font-bold text-2xl">Version history</h1>
        <span className="text-sm text-muted2">{versions?.length ?? 0}/{VERSION_LIMIT} saved versions</span>
        <span className="flex-1" />
        <Btn variant="ghost" href="/dashboard/portfolios/main/edit">Back to editor</Btn>
      </div>
      <p className="text-sm text-muted2 mb-5">
        Snapshots keep your content, template, design, section order and media references.
        Restoring only changes your draft — the live portfolio stays untouched until you publish.
      </p>
      <Card className="p-5 mb-5">
        <h2 className="font-display font-bold mb-3">Save current draft as a version</h2>
        <div className="flex flex-wrap gap-2">
          <input className={`${inputCls} flex-1 min-w-[220px]`} value={name} maxLength={120}
            onChange={e => setName(e.target.value)}
            placeholder="Version name, e.g. Internship Application" aria-label="Version name" />
          <Btn onClick={() => void saveNamed()} disabled={busy}>Save version</Btn>
          <Btn variant="ghost" onClick={() => void duplicate()} disabled={busy}>
            <Copy size={15} />Duplicate portfolio</Btn>
        </div>
        <p className="text-xs text-muted2 mt-3">
          A duplicate is stored as a separate draft copy with its own unique URL slug.
          AstroPages keeps one active publishable portfolio per account, so restore a
          duplicate here to make it active (your current draft is backed up first).
        </p>
      </Card>
      {error && <Card className="p-5 mb-5 text-sm text-red-600 dark:text-red-300" role="alert">
        {error} <button type="button" className="font-bold underline ml-2" onClick={() => void load()}>Retry</button></Card>}
      {versions === null ? <Skeleton className="h-56" /> : versions.length === 0 ? (
        <Card className="p-10 text-center">
          <History className="mx-auto text-muted2" size={30} />
          <p className="font-display font-bold mt-3">No saved versions yet</p>
          <p className="text-sm text-muted2 mt-1">Save a named version above, or publish — every publish stores a snapshot here.</p>
        </Card>
      ) : (
        <ol className="relative border-l-2 border-border ml-3 space-y-4">
          {versions.map(v => (
            <li key={v.id} className="pl-6 relative">
              <span className={`absolute -left-[9px] top-5 w-4 h-4 rounded-full border-2 border-background ${v.kind === "published" ? "bg-emerald-400" : v.kind === "duplicate" ? "bg-violet-400" : "bg-accent"}`} />
              <Card className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <input aria-label="Version name" defaultValue={v.name} maxLength={120}
                    className="font-display font-bold bg-transparent outline-none min-w-[160px] flex-1"
                    onBlur={e => {
                      const next = e.target.value.trim();
                      if (next && next !== v.name)
                        void renameVersion(v.id, next).then(() => toast("Version renamed."))
                          .catch(() => toast("Rename failed.", "err"));
                    }} />
                  <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">{KIND_LABEL[v.kind]}</span>
                  <span className="text-xs text-muted2">{new Date(v.created_at).toLocaleString()}</span>
                </div>
                <p className="text-sm text-muted2 mt-1.5">
                  Template: {v.snapshot.template} · {v.snapshot.projects.length} projects
                  {v.slug ? ` · /p/${v.slug}` : ""}
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <Btn variant="ghost" onClick={() => setPreview(v)}><Eye size={15} />Preview</Btn>
                  <Btn variant="ghost" onClick={() => restore(v)} disabled={busy}>
                    <RotateCcw size={15} />Restore to draft</Btn>
                  <Btn variant="danger" onClick={() => setConfirm({
                    title: `Delete “${v.name}”?`,
                    body: "This saved version will be permanently removed. Your draft and live portfolio are not affected.",
                    action: () => void deleteVersion(v.id)
                      .then(() => { toast("Version deleted."); return load(); })
                      .catch(() => toast("Delete failed.", "err")),
                  })}><Trash2 size={15} />Delete</Btn>
                </div>
              </Card>
            </li>
          ))}
        </ol>
      )}
      {preview && (
        <div className="ui-fade fixed inset-0 z-[110] flex flex-col bg-background" role="dialog" aria-modal="true"
          aria-label={`Preview of version ${preview.name}`}>
          <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
            <p className="font-display font-bold inline-flex items-center gap-2">
              <Pencil size={15} className="text-accent" />{preview.name}</p>
            <span className="text-xs text-muted2">{KIND_LABEL[preview.kind]} · {new Date(preview.created_at).toLocaleString()}</span>
            <span className="flex-1" />
            <Btn onClick={() => { const v = preview; setPreview(null); restore(v); }}>
              <Rocket size={15} />Restore this version</Btn>
            <button type="button" onClick={() => setPreview(null)} aria-label="Close preview"
              className="grid place-items-center w-9 h-9 rounded-full border border-border hover:bg-muted"><X size={16} /></button>
          </div>
          <div className="flex-1 overflow-y-auto"><PortfolioView d={preview.snapshot} /></div>
        </div>
      )}
      <Confirm open={!!confirm} title={confirm?.title ?? ""} body={confirm?.body ?? ""}
        onCancel={() => setConfirm(null)}
        onConfirm={() => { confirm?.action(); setConfirm(null); }} />
    </div></Shell>
  );
}
