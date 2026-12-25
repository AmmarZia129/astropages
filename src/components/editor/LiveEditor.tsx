"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft, ChevronDown, ChevronUp, Copy, Eye, EyeOff, GripVertical, History,
  Monitor, Plus, Redo2, Rocket, Save, Share2, Smartphone, Tablet, Trash2,
  Undo2, X, Sparkles,
} from "lucide-react";
import ImageUpload from "@/components/shared/ImageUpload";
import PortfolioView, { GRADIENT_PRESETS } from "@/components/templates/PortfolioView";
import Gallery from "@/components/templates/Gallery";
import Reveal from "@/components/Reveal";
import ShareDialog from "@/components/share/ShareDialog";
import AiAssistant from "@/components/ai/AiAssistant";
import AstroAiIcon from "@/components/ai/AstroAiIcon";
import { Btn, Card, Confirm, Field, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import {
  canUseTemplate, projectSlug, safeUrl, slugify, switchTemplate,
  unsupportedSections, validateSlug,
} from "@/lib/utilities/logic";
import {
  normalizeAppearance, sectionLabel, uid,
  type Appearance, type PortfolioData, type Project, type TemplateMeta,
} from "@/types";

type Tab = "content" | "sections" | "design" | "templates" | "settings";
const TABS: { id: Tab; label: string }[] = [
  { id: "content", label: "Content" }, { id: "sections", label: "Sections" },
  { id: "design", label: "Design" }, { id: "templates", label: "Templates" },
  { id: "settings", label: "Settings" },
];
const CONTENT_SECTIONS = ["personal", "skills", "education", "experience", "projects",
  "certifications", "achievements", "custom", "socials"] as const;

function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const c = [...arr]; [c[i], c[j]] = [c[j], c[i]]; return c;
}
const IconBtn = ({ label, onClick, disabled, danger, children }: any) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
    className={`grid place-items-center w-8 h-8 rounded-lg border border-border disabled:opacity-30 ${danger ? "text-red-600 dark:text-red-300 hover:bg-red-500/10" : "text-muted2 hover:bg-muted hover:text-mist"}`}>{children}</button>
);
const Reorder = ({ i, total, onMove }: { i: number; total: number; onMove: (d: -1 | 1) => void }) => (
  <span className="inline-flex gap-1">
    <IconBtn label="Move up" disabled={i === 0} onClick={() => onMove(-1)}><ChevronUp size={15} /></IconBtn>
    <IconBtn label="Move down" disabled={i === total - 1} onClick={() => onMove(1)}><ChevronDown size={15} /></IconBtn>
  </span>
);

export default function LiveEditor() {
  const { data, setData, saveState, saveNow, publish, plan } = useApp();
  const toast = useToast();
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>((params.get("tab") as Tab) || "content");
  const [contentSection, setContentSection] = useState<string>(params.get("section") || "personal");
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [fullPreview, setFullPreview] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTool, setAiTool] = useState<"home"|"generate"|"improve"|"project"|"review"|"design">("home");
  const openAi=(t:typeof aiTool)=>{setAiTool(t);setAiOpen(true)};
  const [publishing, setPublishing] = useState(false);
  const [newSkill, setNewSkill] = useState("");
  const [confirm, setConfirm] = useState<{ title: string; body: string; action: () => void } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const publicUrl = data.slug ? `${origin}/p/${data.slug}` : "";
  const a = normalizeAppearance(data.appearance);

  /* Undo/redo: snapshot stack, coalescing rapid typing into one step. */
  const undoRef = useRef<PortfolioData[]>([]);
  const redoRef = useRef<PortfolioData[]>([]);
  const [, force] = useState(0);
  const lastPush = useRef(0);
  const patch = useCallback((p: Partial<PortfolioData>) => {
    const now = Date.now();
    if (now - lastPush.current > 900) {
      undoRef.current = [...undoRef.current.slice(-49), structuredClone(data)];
      redoRef.current = [];
      lastPush.current = now;
      force(x => x + 1);
    }
    setData({ ...data, ...p });
  }, [data, setData]);
  const undo = () => {
    const prev = undoRef.current.pop();
    if (!prev) return;
    redoRef.current.push(structuredClone(data));
    lastPush.current = 0;
    setData(prev); force(x => x + 1);
  };
  const redo = () => {
    const next = redoRef.current.pop();
    if (!next) return;
    undoRef.current.push(structuredClone(data));
    lastPush.current = 0;
    setData(next); force(x => x + 1);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault(); if (e.shiftKey) redo(); else undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const dirty = /unsaved|saving|failed|conflict/i.test(saveState);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => { try { localStorage.setItem("astropages:previewed", "1"); } catch {} }, [fullPreview]);

  const patchA = (p: Partial<Appearance>) => patch({ appearance: { ...a, ...p } });
  const updProject = (id: string, p: Partial<Project>) =>
    patch({ projects: data.projects.map(x => x.id === id ? { ...x, ...p } : x) });
  const askDelete = (what: string, action: () => void) =>
    setConfirm({ title: `Delete ${what}?`, body: `This removes the ${what} from your draft. Undo can bring it back.`, action });

  const onPublish = async () => {
    const check = validateSlug(data.slug);
    if (!check.ok) { toast(check.error ?? "Choose a valid slug in Settings first.", "err"); setTab("settings"); return; }
    setPublishing(true);
    const err = await publish();
    setPublishing(false);
    if (err) toast(err, "err");
    else { toast(`Published — live at /p/${data.slug}`); setShareOpen(true); }
  };
  const applyTemplate = (t: TemplateMeta) => {
    if (!canUseTemplate(plan, t.id)) {
      toast(`${t.name} is a Premium template — upgrade to Pro to publish with it.`, "err"); return;
    }
    const unsupported = unsupportedSections(data, t.id);
    const doSwitch = () => { patch(switchTemplate(data, t.id)); toast(`Template switched to ${t.name}. Your content is unchanged.`); };
    if (unsupported.length) {
      setConfirm({ title: `Switch to ${t.name}?`,
        body: `This template does not display your ${unsupported.join(" and ")} section${unsupported.length > 1 ? "s" : ""}. The content stays saved and reappears if you switch back.`,
        action: doSwitch });
    } else doSwitch();
  };

  const previewWidth = device === "mobile" ? "max-w-[390px]" : device === "tablet" ? "max-w-[768px]" : "max-w-full";
  const preview = (
    <div className="rounded-2xl border border-border bg-surface/60 p-2 sm:p-3">
      <div className={`mx-auto overflow-y-auto rounded-xl transition-all ${previewWidth} max-h-[calc(100vh-240px)] min-h-[420px]`}>
        <PortfolioView d={data} />
      </div>
    </div>
  );

  const listEditor = (
    kind: "education" | "experience" | "certifications" | "achievements",
  ) => {
    const items: any[] = (data as any)[kind] ?? [];
    const blank: any = kind === "education" ? { id: uid(), institution: "", degree: "", start: "", end: "", description: "" }
      : kind === "experience" ? { id: uid(), title: "", company: "", start: "", end: "", description: "" }
      : kind === "certifications" ? { id: uid(), name: "", issuer: "", year: "", url: "" }
      : { id: uid(), title: "", description: "", year: "" };
    const fields: [string, string, string][] = kind === "education"
      ? [["institution", "Institution", "University name"], ["degree", "Degree", "BS Cyber Security"], ["start", "Start", "2026"], ["end", "End", "2030 or Present"]]
      : kind === "experience"
      ? [["title", "Job title", "Web Developer Intern"], ["company", "Company", "Company name"], ["start", "Start", "Jan 2026"], ["end", "End", "Present"]]
      : kind === "certifications"
      ? [["name", "Certification name", "Cybersecurity Certificate"], ["issuer", "Issuer", "Issuing organisation"], ["year", "Year", "2026"], ["url", "Credential URL", "https://…"]]
      : [["title", "Achievement", "Hackathon finalist"], ["year", "Year", "2026"]];
    const upd = (id: string, p: any) => patch({ [kind]: items.map(x => x.id === id ? { ...x, ...p } : x) } as any);
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold capitalize">{kind}</h3>
          <Btn onClick={() => patch({ [kind]: [...items, blank] } as any)}><Plus size={15} />Add</Btn>
        </div>
        {items.length === 0 && <p className="text-sm text-muted2">Nothing here yet — add your first entry.</p>}
        {items.map((it, i) => (
          <Card key={it.id} className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold truncate">{it.name || it.title || it.degree || `Entry ${i + 1}`}</span>
              <span className="inline-flex gap-1 shrink-0">
                <Reorder i={i} total={items.length} onMove={dir => patch({ [kind]: move(items, i, dir) } as any)} />
                <IconBtn label={`Delete ${kind} entry`} danger
                  onClick={() => askDelete(`${kind} entry`, () => patch({ [kind]: items.filter(x => x.id !== it.id) } as any))}>
                  <Trash2 size={15} /></IconBtn>
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {fields.map(([key, label, ph]) => (
                <Field key={key} label={label}>
                  <input className={inputCls} value={it[key] ?? ""} placeholder={ph}
                    onChange={e => upd(it.id, { [key]: e.target.value })} />
                  {key === "url" && it.url && !safeUrl(it.url) &&
                    <span className="block text-xs text-red-600 dark:text-red-300 mt-1">Enter a valid http(s) URL</span>}
                </Field>
              ))}
            </div>
            {kind !== "certifications" && (
              <Field label="Description">
                <textarea className={inputCls} rows={2} value={it.description ?? ""}
                  onChange={e => upd(it.id, { description: e.target.value })} placeholder="Details…" />
              </Field>
            )}
          </Card>
        ))}
      </div>
    );
  };

  const contentPanel = (
    <div className="space-y-4">
      <nav aria-label="Content sections" className="flex gap-1.5 overflow-x-auto pb-1">
        {CONTENT_SECTIONS.map(id => (
          <button key={id} type="button" onClick={() => setContentSection(id)}
            aria-pressed={contentSection === id}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium capitalize whitespace-nowrap ${contentSection === id ? "bg-accent/15 text-accent border border-accent/40" : "text-muted2 border border-border hover:bg-muted"}`}>
            {id === "custom" ? "Custom sections" : id}</button>
        ))}
      </nav>

      {contentSection === "personal" && (
        <Card className="p-5 space-y-4">
          <h3 className="font-display font-bold">Personal details</h3>
          <ImageUpload label="Profile photo" value={data.photo} onChange={(v: string) => patch({ photo: v })} />
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Full name"><input className={inputCls} value={data.name} maxLength={80} onChange={e => patch({ name: e.target.value })} placeholder="Your name" /></Field>
            <Field label="Professional headline"><input className={inputCls} value={data.title} maxLength={100} onChange={e => patch({ title: e.target.value })} placeholder="Cybersecurity Student and Developer" /></Field>
            <Field label="Email"><input className={inputCls} type="email" value={data.email} onChange={e => patch({ email: e.target.value })} placeholder="you@example.com" /></Field>
            <Field label="Phone (optional)"><input className={inputCls} value={data.phone ?? ""} onChange={e => patch({ phone: e.target.value })} placeholder="+92 …" /></Field>
            <Field label="Location"><input className={inputCls} value={data.location} maxLength={80} onChange={e => patch({ location: e.target.value })} placeholder="City, Country" /></Field>
            <Field label="Availability"><input className={inputCls} value={data.availability ?? ""} maxLength={80} onChange={e => patch({ availability: e.target.value })} placeholder="Open to internships" /></Field>
          </div>
          <Field label="Short intro" hint={`${data.intro.length}/240 — shown in your hero.`}>
            <textarea className={inputCls} rows={2} maxLength={240} value={data.intro} onChange={e => patch({ intro: e.target.value })} /></Field>
          <Field label="Biography" hint={`${data.about.length}/3000 characters.`}>
            <textarea className={inputCls} rows={6} maxLength={3000} value={data.about} onChange={e => patch({ about: e.target.value })} /></Field>
          <div className="flex flex-wrap gap-2">
            <Btn variant="ghost" onClick={() => openAi("improve")}><AstroAiIcon size={15} />Improve with Astro AI</Btn>
            <Btn variant="ghost" onClick={() => openAi("generate")}><AstroAiIcon size={15} />Generate with Astro AI</Btn>
            <Btn variant="ghost" onClick={() => openAi("review")}><AstroAiIcon size={15} />Astro AI Review</Btn>
          </div>
          <Field label="Languages" hint="Comma-separated — used by your résumé.">
            <input className={inputCls} value={(data.languages ?? []).join(", ")}
              onChange={e => patch({ languages: e.target.value.split(",").map(s => s.trim()).filter(Boolean) })}
              placeholder="English, Urdu" /></Field>
        </Card>
      )}

      {contentSection === "skills" && (
        <Card className="p-5 space-y-4">
          <h3 className="font-display font-bold">Skills</h3>
          <div className="flex gap-2">
            <input className={inputCls} value={newSkill} maxLength={60} placeholder="Add a skill, e.g. Python"
              onChange={e => setNewSkill(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault();
                const s = newSkill.trim(); if (s && !data.skills.includes(s)) { patch({ skills: [...data.skills, s] }); setNewSkill(""); } } }} />
            <Btn onClick={() => { const s = newSkill.trim(); if (s) { patch({ skills: [...data.skills, s] }); setNewSkill(""); } }}
              disabled={!newSkill.trim()}><Plus size={15} />Add</Btn>
          </div>
          <ul className="space-y-2">
            {data.skills.map((s, i) => (
              <li key={s} className="flex items-center gap-2 rounded-xl border border-border px-3.5 py-2">
                <span className="flex-1 text-sm">{s}</span>
                <Reorder i={i} total={data.skills.length} onMove={dir => patch({ skills: move(data.skills, i, dir) })} />
                <IconBtn label={`Remove ${s}`} danger onClick={() => patch({ skills: data.skills.filter(x => x !== s) })}><X size={15} /></IconBtn>
              </li>
            ))}
          </ul>
          {data.skills.length === 0 && <p className="text-sm text-muted2">No skills yet.</p>}
        </Card>
      )}

      {(["education", "experience", "certifications", "achievements"] as const).includes(contentSection as any) &&
        listEditor(contentSection as any)}

      {contentSection === "projects" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold">Projects & case studies</h3>
            <Btn onClick={() => patch({ projects: [...data.projects,
              { id: uid(), title: "", description: "", image: "", technologies: [], url: "", repo: "", screenshots: [] }] })}>
              <Plus size={15} />Add project</Btn>
          </div>
          {data.projects.length === 0 && <p className="text-sm text-muted2">No projects yet.</p>}
          {data.projects.map((pr, i) => (
            <Card key={pr.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold truncate">{pr.title || `Project ${i + 1}`}</span>
                <span className="inline-flex gap-1 shrink-0">
                  <Reorder i={i} total={data.projects.length} onMove={dir => patch({ projects: move(data.projects, i, dir) })} />
                  <IconBtn label="Delete project" danger
                    onClick={() => askDelete("project", () => patch({ projects: data.projects.filter(x => x.id !== pr.id) }))}>
                    <Trash2 size={15} /></IconBtn>
                </span>
              </div>
              <ImageUpload label="Cover image" value={pr.image} onChange={(v: string) => updProject(pr.id, { image: v })} />
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Title"><input className={inputCls} value={pr.title} maxLength={100}
                  onChange={e => updProject(pr.id, { title: e.target.value })} placeholder="Project name" /></Field>
                <Field label="Category"><input className={inputCls} value={pr.category ?? ""} maxLength={60}
                  onChange={e => updProject(pr.id, { category: e.target.value })} placeholder="Web app, Security tool…" /></Field>
                <Field label="Your role"><input className={inputCls} value={pr.role ?? ""} maxLength={80}
                  onChange={e => updProject(pr.id, { role: e.target.value })} placeholder="Solo developer" /></Field>
                <Field label="Duration"><input className={inputCls} value={pr.duration ?? ""} maxLength={60}
                  onChange={e => updProject(pr.id, { duration: e.target.value })} placeholder="Jan – Mar 2026" /></Field>
              </div>
              <Btn variant="ghost" onClick={() => openAi("project")}><AstroAiIcon size={15} />Astro AI project description</Btn>
              <Field label="Short description">
                <textarea className={inputCls} rows={2} maxLength={1000} value={pr.description}
                  onChange={e => updProject(pr.id, { description: e.target.value })} /></Field>
              <Field label="Technologies" hint="Comma-separated">
                <input className={inputCls} value={pr.technologies.join(", ")}
                  onChange={e => updProject(pr.id, { technologies: e.target.value.split(",").map(s => s.trim()).filter(Boolean) })} /></Field>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Live demo URL"><input className={inputCls} value={pr.url}
                  onChange={e => updProject(pr.id, { url: e.target.value })} placeholder="https://…" />
                  {pr.url && !safeUrl(pr.url) && <span className="block text-xs text-red-600 dark:text-red-300 mt-1">Enter a valid http(s) URL</span>}</Field>
                <Field label="Repository URL"><input className={inputCls} value={pr.repo}
                  onChange={e => updProject(pr.id, { repo: e.target.value })} placeholder="https://github.com/you/project" />
                  {pr.repo && !safeUrl(pr.repo) && <span className="block text-xs text-red-600 dark:text-red-300 mt-1">Enter a valid http(s) URL</span>}</Field>
              </div>
              <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                <input type="checkbox" checked={!!pr.featured} className="w-4 h-4 accent-violet-600"
                  onChange={e => updProject(pr.id, { featured: e.target.checked })} />
                Featured project</label>
              <details className="rounded-xl border border-border p-3">
                <summary className="text-sm font-semibold cursor-pointer">Case study details</summary>
                <div className="space-y-3 mt-3">
                  {([["problem", "Problem / objective"], ["solution", "Proposed solution"],
                     ["process", "Development process"], ["challenges", "Challenges"],
                     ["results", "Results"], ["lessons", "Lessons learned"]] as const).map(([key, label]) => (
                    <Field key={key} label={label}>
                      <textarea className={inputCls} rows={2} maxLength={2000} value={(pr as any)[key] ?? ""}
                        onChange={e => updProject(pr.id, { [key]: e.target.value } as any)}
                        placeholder={`${label}…`} /></Field>
                  ))}
                  <Field label="Screenshot URLs" hint="One image URL per line (https). Uploaded covers work too.">
                    <textarea className={inputCls} rows={3} value={(pr.screenshots ?? []).join("\n")}
                      onChange={e => updProject(pr.id, { screenshots: e.target.value.split("\n").map(s => s.trim()).filter(s => /^https:\/\//.test(s)) })}
                      placeholder="https://…" /></Field>
                  <p className="text-xs text-muted2">
                    Public case study: <code>/p/{data.slug || "your-slug"}/projects/{projectSlug(pr)}</code> (live after publishing)
                  </p>
                </div>
              </details>
            </Card>
          ))}
        </div>
      )}

      {contentSection === "custom" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold">Custom sections</h3>
            <Btn onClick={() => {
              const id = uid();
              patch({ customSections: [...(data.customSections ?? []), { id, title: "New section", body: "" }],
                appearance: { ...a, sections: [...a.sections.filter(s => s !== "contact"), `custom:${id}`, "contact"] } });
            }}><Plus size={15} />Add section</Btn>
          </div>
          {(data.customSections ?? []).length === 0 &&
            <p className="text-sm text-muted2">Add your own section — volunteering, publications, anything.</p>}
          {(data.customSections ?? []).map(cs => (
            <Card key={cs.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold truncate">{cs.title || "Custom section"}</span>
                <IconBtn label="Delete custom section" danger onClick={() => askDelete("custom section", () =>
                  patch({ customSections: (data.customSections ?? []).filter(x => x.id !== cs.id),
                    appearance: { ...a, sections: a.sections.filter(s => s !== `custom:${cs.id}`) } }))}>
                  <Trash2 size={15} /></IconBtn>
              </div>
              <Field label="Section title"><input className={inputCls} value={cs.title} maxLength={60}
                onChange={e => patch({ customSections: (data.customSections ?? []).map(x => x.id === cs.id ? { ...x, title: e.target.value } : x) })} /></Field>
              <Field label="Content" hint="Plain text — blank line starts a new paragraph. HTML is not rendered.">
                <textarea className={inputCls} rows={5} maxLength={4000} value={cs.body}
                  onChange={e => patch({ customSections: (data.customSections ?? []).map(x => x.id === cs.id ? { ...x, body: e.target.value } : x) })} /></Field>
            </Card>
          ))}
        </div>
      )}

      {contentSection === "socials" && (
        <Card className="p-5 space-y-4">
          <h3 className="font-display font-bold">Social links</h3>
          {([["github", "GitHub"], ["linkedin", "LinkedIn"], ["website", "Website"], ["twitter", "Twitter / X"]] as const).map(([key, label]) => (
            <Field key={key} label={label}>
              <input className={inputCls} value={data.socials[key]} placeholder="https://…"
                onChange={e => patch({ socials: { ...data.socials, [key]: e.target.value } })} />
              {data.socials[key] && !safeUrl(data.socials[key]) &&
                <span className="block text-xs text-red-600 dark:text-red-300 mt-1">Enter a valid http(s) URL</span>}
            </Field>
          ))}
        </Card>
      )}
    </div>
  );

  const sectionsPanel = (
    <Card className="p-5 space-y-3">
      <h3 className="font-display font-bold">Sections</h3>
      <p className="text-sm text-muted2">Drag to reorder, or use the arrow buttons. Hidden sections stay saved but don&apos;t show publicly.</p>
      <ul className="space-y-2">
        {a.sections.map((id, i) => {
          const hidden = a.hidden.includes(id);
          return (
            <li key={id} draggable
              onDragStart={() => setDragId(id)}
              onDragOver={e => e.preventDefault()}
              onDrop={() => {
                if (!dragId || dragId === id) return;
                const sections = a.sections.filter(s => s !== dragId);
                sections.splice(sections.indexOf(id), 0, dragId);
                patchA({ sections }); setDragId(null);
              }}
              className={`flex items-center gap-2 rounded-xl border border-border px-3 py-2.5 ${hidden ? "opacity-55" : ""} ${dragId === id ? "border-accent" : ""}`}>
              <GripVertical size={16} className="text-muted2 cursor-grab shrink-0" aria-hidden="true" />
              <input aria-label={`Section title for ${sectionLabel(data, id)}`}
                className="flex-1 min-w-0 bg-transparent text-sm font-medium outline-none"
                value={id.startsWith("custom:")
                  ? data.customSections?.find(c => "custom:" + c.id === id)?.title ?? ""
                  : data.sectionTitles?.[id] ?? sectionLabel(data, id)}
                onChange={e => {
                  if (id.startsWith("custom:"))
                    patch({ customSections: (data.customSections ?? []).map(c => "custom:" + c.id === id ? { ...c, title: e.target.value } : c) });
                  else patch({ sectionTitles: { ...(data.sectionTitles ?? {}), [id]: e.target.value } });
                }} />
              <Reorder i={i} total={a.sections.length} onMove={dir => patchA({ sections: move(a.sections, i, dir) })} />
              <IconBtn label={hidden ? `Show ${sectionLabel(data, id)}` : `Hide ${sectionLabel(data, id)}`}
                onClick={() => patchA({ hidden: hidden ? a.hidden.filter(x => x !== id) : [...a.hidden, id] })}>
                {hidden ? <EyeOff size={15} /> : <Eye size={15} />}</IconBtn>
              <IconBtn label={`Remove ${sectionLabel(data, id)} section`} danger
                onClick={() => setConfirm({ title: `Remove ${sectionLabel(data, id)} section?`,
                  body: "The section will be hidden from your portfolio. Its content stays saved and you can show it again here.",
                  action: () => patchA({ hidden: [...new Set([...a.hidden, id])] }) })}>
                <Trash2 size={15} /></IconBtn>
            </li>
          );
        })}
      </ul>
      <Btn variant="ghost" onClick={() => { setTab("content"); setContentSection("custom"); }}>
        <Plus size={15} />Add a custom section</Btn>
    </Card>
  );

  const colorField = (label: string, value: string, onChange: (v: string) => void) => (
    <Field label={label}>
      <span className="flex items-center gap-2">
        <input type="color" aria-label={label} value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#39D5FF"}
          onChange={e => onChange(e.target.value)} className="w-11 h-10 rounded-lg border border-border bg-transparent cursor-pointer" />
        <input className={inputCls} value={value} onChange={e => onChange(e.target.value)} aria-label={`${label} hex`} />
      </span>
    </Field>
  );
  const designPanel = (
    <Card className="p-5 space-y-5">
      <h3 className="font-display font-bold">Design</h3>
      <div className="grid sm:grid-cols-2 gap-4">
        {colorField("Primary colour", a.accent, v => patchA({ accent: v }))}
        {colorField("Secondary colour", a.secondary ?? "#8B5CF6", v => patchA({ secondary: v }))}
        {colorField("Background colour", a.background, v => patchA({ background: v }))}
        <Field label="Background gradient">
          <select className={inputCls} value={a.bgGradient ?? ""} onChange={e => patchA({ bgGradient: e.target.value })}>
            <option value="">None (solid)</option>
            {Object.keys(GRADIENT_PRESETS).map(g => <option key={g} value={g}>{g.replace("-", " ")}</option>)}
          </select></Field>
        <Field label="Font family">
          <select className={inputCls} value={a.font} onChange={e => patchA({ font: e.target.value as Appearance["font"] })}>
            <option value="modern">Modern sans</option><option value="editorial">Editorial serif</option>
            <option value="technical">Technical mono</option><option value="elegant">Elegant serif</option>
          </select></Field>
        <Field label={`Font size (${a.fontSize ?? 16}px)`}>
          <input type="range" min={14} max={20} step={1} value={a.fontSize ?? 16}
            aria-label="Portfolio font size" className="w-full accent-violet-600"
            onChange={e => patchA({ fontSize: Number(e.target.value) })} /></Field>
        <Field label={`Corner radius (${a.radius}px)`}>
          <input type="range" min={0} max={32} step={2} value={a.radius}
            aria-label="Corner radius" className="w-full accent-violet-600"
            onChange={e => patchA({ radius: Number(e.target.value) })} /></Field>
        <Field label="Appearance">
          <select className={inputCls} value={a.mode ?? "template-default"}
            onChange={e => patchA({ mode: e.target.value as Appearance["mode"] })}>
            <option value="template-default">Template default</option>
            <option value="light">Light</option><option value="dark">Dark</option>
            <option value="system">System (visitor&apos;s device)</option>
          </select></Field>
        <Field label="Button style">
          <select className={inputCls} value={a.buttonStyle ?? "solid"}
            onChange={e => patchA({ buttonStyle: e.target.value as Appearance["buttonStyle"] })}>
            <option value="solid">Solid</option><option value="outline">Outline</option><option value="pill">Pill</option>
          </select></Field>
        <Field label="Card style">
          <select className={inputCls} value={a.cardStyle ?? "bordered"}
            onChange={e => patchA({ cardStyle: e.target.value as Appearance["cardStyle"] })}>
            <option value="bordered">Bordered</option><option value="flat">Flat</option><option value="elevated">Elevated</option>
          </select></Field>
        <Field label="Section spacing">
          <select className={inputCls} value={a.sectionSpacing ?? "comfortable"}
            onChange={e => patchA({ sectionSpacing: e.target.value as Appearance["sectionSpacing"] })}>
            <option value="compact">Compact</option><option value="comfortable">Comfortable</option><option value="spacious">Spacious</option>
          </select></Field>
        <Field label="Hero layout">
          <select className={inputCls} value={a.heroLayout ?? "split"}
            onChange={e => patchA({ heroLayout: e.target.value as Appearance["heroLayout"] })}>
            <option value="split">Split</option><option value="centered">Centered</option><option value="minimal">Minimal</option>
          </select></Field>
        <Field label="Project layout">
          <select className={inputCls} value={a.projectLayout ?? "grid"}
            onChange={e => patchA({ projectLayout: e.target.value as Appearance["projectLayout"] })}>
            <option value="grid">Grid</option><option value="list">List</option><option value="masonry">Masonry</option>
          </select></Field>
      </div>
      <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
        <input type="checkbox" checked={a.animations !== false} className="w-4 h-4 accent-violet-600"
          onChange={e => patchA({ animations: e.target.checked })} />
        Decorative animations (typing, floating)</label>
      <Btn variant="ghost" onClick={() => openAi("design")}><AstroAiIcon size={15} />Astro AI Design Advisor</Btn>
      <p className="text-xs text-muted2">Your portfolio appearance is independent of the AstroPages dashboard theme.</p>
    </Card>
  );

  const settingsPanel = (
    <Card className="p-5 space-y-5">
      <h3 className="font-display font-bold">Portfolio settings</h3>
      <Field label="Public URL slug" hint={`Your portfolio lives at /p/${data.slug || "your-slug"}`}>
        <input className={inputCls} value={data.slug} placeholder="your-name"
          onChange={e => patch({ slug: slugify(e.target.value) })} />
        {data.slug && !validateSlug(data.slug).ok &&
          <span className="block text-xs text-red-600 dark:text-red-300 mt-1">{validateSlug(data.slug).error}</span>}
      </Field>
      <div className="space-y-3 border-t border-border pt-4">
        <h4 className="font-display font-bold text-sm">Contact form</h4>
        <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
          <input type="checkbox" checked={data.contact?.enabled !== false} className="w-4 h-4 accent-violet-600"
            onChange={e => patch({ contact: { enabled: e.target.checked, showEmail: data.contact?.showEmail ?? true } })} />
          Let visitors send me messages (private inbox)</label>
        <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
          <input type="checkbox" checked={data.contact?.showEmail !== false} className="w-4 h-4 accent-violet-600"
            onChange={e => patch({ contact: { enabled: data.contact?.enabled ?? true, showEmail: e.target.checked } })} />
          Show my email address publicly</label>
        <Link href="/dashboard/inbox" className="inline-block text-sm font-semibold text-accent hover:underline">Open inbox →</Link>
      </div>
      <div className="space-y-3 border-t border-border pt-4">
        <h4 className="font-display font-bold text-sm">Résumé</h4>
        <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
          <input type="checkbox" checked={!!data.resumePublic} className="w-4 h-4 accent-violet-600"
            onChange={e => patch({ resumePublic: e.target.checked })} />
          Make my résumé available on my public portfolio</label>
        <Link href="/dashboard/resume" className="inline-block text-sm font-semibold text-accent hover:underline">Open résumé builder →</Link>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Btn variant="ghost" href="/dashboard/portfolios/main/history"><History size={15} />Version history</Btn>
        <Btn variant="ghost" href="/dashboard/publishing">Publishing settings</Btn>
      </div>
    </Card>
  );

  const panel = tab === "content" ? contentPanel
    : tab === "sections" ? sectionsPanel
    : tab === "design" ? designPanel
    : tab === "settings" ? settingsPanel
    : (
      <div>
        <p className="text-sm text-muted2 mb-4">Preview any template with your own content first — nothing changes until you press Use Template, and switching never deletes your data.</p>
        <Gallery onUse={applyTemplate} ownData />
      </div>
    );

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 mb-4 rounded-2xl border border-border bg-card/80 px-3.5 py-2.5">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-semibold hover:text-accent">
          <ArrowLeft size={16} />Dashboard</Link>
        <span className="font-display font-bold truncate max-w-[180px]">{data.name || "My portfolio"}</span>
        <span className="text-xs text-muted2" aria-live="polite">
          <span className={`inline-block w-2 h-2 rounded-full mr-1.5 ${/failed|conflict/i.test(saveState) ? "bg-red-400" : dirty ? "bg-amber-400 animate-pulse" : "bg-emerald-400"}`} />
          {saveState}</span>
        {/failed|conflict/i.test(saveState) &&
          <button type="button" className="text-xs font-bold text-accent underline"
            onClick={() => void saveNow(true).then(ok => toast(ok ? "Saved." : "Save failed again.", ok ? "ok" : "err"))}>
            Retry save</button>}
        <span className="flex-1" />
        <IconBtn label="Undo (Ctrl+Z)" disabled={!undoRef.current.length} onClick={undo}><Undo2 size={16} /></IconBtn>
        <IconBtn label="Redo (Ctrl+Shift+Z)" disabled={!redoRef.current.length} onClick={redo}><Redo2 size={16} /></IconBtn>
        <div className="inline-flex rounded-xl border border-border overflow-hidden" role="group" aria-label="Preview device">
          {([["desktop", Monitor], ["tablet", Tablet], ["mobile", Smartphone]] as const).map(([id, Icon]) => (
            <button key={id} type="button" aria-label={`${id} preview`} aria-pressed={device === id}
              onClick={() => setDevice(id)}
              className={`px-2.5 py-2 ${device === id ? "bg-accent/20 text-accent" : "text-muted2 hover:bg-muted"}`}>
              <Icon size={15} /></button>
          ))}
        </div>
        <Btn variant="ghost" onClick={() => openAi("home")}><AstroAiIcon size={15} />Astro AI</Btn>
        <Btn variant="ghost" onClick={() => setFullPreview(true)}><Eye size={15} />Preview</Btn>
        {data.published && data.slug &&
          <Btn variant="ghost" onClick={() => setShareOpen(true)}><Share2 size={15} />Share</Btn>}
        <Btn onClick={() => void onPublish()} disabled={publishing}>
          <Rocket size={15} />{publishing ? "Publishing…" : data.published ? "Update Published Site" : "Publish"}</Btn>
      </div>

      {/* Mobile Edit/Preview switch */}
      <div className="lg:hidden grid grid-cols-2 gap-1 rounded-xl border border-border p-1 mb-4" role="tablist" aria-label="Editor view">
        {(["edit", "preview"] as const).map(t => (
          <button key={t} type="button" role="tab" aria-selected={mobileTab === t} onClick={() => setMobileTab(t)}
            className={`rounded-lg px-3 py-2 text-sm font-medium capitalize ${mobileTab === t ? "bg-accent/20 text-accent" : "text-muted2"}`}>{t}</button>
        ))}
      </div>

      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-6 items-start">
        <div className={`${mobileTab === "edit" ? "block" : "hidden"} lg:block min-w-0`}>
          <Reveal type="left">
          <nav aria-label="Editor panels" className="flex gap-1.5 overflow-x-auto pb-2 mb-3">
            {TABS.map(t => (
              <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-pressed={tab === t.id}
                className={`rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap ${tab === t.id ? "bg-gradient-to-r from-accent to-violet2 text-white" : "border border-border text-muted2 hover:bg-muted"}`}>
                {t.label}</button>
            ))}
          </nav>
          <div key={tab} className="ui-tab">{panel}</div>
          <div className="flex gap-2 mt-4">
            <Btn variant="ghost" onClick={() => void saveNow().then(ok => toast(ok ? "Draft saved." : saveState, ok ? "ok" : "err"))}>
              <Save size={15} />Save draft now</Btn>
            <Btn variant="ghost" onClick={() => {
              if (!publicUrl) { toast("Choose a slug in Settings first.", "err"); return; }
              void navigator.clipboard.writeText(publicUrl).then(() => toast("Public link copied."));
            }}><Copy size={15} />Copy public link</Btn>
          </div>
          <p className="text-xs text-muted2 mt-3">
            Draft edits autosave and never change your live portfolio until you publish.
          </p>
          </Reveal>
        </div>
        <div className={`${mobileTab === "preview" ? "block" : "hidden"} lg:block min-w-0 lg:sticky lg:top-24`}>
          <Reveal type="fade">
          <p className="text-sm font-semibold mb-2 inline-flex items-center gap-2">
            <Eye size={15} className="text-accent" />Live preview · {device}</p>
          {preview}
          </Reveal>
        </div>
      </div>

      {fullPreview && (
        <div className="ui-fade fixed inset-0 z-[110] flex flex-col bg-background" role="dialog" aria-modal="true" aria-label="Full portfolio preview">
          <div className="flex items-center gap-3 border-b border-border px-4 py-3">
            <p className="font-display font-bold">Preview — {data.name || "My portfolio"}</p>
            <span className="text-xs text-muted2">Draft preview; visitors see the published version.</span>
            <span className="flex-1" />
            <Btn onClick={() => void onPublish()} disabled={publishing}><Rocket size={15} />Publish</Btn>
            <button type="button" onClick={() => setFullPreview(false)} aria-label="Close preview"
              className="grid place-items-center w-9 h-9 rounded-full border border-border hover:bg-muted"><X size={16} /></button>
          </div>
          <div className="flex-1 overflow-y-auto"><PortfolioView d={data} /></div>
        </div>
      )}
      <AiAssistant open={aiOpen} onClose={() => setAiOpen(false)} data={data} patch={patch} initialTool={aiTool} />
      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} data={data} url={publicUrl} />
      <Confirm open={!!confirm} title={confirm?.title ?? ""} body={confirm?.body ?? ""}
        onCancel={() => setConfirm(null)}
        onConfirm={() => { confirm?.action(); setConfirm(null); }} />
    </div>
  );
}

