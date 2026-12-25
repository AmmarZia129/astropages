"use client";
import React from "react";
import { Crown, FlaskConical } from "lucide-react";
import Shell from "@/components/dashboard/Shell";
import Gallery from "@/components/templates/Gallery";
import { Card, Confirm, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import { canUseTemplate, switchTemplate, unsupportedSections } from "@/lib/utilities/logic";
import { resolveTemplateId, type TemplateMeta } from "@/types";

export default function TemplatesPage() {
  const { data, setData, plan, demo, setDemoPlan, flags } = useApp();
  const toast = useToast();
  const [pending, setPending] = React.useState<{ t: TemplateMeta; unsupported: string[] } | null>(null);

  const select = (t: TemplateMeta) => {
    if (resolveTemplateId(data.template) === t.id) return;
    if (!canUseTemplate(plan, t.id)) {
      toast(`${t.name} is a Premium template — upgrade to Pro to publish with it.`, "err");
      return;
    }
    const unsupported = unsupportedSections(data, t.id);
    if (unsupported.length) { setPending({ t, unsupported }); return; }
    setData(switchTemplate(data, t.id));
    toast(`Template switched to ${t.name}. Your content is unchanged.`);
  };

  return (
    <Shell title="Templates">
      <div className="flex flex-wrap items-start gap-3 mb-5">
        <div>
          <h2 className="font-display font-bold text-xl">Choose your template</h2>
          <p className="text-sm text-muted2 mt-0.5">Previews use your real portfolio content. Switching templates never deletes or changes your data.</p>
        </div>
        <span className="flex-1" />
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border ${plan === "pro" ? "border-amber-400/50 text-amber-700 dark:text-amber-300 bg-amber-400/10" : "border-border text-muted2"}`}>
          {plan === "pro" ? <><Crown size={13} />Pro plan</> : "Free plan"}
        </span>
      </div>

      {demo && (
        <Card className="p-4 mb-5 flex flex-wrap items-center gap-3 border-dashed">
          <FlaskConical size={18} className="text-accent shrink-0" />
          <p className="text-sm text-muted2 flex-1 min-w-[220px]">
            <span className="text-mist font-semibold">Demo mode:</span> toggle your plan to preview Premium templates. This only affects this browser demo — no payment is involved.
          </p>
          <div className="inline-flex rounded-xl border border-border overflow-hidden" role="group" aria-label="Demo plan">
            {(["free", "pro"] as const).map((p) => (
              <button key={p} type="button" aria-pressed={plan === p}
                onClick={() => { setDemoPlan(p); toast(`Demo plan set to ${p === "pro" ? "Pro" : "Free"}.`); }}
                className={`px-4 py-2 text-sm font-medium capitalize ${plan === p ? "bg-accent/20 text-accent" : "text-muted2 hover:bg-muted"}`}>
                {p}
              </button>
            ))}
          </div>
        </Card>
      )}

      {flags.template_gallery ? <Gallery onUse={select} ownData /> : (
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <h2 className="font-display font-bold text-lg">Template gallery is paused</h2>
          <p className="text-sm text-muted-foreground mt-2">Switching templates is temporarily disabled by the platform team. Your current template and content are unaffected.</p>
        </div>
      )}
      <Confirm open={!!pending} title={pending ? `Switch to ${pending.t.name}?` : ""}
        body={pending ? `This template does not display your ${pending.unsupported.join(" and ")} section${pending.unsupported.length > 1 ? "s" : ""}. The content stays saved and reappears if you switch back. Cancel keeps your current template.` : ""}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) {
            setData(switchTemplate(data, pending.t.id));
            toast(`Template switched to ${pending.t.name}. Your content is unchanged.`);
          }
          setPending(null);
        }} />
    </Shell>
  );
}
