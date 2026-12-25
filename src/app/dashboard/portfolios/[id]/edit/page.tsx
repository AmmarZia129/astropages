"use client";
import React, { Suspense } from "react";
import Shell from "@/components/dashboard/Shell";
import LiveEditor from "@/components/editor/LiveEditor";
import { Skeleton } from "@/components/ui/ui";

/* Live visual editor. AstroPages currently gives each account one primary
   portfolio, so [id] is "main" (any value opens that same portfolio);
   saved copies live in Version history. */
export default function EditPortfolioPage() {
  return (
    <Shell title="Live Editor" subtitle="Edit your draft with a real-time preview">
      <Suspense fallback={<Skeleton className="h-[70vh]" />}>
        <LiveEditor />
      </Suspense>
    </Shell>
  );
}
