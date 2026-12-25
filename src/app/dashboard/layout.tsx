import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard — AstroPages",
  description: "Edit, preview and publish your AstroPages portfolio.",
};

// Each dashboard page renders <Shell> itself so it can pass its own title;
// this layout is a passthrough.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
