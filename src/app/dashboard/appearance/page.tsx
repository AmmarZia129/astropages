"use client";
import React, { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, ChevronUp, ChevronDown, Lock, Crown, RotateCcw, FlaskConical, Sun, Moon, Monitor, LayoutTemplate } from "lucide-react";
import Shell from "@/components/dashboard/Shell";
import PortfolioView, { GRADIENT_PRESETS } from "@/components/templates/PortfolioView";
import ImageUpload from "@/components/shared/ImageUpload";
import { Btn, Card, Confirm, Field, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import { isProActive } from "@/lib/utilities/logic";
import { DEFAULT_APPEARANCE, normalizeAppearance, type Appearance, type PortfolioMode } from "@/types";

const ACCENTS = ["#39D5FF", "#8B5CF6", "#60A5FA", "#34D399", "#F59E0B", "#F472B6", "#F87171", "#C9A227"];
const BACKGROUNDS: { value: string; label: string }[] = [
  { value: "#080D18", label: "Midnight" },
  { value: "#0D0A1F", label: "Violet night" },
  { value: "#0A0906", label: "Onyx" },
  { value: "#101820", label: "Slate" },
  { value: "#0B1F1A", label: "Deep teal" },
  { value: "#1A120B", label: "Espresso" },
];
const FONTS: { id: Appearance["font"]; label: string; cls: string; hint: string }[] = [
  { id: "modern", label: "Modern", cls: "font-sans", hint: "Clean sans-serif" },
  { id: "editorial", label: "Editorial", cls: "font-serif2", hint: "Magazine serif" },
  { id: "technical", label: "Technical", cls: "font-mono2", hint: "Monospace, developer feel" },
  { id: "elegant", label: "Elegant", cls: "font-serif2", hint: "Refined serif" },
];
const SECTION_LABELS: Record<string, string> = {
  about: "About", skills: "Skills", projects: "Projects",
  education: "Education", experience: "Experience", contact: "Contact",
  certifications: "Certifications", achievements: "Achievements",
};

const hex = (v: string, fallback: string) => (/^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback);

export default function AppearancePage() {
  const { data, setData, plan, proExpires, demo, setDemoPlan, settings } = useApp();
  const toast = useToast();
  const [confirmReset, setConfirmReset] = useState(false);
  const pro = isProActive(plan, proExpires);
  const a = normalizeAppearance(data.appearance);

  const patch = (p: Partial<Appearance>) => setData({ ...data, appearance: { ...a, ...p } });

  const toggleSection = (s: string) =>
    patch({ hidden: a.hidden.includes(s) ? a.hidden.filter((x) => x !== s) : [...a.hidden, s] });

  const moveSection = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= a.sections.length) return;
    const sections = [...a.sections];
    [sections[i], sections[j]] = [sections[j], sections[i]];
    patch({ sections });
  };

  const proLock = (what: string) => (
    <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-4">
      <p className="text-sm text-mist font-semibold inline-flex items-center gap-2"><Lock size={15} className="text-amber-700 dark:text-amber-300" />{what} is a Pro feature</p>
      <p className="text-sm text-muted2 mt-1">
        Upgrade to Pro (${settings.plans.pro_price_usd}/month) to unlock it.
        {demo && " In this demo you can also flip the demo plan toggle below to preview Pro instantly — no payment involved."}
      </p>
      <div className="flex flex-wrap gap-3 mt-3">
        <Btn href="/dashboard/upgrade"><Crown size={15} />Upgrade to Pro</Btn>
        {demo && (
          <Btn variant="ghost" onClick={() => { setDemoPlan("pro"); toast("Demo plan set to Pro — advanced controls unlocked for preview."); }}>
            <FlaskConical size={15} />Demo: preview as Pro
          </Btn>
        )}
      </div>
    </div>
  );

  return (
    <Shell title="Appearance">
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-5 min-w-0">
          <div>
            <h2 className="font-display font-bold text-xl">Appearance</h2>
            <p className="text-sm text-muted2 mt-0.5">Changes apply to your draft instantly. Re-publish to show them to visitors.</p>
          </div>

          <Card className="p-5 space-y-5">
            <Field label="Accent colour">
              <div className="flex flex-wrap gap-2.5">
                {ACCENTS.map((c) => (
                  <button key={c} type="button" aria-label={`Accent ${c}`} aria-pressed={a.accent.toLowerCase() === c.toLowerCase()}
                    onClick={() => patch({ accent: c })}
                    className={`w-10 h-10 rounded-full border-2 transition ${a.accent.toLowerCase() === c.toLowerCase() ? "border-foreground scale-110" : "border-border hover:scale-105"}`}
                    style={{ background: c }} />
                ))}
              </div>
            </Field>

            <Field label="Background">
              <div className="flex flex-wrap gap-2.5">
                {BACKGROUNDS.map((b) => (
                  <button key={b.value} type="button" aria-pressed={a.background.toLowerCase() === b.value.toLowerCase()}
                    onClick={() => patch({ background: b.value })}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium inline-flex items-center gap-2 ${a.background.toLowerCase() === b.value.toLowerCase() ? "border-accent text-accent" : "border-border text-muted2 hover:bg-muted"}`}>
                    <span className="w-4 h-4 rounded-md border border-border" style={{ background: b.value }} />{b.label}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Portfolio appearance" hint="Independent of the AstroPages app theme — this is what your visitors see.">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" role="radiogroup" aria-label="Portfolio appearance mode">
                {([
                  { id: "template-default", label: "Template", Icon: LayoutTemplate, hint: "Template default" },
                  { id: "light", label: "Light", Icon: Sun, hint: "Always light" },
                  { id: "dark", label: "Dark", Icon: Moon, hint: "Always dark" },
                  { id: "system", label: "System", Icon: Monitor, hint: "Visitor's device" },
                ] as { id: PortfolioMode; label: string; Icon: any; hint: string }[]).map(({ id, label, Icon, hint }) => (
                  <button key={id} type="button" role="radio" aria-checked={(a.mode ?? "template-default") === id}
                    onClick={() => patch({ mode: id })}
                    className={`rounded-xl border px-3 py-3 text-left ${(a.mode ?? "template-default") === id ? "border-accent bg-accent/10" : "border-border hover:bg-muted"}`}>
                    <Icon size={17} className={(a.mode ?? "template-default") === id ? "text-accent" : "text-muted2"} />
                    <span className="block text-sm font-semibold mt-1.5">{label}</span>
                    <span className="block text-xs text-muted2">{hint}</span>
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Secondary colour">
              <div className="flex flex-wrap gap-2.5">
                {ACCENTS.map((c) => (
                  <button key={c} type="button" aria-label={`Secondary ${c}`} aria-pressed={(a.secondary ?? "").toLowerCase() === c.toLowerCase()}
                    onClick={() => patch({ secondary: c })}
                    className={`w-10 h-10 rounded-full border-2 transition ${(a.secondary ?? "").toLowerCase() === c.toLowerCase() ? "border-foreground scale-110" : "border-border hover:scale-105"}`}
                    style={{ background: c }} />
                ))}
              </div>
            </Field>

            <Field label="Background gradient" hint="Optional — overrides the background colour.">
              <div className="flex flex-wrap gap-2.5">
                <button type="button" aria-pressed={!a.bgGradient} onClick={() => patch({ bgGradient: "" })}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium ${!a.bgGradient ? "border-accent text-accent" : "border-border text-muted2 hover:bg-muted"}`}>None</button>
                {Object.entries(GRADIENT_PRESETS).map(([id, css]) => (
                  <button key={id} type="button" aria-pressed={a.bgGradient === id} onClick={() => patch({ bgGradient: id })}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium capitalize inline-flex items-center gap-2 ${a.bgGradient === id ? "border-accent text-accent" : "border-border text-muted2 hover:bg-muted"}`}>
                    <span className="w-6 h-4 rounded-md border border-border" style={{ background: css }} />{id.replace("-", " ")}
                  </button>
                ))}
              </div>
            </Field>

            <ImageUpload label="Profile image" value={data.photo} onChange={(v: string) => setData({ ...data, photo: v })} />

            {pro ? (
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Custom accent (Pro)">
                  <span className="flex items-center gap-2">
                    <input type="color" aria-label="Custom accent colour" value={hex(a.accent, "#39D5FF")}
                      onChange={(e) => patch({ accent: e.target.value })}
                      className="w-12 h-10 rounded-lg bg-ink border border-border cursor-pointer" />
                    <input className={inputCls} value={a.accent} onChange={(e) => patch({ accent: e.target.value })} placeholder="#39D5FF" />
                  </span>
                </Field>
                <Field label="Custom background (Pro)">
                  <span className="flex items-center gap-2">
                    <input type="color" aria-label="Custom background colour" value={hex(a.background, "#080D18")}
                      onChange={(e) => patch({ background: e.target.value })}
                      className="w-12 h-10 rounded-lg bg-ink border border-border cursor-pointer" />
                    <input className={inputCls} value={a.background} onChange={(e) => patch({ background: e.target.value })} placeholder="#080D18" />
                  </span>
                </Field>
              </div>
            ) : proLock("Custom colours")}

            <Field label="Font style">
              <div className="grid grid-cols-2 gap-2.5">
                {FONTS.map((f) => (
                  <button key={f.id} type="button" aria-pressed={a.font === f.id} onClick={() => patch({ font: f.id })}
                    className={`rounded-xl border px-4 py-3 text-left ${a.font === f.id ? "border-accent bg-accent/10" : "border-border hover:bg-muted"}`}>
                    <span className={`block text-lg text-mist ${f.cls}`}>{f.label}</span>
                    <span className="block text-xs text-muted2 mt-0.5">{f.hint}</span>
                  </button>
                ))}
              </div>
            </Field>

            <Field label={`Corner radius — ${a.radius}px`} hint="How rounded your cards and buttons look.">
              <input type="range" min={0} max={32} step={1} value={a.radius} aria-label="Corner radius"
                onChange={(e) => patch({ radius: Number(e.target.value) })}
                className="w-full accent-[#39D5FF]" />
              <span className="flex justify-between text-xs text-muted2"><span>Sharp</span><span>Rounded</span></span>
            </Field>

            <Field label={`Font size — ${a.fontSize ?? 16}px`} hint="Base text size on your portfolio.">
              <input type="range" min={14} max={20} step={1} value={a.fontSize ?? 16} aria-label="Font size"
                onChange={(e) => patch({ fontSize: Number(e.target.value) })}
                className="w-full accent-[#39D5FF]" />
              <span className="flex justify-between text-xs text-muted2"><span>Compact</span><span>Large</span></span>
            </Field>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Hero layout">
                <div className="inline-flex rounded-xl border border-border overflow-hidden" role="group" aria-label="Hero layout">
                  {(["split", "centered", "minimal"] as const).map((h) => (
                    <button key={h} type="button" aria-pressed={(a.heroLayout ?? "split") === h} onClick={() => patch({ heroLayout: h })}
                      className={`px-3.5 py-2 text-sm font-medium capitalize ${(a.heroLayout ?? "split") === h ? "bg-accent/20 text-accent" : "text-muted2 hover:bg-muted"}`}>{h}</button>
                  ))}
                </div>
              </Field>
              <Field label="Project layout">
                <div className="inline-flex rounded-xl border border-border overflow-hidden" role="group" aria-label="Project layout">
                  {(["grid", "list", "masonry"] as const).map((h) => (
                    <button key={h} type="button" aria-pressed={(a.projectLayout ?? "grid") === h} onClick={() => patch({ projectLayout: h })}
                      className={`px-3.5 py-2 text-sm font-medium capitalize ${(a.projectLayout ?? "grid") === h ? "bg-accent/20 text-accent" : "text-muted2 hover:bg-muted"}`}>{h}</button>
                  ))}
                </div>
              </Field>
            </div>

            <label className="flex items-center justify-between gap-4 rounded-xl border border-border px-4 py-3 cursor-pointer">
              <span>
                <span className="block text-sm font-semibold">Decorative animation</span>
                <span className="block text-xs text-muted2 mt-0.5">Typing, floating and twinkle effects. Visitors who prefer reduced motion never see them.</span>
              </span>
              <input type="checkbox" checked={a.animations !== false} aria-label="Decorative animation"
                onChange={(e) => patch({ animations: e.target.checked })}
                className="w-5 h-5 accent-[#39D5FF] shrink-0" />
            </label>
          </Card>

          <Card className="p-5 space-y-4">
            <div>
              <h3 className="font-display font-bold">Sections</h3>
              <p className="text-sm text-muted2 mt-0.5">
                Show or hide sections on your portfolio.{pro ? " Use the arrows to reorder them." : " Reordering sections is a Pro feature."}
              </p>
            </div>
            <ul className="space-y-2">
              {a.sections.map((s, i) => {
                const hidden = a.hidden.includes(s);
                return (
                  <li key={s} className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 ${hidden ? "border-border opacity-55" : "border-border bg-ink/50"}`}>
                    <span className="flex-1 text-sm font-medium text-mist">{SECTION_LABELS[s] ?? data.customSections?.find(c => "custom:" + c.id === s)?.title ?? s}</span>
                    <button type="button" aria-label={hidden ? `Show ${SECTION_LABELS[s] ?? data.customSections?.find(c => "custom:" + c.id === s)?.title ?? s}` : `Hide ${SECTION_LABELS[s] ?? data.customSections?.find(c => "custom:" + c.id === s)?.title ?? s}`} aria-pressed={!hidden}
                      onClick={() => toggleSection(s)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted2 hover:bg-muted hover:text-mist">
                      {hidden ? <EyeOff size={14} /> : <Eye size={14} />}{hidden ? "Hidden" : "Visible"}
                    </button>
                    <span className="inline-flex gap-1">
                      <button type="button" aria-label={`Move ${SECTION_LABELS[s] ?? data.customSections?.find(c => "custom:" + c.id === s)?.title ?? s} up`} disabled={!pro || i === 0} onClick={() => moveSection(i, -1)}
                        className="grid place-items-center w-8 h-8 rounded-lg border border-border text-muted2 hover:bg-muted disabled:opacity-30">
                        {pro ? <ChevronUp size={15} /> : <Lock size={13} />}
                      </button>
                      <button type="button" aria-label={`Move ${SECTION_LABELS[s] ?? data.customSections?.find(c => "custom:" + c.id === s)?.title ?? s} down`} disabled={!pro || i === a.sections.length - 1} onClick={() => moveSection(i, 1)}
                        className="grid place-items-center w-8 h-8 rounded-lg border border-border text-muted2 hover:bg-muted disabled:opacity-30">
                        {pro ? <ChevronDown size={15} /> : <Lock size={13} />}
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
            {!pro && proLock("Section ordering")}
          </Card>

          <div className="flex flex-wrap items-center gap-3">
            <Btn variant="ghost" onClick={() => setConfirmReset(true)}><RotateCcw size={15} />Reset to defaults</Btn>
            <Link href="/dashboard/templates" className="text-sm text-muted2 hover:text-accent">Change template instead →</Link>
          </div>
        </div>

        <div className="lg:sticky lg:top-4 min-w-0">
          <p className="text-sm font-semibold text-mist mb-3 inline-flex items-center gap-2"><Eye size={16} className="text-accent" />Live preview</p>
          <div className="rounded-2xl border border-border bg-surface/60 p-2 sm:p-3">
            <div className="overflow-y-auto rounded-xl max-h-[75vh] lg:max-h-[calc(100vh-200px)]">
              <PortfolioView d={data} />
            </div>
          </div>
        </div>
      </div>

      <Confirm open={confirmReset} title="Reset appearance?"
        body="Accent, background, font, corner radius and section order/visibility return to the AstroPages defaults. Your content is not affected."
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setData({ ...data, appearance: { ...DEFAULT_APPEARANCE, sections: [...DEFAULT_APPEARANCE.sections], hidden: [] } });
          setConfirmReset(false);
          toast("Appearance reset to defaults.");
        }} />
    </Shell>
  );
}
