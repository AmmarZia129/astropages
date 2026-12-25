"use client";
import React, { useEffect, useState } from "react";
import { Compass } from "lucide-react";
import { useApp } from "@/lib/store";
import type { Snapshot } from "@/lib/utilities/logic";
import { Btn, Logo, Skeleton } from "@/components/ui/ui";
import PortfolioView from "@/components/templates/PortfolioView";
import ReportPortfolio from "@/components/ReportPortfolio";
import {trackView} from "@/lib/admin/data";

type State =
  | { status: "loading" }
  | { status: "not-found" }
  | { status: "ready"; snapshot: Snapshot };

export default function PublicClient({ slug }: { slug: string }) {
  const { getPublic } = useApp();
  const [state, setState] = useState<State>({ status: "loading" });
  // Aggregate page-view counting once published content loads
  // (once per session/day, no visitor data stored).
  useEffect(() => { if (state.status === "ready") trackView(slug); }, [state.status, slug]);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    getPublic(slug)
      .then((snapshot) => {
        if (cancelled) return;
        setState(snapshot ? { status: "ready", snapshot } : { status: "not-found" });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "not-found" });
      });
    return () => {
      cancelled = true;
    };
  }, [slug, getPublic]);

  if (state.status === "loading") {
    return (
      <div className="min-h-screen bg-ink font-sans text-mist" aria-busy="true" aria-label="Loading portfolio">
        <div className="mx-auto max-w-4xl px-5 py-14">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-9 w-36 rounded-full" />
          </div>
          <Skeleton className="mt-16 h-5 w-56" />
          <Skeleton className="mt-5 h-16 w-3/4" />
          <Skeleton className="mt-6 h-5 w-2/3" />
          <Skeleton className="mt-3 h-5 w-1/2" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
          </div>
          <p className="mt-10 text-center text-sm text-muted2">Loading portfolio…</p>
        </div>
      </div>
    );
  }

  if (state.status === "not-found") {
    return (
      <div className="grid min-h-screen place-items-center bg-ink px-5 font-sans text-mist">
        <div className="w-full max-w-md text-center">
          <div className="flex justify-center">
            <Logo />
          </div>
          <span className="mx-auto mt-12 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-accent/25 to-violet2/25 text-accent">
            <Compass size={30} />
          </span>
          <h1 className="mt-6 font-display text-3xl font-extrabold">Portfolio not found</h1>
          <p className="mt-3 leading-relaxed text-muted2">
            There is no published portfolio at{" "}
            <span className="font-semibold text-mist">/p/{slug}</span>. It may have been
            unpublished, renamed, or the link may have a typo.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Btn href="/">Go to AstroPages</Btn>
            <Btn href="/templates" variant="ghost">Explore Templates</Btn>
          </div>
          <p className="mt-10 text-sm text-muted2">
            Want a page like this for yourself?{" "}
            <a href="/register" className="font-semibold text-accent hover:underline">
              Create your free portfolio
            </a>
            .
          </p>
        </div>
      </div>
    );
  }

  const { data } = state.snapshot;
  // Branding shows by default (free plan). A Pro snapshot is stored with
  // branding === false, which is the only thing that hides it.
  const branding = (data as { branding?: boolean }).branding !== false;

  return (
    <div className="min-h-screen font-sans">
      <PortfolioView d={data} branding={branding} />
      <ReportPortfolio slug={slug} />
    </div>
  );
}
