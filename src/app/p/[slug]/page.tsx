import type { Metadata } from "next";
import PublicClient from "./PublicClient";
import { serverClient } from "@/lib/supabase/server";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://astropages-six.vercel.app";

/* Server-side metadata from the published snapshot (real name/headline/photo),
   falling back to slug-derived text in demo mode or before publishing. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const canonical = `${SITE}/p/${slug}`;
  let name = slug.replace(/^demo-/, "").split("-").filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  let description = "A professional portfolio built with AstroPages. Your portfolio. Your identity.";
  let image = `${SITE}/og-default.svg`;
  try {
    const sb = await serverClient();
    if (sb && !slug.startsWith("demo-")) {
      const { data: row } = await sb.from("published_portfolios")
        .select("snapshot").eq("slug", slug).maybeSingle();
      const d = (row as any)?.snapshot?.data;
      if (d?.name) {
        name = d.name;
        description = [d.title, d.intro].filter(Boolean).join(" — ").slice(0, 200) || description;
        if (typeof d.photo === "string" && d.photo.startsWith("https://")) image = d.photo;
      }
    }
  } catch { /* metadata must never break the page */ }
  const title = slug.startsWith("demo-")
    ? `${name} template demo — AstroPages`
    : `${name || "Portfolio"} — AstroPages`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title, description, type: "profile", url: canonical,
      images: [{ url: image, alt: `${name || "Portfolio"} on AstroPages` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function PublicPortfolioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <PublicClient slug={slug} />;
}
