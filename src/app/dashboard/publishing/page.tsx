"use client";
import React, { useEffect, useRef, useState } from "react";
import { Rocket, Copy, ExternalLink, Globe, EyeOff, CheckCircle2, FilePenLine, Share2 } from "lucide-react";
import Shell from "@/components/dashboard/Shell";
import { Btn, Card, Confirm, Field, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import { slugify, validateSlug } from "@/lib/utilities/logic";
import ShareDialog from "@/components/share/ShareDialog";

const fmt = (iso: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
};

export default function PublishingPage() {
  const { data, setData, publish, unpublish } = useApp();
  const toast = useToast();
  const [slugInput, setSlugInput] = useState(data.slug);
  const [origin, setOrigin] = useState("");
  const [busy, setBusy] = useState<"publish" | "unpublish" | null>(null);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const touched = useRef(false);

  useEffect(() => { setOrigin(window.location.origin); }, []);
  // Keep the input in sync with the loaded portfolio until the user starts typing.
  useEffect(() => { if (!touched.current) setSlugInput(data.slug); }, [data.slug]);

  const slug = slugify(slugInput);
  const check = validateSlug(slug);
  const publicPath = `/p/${slug || "your-slug"}`;
  const publicUrl = origin ? `${origin}${publicPath}` : publicPath;
  const hasUnpublishedChanges =
    data.published && data.publishedAt !== null && new Date(data.updatedAt) > new Date(data.publishedAt);

  const onSlugChange = (v: string) => {
    touched.current = true;
    setSlugInput(v);
    const s = slugify(v);
    if (s !== data.slug) setData({ ...data, slug: s });
  };

  const onPublish = async () => {
    if (!check.ok) { toast(check.error ?? "Choose a valid slug first.", "err"); return; }
    setBusy("publish");
    const err = await publish();
    setBusy(null);
    if (err) toast(err, "err");
    else {
      toast(data.published ? "Republished — visitors now see your latest version." : "Published! Your portfolio is live.");
      setShareOpen(true);
    }
  };

  const onUnpublish = async () => {
    setConfirmUnpublish(false);
    setBusy("unpublish");
    await unpublish();
    setBusy(null);
    toast("Unpublished. Your public page is no longer reachable; your draft is kept.");
  };

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast("Public URL copied.");
    } catch {
      toast("Could not copy automatically — select and copy the URL manually.", "err");
    }
  };

  const seoTitle = data.name ? `${data.name}${data.title ? ` — ${data.title}` : ""}` : "Your Name — Portfolio";
  const seoDesc = (data.intro || data.about || "Professional portfolio built with AstroPages.").slice(0, 160);

  return (
    <Shell title="Publishing">
      <div className="max-w-3xl space-y-5">
        <div>
          <h2 className="font-display font-bold text-xl">Publish your portfolio</h2>
          <p className="text-sm text-muted2 mt-0.5">Choose your public URL, then publish a snapshot of your current draft.</p>
        </div>

        {/* Status */}
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-3">
            {data.published
              ? <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 px-3 py-1.5 text-xs font-bold"><CheckCircle2 size={14} />Published</span>
              : <span className="inline-flex items-center gap-1.5 rounded-full bg-muted text-muted2 px-3 py-1.5 text-xs font-bold"><EyeOff size={14} />Not published</span>}
            {hasUnpublishedChanges && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 text-amber-700 dark:text-amber-300 px-3 py-1.5 text-xs font-bold">
                <FilePenLine size={14} />Draft has unpublished changes
              </span>
            )}
          </div>
          <dl className="grid sm:grid-cols-2 gap-3 mt-4 text-sm">
            <div><dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Last published</dt><dd className="text-mist mt-0.5">{fmt(data.publishedAt)}</dd></div>
            <div><dt className="text-muted2 text-xs uppercase tracking-wider font-semibold">Draft last edited</dt><dd className="text-mist mt-0.5">{fmt(data.updatedAt)}</dd></div>
          </dl>
          <p className="text-sm text-muted2 mt-4 leading-relaxed">
            <span className="text-mist font-semibold">Draft vs published:</span> everything you edit in the Editor, Projects,
            Templates and Appearance pages is your private draft and autosaves as you type. Visitors only ever see the
            snapshot taken when you press Publish. Editing afterwards does not change your live page until you republish.
          </p>
        </Card>

        {/* Slug + actions */}
        <Card className="p-5 space-y-4">
          <Field label="Public URL slug"
            hint="Lowercase letters, numbers and hyphens. Availability is checked when you publish — if someone else already uses this slug, publishing will tell you.">
            <span className="flex items-stretch">
              <span className="hidden sm:inline-flex items-center rounded-l-xl border border-r-0 border-border bg-muted/60 px-3 text-sm text-muted2 whitespace-nowrap">{origin ? `${origin.replace(/^https?:\/\//, "")}/p/` : "/p/"}</span>
              <input className={`${inputCls} sm:rounded-l-none`} value={slugInput} maxLength={60}
                onChange={(e) => onSlugChange(e.target.value)}
                onBlur={() => setSlugInput(slug)}
                placeholder="your-name" aria-invalid={!check.ok} />
            </span>
          </Field>
          {!check.ok
            ? <p className="text-sm text-red-600 dark:text-red-300">{check.error}</p>
            : slug !== slugInput
              ? <p className="text-sm text-muted2">Your URL will be <span className="text-accent font-medium">{publicUrl}</span></p>
              : <p className="text-sm text-emerald-700 dark:text-emerald-300">Slug looks valid. Uniqueness is confirmed on publish.</p>}

          <div className="flex flex-wrap gap-3 pt-1">
            <Btn onClick={onPublish} disabled={busy !== null || !check.ok}>
              <Rocket size={16} />{busy === "publish" ? "Publishing…" : data.published ? "Republish latest draft" : "Publish portfolio"}
            </Btn>
            {data.published && (
              <Btn variant="ghost" onClick={() => setConfirmUnpublish(true)} disabled={busy !== null}>
                <EyeOff size={16} />{busy === "unpublish" ? "Unpublishing…" : "Unpublish"}
              </Btn>
            )}
          </div>

          <div className="rounded-xl border border-border bg-ink/60 px-4 py-3 flex flex-wrap items-center gap-3">
            <Globe size={16} className="text-accent shrink-0" />
            <span className="text-sm text-mist break-all flex-1 min-w-[200px]">{publicUrl}</span>
            <button type="button" onClick={copyUrl} disabled={!check.ok}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted2 hover:bg-muted hover:text-mist disabled:opacity-40">
              <Copy size={13} />Copy
            </button>
            {data.published && check.ok && (
              <button type="button" onClick={() => setShareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted2 hover:bg-muted hover:text-mist">
                <Share2 size={13} />Share + QR
              </button>
            )}
            {data.published && check.ok ? (
              <a href={publicPath} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted2 hover:bg-muted hover:text-mist">
                <ExternalLink size={13} />Open live page
              </a>
            ) : (
              <span className="text-xs text-muted2">Publish first to open the live page.</span>
            )}
          </div>
        </Card>

        {/* SEO / social preview */}
        <Card className="p-5 space-y-4">
          <div>
            <h3 className="font-display font-bold">Search &amp; social preview</h3>
            <p className="text-sm text-muted2 mt-0.5">Generated automatically from your name, title, intro and photo.</p>
          </div>
          <div className="rounded-xl bg-white p-4">
            <p className="text-xs text-muted-foreground truncate">{publicUrl}</p>
            <p className="text-lg text-[#1a0dab] leading-snug mt-0.5 truncate">{seoTitle}</p>
            <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{seoDesc}</p>
          </div>
          <div className="rounded-xl border border-border overflow-hidden">
            {data.photo
              ? <img src={data.photo} alt="Open Graph preview" className="w-full h-44 object-cover" />
              : <div className="w-full h-44 grid place-items-center bg-gradient-to-br from-accent/30 to-violet2/40">
                  <span className="font-display font-extrabold text-4xl text-white">{(data.name || "A").split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>
                </div>}
            <div className="bg-surface px-4 py-3">
              <p className="text-[11px] uppercase tracking-wider text-muted2 truncate">{origin ? origin.replace(/^https?:\/\//, "") : "astropages"}</p>
              <p className="text-sm font-semibold text-mist truncate mt-0.5">{seoTitle}</p>
              <p className="text-xs text-muted2 line-clamp-2 mt-0.5">{seoDesc}</p>
            </div>
          </div>
          <p className="text-xs text-muted2">Tip: a clear intro (under 160 characters) and a profile photo make shared links look their best.</p>
        </Card>
      </div>

      <Confirm open={confirmUnpublish} title="Unpublish your portfolio?"
        body="Your public page will stop being reachable immediately. Your draft, content and slug are kept, and you can republish any time."
        onCancel={() => setConfirmUnpublish(false)} onConfirm={onUnpublish} />
      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} data={data} url={publicUrl} />
    </Shell>
  );
}
