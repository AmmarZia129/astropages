import type { Metadata } from "next";
import PublicClient from "./PublicClient";

// Note: the portfolio snapshot itself is loaded client-side (demo mode keeps it
// in localStorage, and the Supabase fetch goes through the app store), so
// metadata is derived from the slug. That keeps titles sensible for shared
// links in both modes; per-portfolio OG data can be added server-side later
// by querying published_portfolios here.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const name = slug
    .replace(/^demo-/, "")
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
  const title = slug.startsWith("demo-")
    ? `${name} template demo — AstroPages`
    : `${name || "Portfolio"} — AstroPages`;
  return {
    title,
    description: "A professional portfolio built with AstroPages. Your portfolio. Your identity.",
    openGraph: {
      title,
      description: "A professional portfolio built with AstroPages.",
      type: "profile",
    },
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
