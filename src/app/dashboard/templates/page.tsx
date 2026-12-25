"use client";
import React from "react";
import { Check, Lock, Crown, FlaskConical } from "lucide-react";
import Shell from "@/components/dashboard/Shell";
import PortfolioView from "@/components/templates/PortfolioView";
import { Btn, Card, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import { canUseTemplate } from "@/lib/utilities/logic";
import { TEMPLATES, type TemplateId } from "@/types";

export default function TemplatesPage() {
  const { data, setData, plan, demo, setDemoPlan } = useApp();
  const toast = useToast();

  const select = (id: TemplateId) => {
    if (id === data.template) return;
    setData({ ...data, template: id });
    toast(`Template switched to ${TEMPLATES.find((t) => t.id === id)?.name}. Your content is unchanged.`);
  };

  return (
    <Shell title="Templates">
      <div className="flex flex-wrap items-start gap-3 mb-5">
        <div>
          <h2 className="font-display font-bold text-xl">Choose your template</h2>
          <p className="text-sm text-muted2 mt-0.5">Previews below use your real portfolio content. Switching templates never deletes or changes your data.</p>
        </div>
        <span className="flex-1" />
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border ${plan === "pro" ? "border-amber-400/50 text-amber-300 bg-amber-400/10" : "border-white/15 text-muted2"}`}>
          {plan === "pro" ? <><Crown size={13} />Pro plan</> : "Free plan"}
        </span>
      </div>

      {demo && (
        <Card className="p-4 mb-5 flex flex-wrap items-center gap-3 border-dashed">
          <FlaskConical size={18} className="text-accent shrink-0" />
          <p className="text-sm text-muted2 flex-1 min-w-[220px]">
            <span className="text-mist font-semibold">Demo mode:</span> toggle your plan to preview Pro templates. This only affects this browser demo — no payment is involved.
          </p>
          <div className="inline-flex rounded-xl border border-white/10 overflow-hidden" role="group" aria-label="Demo plan">
            {(["free", "pro"] as const).map((p) => (
              <button key={p} type="button" aria-pressed={plan === p}
                onClick={() => { setDemoPlan(p); toast(`Demo plan set to ${p === "pro" ? "Pro" : "Free"}.`); }}
                className={`px-4 py-2 text-sm font-medium capitalize ${plan === p ? "bg-accent/20 text-accent" : "text-muted2 hover:bg-white/5"}`}>
                {p}
              </button>
            ))}
          </div>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        {TEMPLATES.map((t) => {
          const usable = canUseTemplate(plan, t.id);
          const current = data.template === t.id;
          return (
            <Card key={t.id} className={`overflow-hidden ${current ? "border-accent/60 ring-1 ring-accent/40" : ""}`}>
              {/* Live mini preview of the user's own data in this template */}
              <div className="relative h-60 overflow-hidden bg-ink pointer-events-none select-none" aria-hidden="true">
                <div className="absolute top-0 left-0 w-[1080px] origin-top-left scale-[0.34] sm:scale-[0.42] xl:scale-[0.5]">
                  <PortfolioView d={{ ...data, template: t.id }} branding={false} />
                </div>
                <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 to-transparent" />
                {!usable && (
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 border border-amber-400/50 text-amber-300 px-3 py-1 text-xs font-semibold">
                    <Lock size={12} />Pro
                  </span>
                )}
                {current && (
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-accent text-ink px-3 py-1 text-xs font-bold">
                    <Check size={12} />Current
                  </span>
                )}
              </div>

              <div className="p-5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display font-bold text-lg text-mist">{t.name}</h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${t.plan === "pro" ? "bg-amber-400/15 text-amber-300" : "bg-emerald-400/15 text-emerald-300"}`}>
                    {t.plan === "pro" ? "Pro" : "Free"}
                  </span>
                </div>
                <p className="text-sm text-muted2 mt-1.5">{t.description}</p>
                <p className="text-xs text-muted2 mt-2">Best for: {t.audience}</p>
                <div className="mt-4">
                  {current ? (
                    <Btn variant="ghost" disabled><Check size={16} />In use</Btn>
                  ) : usable ? (
                    <Btn onClick={() => select(t.id)}>Use this template</Btn>
                  ) : (
                    <Btn href="/dashboard/upgrade"><Crown size={16} />Upgrade to Pro to unlock</Btn>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <p className="text-sm text-muted2 mt-5">
        After switching, fine-tune colours, fonts and sections in{" "}
        <a href="/dashboard/appearance" className="text-accent hover:underline">Appearance</a>, then re-publish from{" "}
        <a href="/dashboard/publishing" className="text-accent hover:underline">Publishing</a> so visitors see the new design.
      </p>
    </Shell>
  );
}
