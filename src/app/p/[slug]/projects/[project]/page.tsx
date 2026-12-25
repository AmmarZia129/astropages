import type { Metadata } from "next";
import CaseStudyClient from "./CaseStudyClient";
import { serverClient } from "@/lib/supabase/server";
import { findProjectBySlug } from "@/lib/utilities/logic";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://astropages-six.vercel.app";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; project: string }>;
}): Promise<Metadata> {
  const { slug, project } = await params;
  const canonical = `${SITE}/p/${slug}/projects/${project}`;
  let title = "Project case study — AstroPages";
  let description = "A project case study published with AstroPages.";
  let image = `${SITE}/og-default.svg`;
  try {
    const sb = await serverClient();
    if (sb) {
      const { data: row } = await sb.from("published_portfolios")
        .select("snapshot").eq("slug", slug).maybeSingle();
      const d = (row as any)?.snapshot?.data;
      const pr = d ? findProjectBySlug(d.projects ?? [], project) : undefined;
      if (pr) {
        title = `${pr.title} — ${d.name || "Portfolio"} | AstroPages`;
        description = (pr.description || description).slice(0, 200);
        if (typeof pr.image === "string" && pr.image.startsWith("https://")) image = pr.image;
      }
    }
  } catch { /* metadata must never break the page */ }
  return {
    title, description, alternates: { canonical },
    openGraph: { title, description, type: "article", url: canonical, images: [{ url: image }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string; project: string }>;
}) {
  const { slug, project } = await params;
  return <CaseStudyClient slug={slug} projectSlug={project} />;
}
