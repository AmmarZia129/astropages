"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Compass, ExternalLink, Github, X } from "lucide-react";
import { useApp } from "@/lib/store";
import { Btn, Logo, Skeleton } from "@/components/ui/ui";
import { findProjectBySlug, uniqueProjectSlugs } from "@/lib/utilities/logic";
import { trackEvent } from "@/lib/user/data";
import type { PortfolioData, Project } from "@/types";

export default function CaseStudyClient({ slug, projectSlug }: { slug: string; projectSlug: string }) {
  const { getPublic } = useApp();
  const [state, setState] = useState<
    | { status: "loading" } | { status: "not-found" }
    | { status: "ready"; data: PortfolioData; project: Project }
  >({ status: "loading" });
  const [lightbox, setLightbox] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPublic(slug).then(snapshot => {
      if (cancelled) return;
      const project = snapshot ? findProjectBySlug(snapshot.data.projects, projectSlug) : undefined;
      setState(snapshot && project
        ? { status: "ready", data: snapshot.data, project }
        : { status: "not-found" });
    }).catch(() => { if (!cancelled) setState({ status: "not-found" }); });
    return () => { cancelled = true; };
  }, [slug, projectSlug, getPublic]);

  useEffect(() => {
    if (state.status === "ready") trackEvent("project_view", slug, projectSlug);
  }, [state.status, slug, projectSlug]);
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setLightbox(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  if (state.status === "loading") return (
    <div className="min-h-screen bg-ink text-mist" aria-busy="true" aria-label="Loading project">
      <div className="mx-auto max-w-4xl px-5 py-14 space-y-5">
        <Skeleton className="h-6 w-44" /><Skeleton className="h-14 w-3/4" />
        <Skeleton className="h-72" /><Skeleton className="h-40" />
      </div>
    </div>
  );
  if (state.status === "not-found") return (
    <div className="grid min-h-screen place-items-center bg-ink px-5 text-mist">
      <div className="w-full max-w-md text-center">
        <div className="flex justify-center"><Logo /></div>
        <span className="mx-auto mt-12 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-accent/25 to-violet2/25 text-accent">
          <Compass size={30} /></span>
        <h1 className="mt-6 font-display text-3xl font-extrabold">Project not found</h1>
        <p className="mt-3 text-muted2">
          This project is not part of the published portfolio at /p/{slug}.
          Draft projects stay private until the owner publishes.
        </p>
        <div className="mt-8"><Btn href={`/p/${slug}`}>Back to portfolio</Btn></div>
      </div>
    </div>
  );

  const { data, project: pr } = state;
  const a = data.appearance;
  const accent = a?.accent || "#39D5FF";
  const slugs = uniqueProjectSlugs(data.projects);
  const idx = data.projects.findIndex(p => p.id === pr.id);
  const next = data.projects.length > 1 ? data.projects[(idx + 1) % data.projects.length] : null;
  const gallery = [pr.image, ...(pr.screenshots ?? [])].filter(Boolean);
  const block = (title: string, body?: string) => body ? (
    <section key={title} className="mt-10">
      <h2 className="font-display font-bold text-2xl">{title}</h2>
      {body.split(/\n{2,}/).map((para, i) => (
        <p key={i} className="mt-3 leading-relaxed text-muted2 whitespace-pre-line">{para}</p>
      ))}
    </section>
  ) : null;

  return (
    <div className="min-h-screen bg-ink font-sans text-mist">
      <main className="mx-auto max-w-4xl px-5 py-10">
        <Link href={`/p/${slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold hover:text-accent">
          <ArrowLeft size={15} />Back to {data.name || "portfolio"}</Link>
        {pr.category && <p className="mt-8 text-xs font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>{pr.category}</p>}
        <h1 className="font-display font-extrabold text-4xl sm:text-5xl mt-2 leading-tight">{pr.title}</h1>
        {pr.description && <p className="mt-4 text-lg leading-relaxed text-muted2">{pr.description}</p>}
        <div className="flex flex-wrap gap-x-6 gap-y-2 mt-5 text-sm text-muted2">
          {pr.role && <span><strong className="text-mist">Role:</strong> {pr.role}</span>}
          {pr.duration && <span><strong className="text-mist">Duration:</strong> {pr.duration}</span>}
          {pr.featured && <span className="font-bold" style={{ color: accent }}>Featured project</span>}
        </div>
        {pr.technologies.length > 0 && (
          <ul className="flex flex-wrap gap-2 mt-5" aria-label="Technologies used">
            {pr.technologies.map(t => (
              <li key={t} className="rounded-full border border-border px-3 py-1 text-sm">{t}</li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-3 mt-6">
          {pr.url && <Btn href={pr.url} onClick={() => trackEvent("external_click", slug)}>
            <ExternalLink size={15} />Live demo</Btn>}
          {pr.repo && <Btn href={pr.repo} variant="ghost" onClick={() => trackEvent("external_click", slug)}>
            <Github size={15} />View code</Btn>}
        </div>
        {pr.image && (
          <button type="button" onClick={() => setLightbox(pr.image)} className="block w-full mt-9"
            aria-label={`Enlarge ${pr.title} cover image`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pr.image} alt={`${pr.title} cover`} className="w-full rounded-3xl border border-border object-cover" />
          </button>
        )}
        {block("Overview", pr.description)}
        {block("The problem", pr.problem)}
        {block("The solution", pr.solution)}
        {block("Process", pr.process)}
        {block("Challenges", pr.challenges)}
        {gallery.length > 1 && (
          <section className="mt-10">
            <h2 className="font-display font-bold text-2xl">Gallery</h2>
            <div className="grid sm:grid-cols-2 gap-4 mt-4">
              {gallery.map((src, i) => (
                <button key={src + i} type="button" onClick={() => setLightbox(src)}
                  aria-label={`Enlarge screenshot ${i + 1} of ${pr.title}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`${pr.title} screenshot ${i + 1}`}
                    className="w-full h-56 object-cover rounded-2xl border border-border" loading="lazy" />
                </button>
              ))}
            </div>
          </section>
        )}
        {block("Results", pr.results)}
        {block("Lessons learned", pr.lessons)}
        {next && (
          <Link href={`/p/${slug}/projects/${slugs.get(next.id)}`}
            className="mt-14 flex items-center justify-between gap-4 rounded-3xl border border-border bg-card/70 p-6 hover:border-accent/50">
            <span>
              <span className="block text-xs font-bold uppercase tracking-widest text-muted2">Next project</span>
              <span className="block font-display font-bold text-xl mt-1">{next.title}</span>
            </span>
            <ArrowRight size={22} style={{ color: accent }} />
          </Link>
        )}
        <footer className="mt-12 border-t border-border pt-6 text-sm text-muted2 flex flex-wrap gap-3 justify-between">
          <span>{data.name} · {data.title}</span>
          <Link href="/" className="hover:text-accent">Built with AstroPages</Link>
        </footer>
      </main>
      {lightbox && (
        <div className="ui-overlay fixed inset-0 z-[120] grid place-items-center bg-black/90 p-4" role="dialog"
          aria-modal="true" aria-label="Enlarged image" onClick={() => setLightbox(null)}>
          <button type="button" aria-label="Close enlarged image"
            className="absolute top-4 right-4 grid place-items-center w-10 h-10 rounded-full bg-white/10 text-white">
            <X size={18} /></button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightbox} alt={`${pr.title} enlarged`} className="max-h-[90vh] max-w-full rounded-2xl object-contain" />
        </div>
      )}
    </div>
  );
}
