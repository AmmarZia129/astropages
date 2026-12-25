"use client";
import React, { useState } from "react";
import {
  User, Wrench, GraduationCap, Briefcase, FolderKanban, Share2, Plus, Trash2,
  ChevronUp, ChevronDown, Save, Monitor, Smartphone, Pencil, Eye, X,
} from "lucide-react";
import Shell from "@/components/dashboard/Shell";
import ImageUpload from "@/components/shared/ImageUpload";
import PortfolioView from "@/components/templates/PortfolioView";
import { Btn, Card, Confirm, Field, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import { profileSchema, projectSchema } from "@/lib/validation/schemas";
import { safeUrl } from "@/lib/utilities/logic";
import { uid, type Education, type Experience, type PortfolioData, type Project } from "@/types";

const SECTIONS = [
  { id: "personal", label: "Personal", Icon: User },
  { id: "skills", label: "Skills", Icon: Wrench },
  { id: "education", label: "Education", Icon: GraduationCap },
  { id: "experience", label: "Experience", Icon: Briefcase },
  { id: "projects", label: "Projects", Icon: FolderKanban },
  { id: "socials", label: "Socials", Icon: Share2 },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const copy = [...arr];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

const Err = ({ msg }: { msg?: string }) =>
  msg ? <span className="block text-xs text-red-600 dark:text-red-300 mt-1">{msg}</span> : null;

function IconBtn({ label, onClick, disabled, children, danger }: {
  label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode; danger?: boolean;
}) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className={`grid place-items-center w-8 h-8 rounded-lg border border-border disabled:opacity-30 ${danger ? "text-red-600 dark:text-red-300 hover:bg-red-500/10" : "text-muted2 hover:bg-muted hover:text-mist"}`}>
      {children}
    </button>
  );
}

function ReorderBtns({ index, total, onMove }: { index: number; total: number; onMove: (dir: -1 | 1) => void }) {
  return (
    <span className="inline-flex gap-1">
      <IconBtn label="Move up" disabled={index === 0} onClick={() => onMove(-1)}><ChevronUp size={15} /></IconBtn>
      <IconBtn label="Move down" disabled={index === total - 1} onClick={() => onMove(1)}><ChevronDown size={15} /></IconBtn>
    </span>
  );
}

export default function EditorPage() {
  const { data, setData, saveState, saveNow } = useApp();
  const toast = useToast();
  const [section, setSection] = useState<SectionId>("personal");
  const [width, setWidth] = useState<"desktop" | "mobile">("desktop");
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [newSkill, setNewSkill] = useState("");
  const [techText, setTechText] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<{ title: string; body: string; action: () => void } | null>(null);

  const patch = (p: Partial<PortfolioData>) => setData({ ...data, ...p });

  // ---- validation (live) ----
  const profile = profileSchema.safeParse({
    name: data.name, title: data.title, intro: data.intro,
    about: data.about, email: data.email, location: data.location,
  });
  const pErr: Record<string, string> = {};
  if (!profile.success) for (const i of profile.error.issues) pErr[String(i.path[0])] ??= i.message;

  const projErr = (p: Project): Record<string, string> => {
    const r = projectSchema.safeParse({ title: p.title, description: p.description, url: p.url, repo: p.repo });
    const out: Record<string, string> = {};
    if (!r.success) for (const i of r.error.issues) out[String(i.path[0])] ??= i.message;
    return out;
  };
  const socialErr = (u: string) => (u && !safeUrl(u) ? "Enter a valid http(s) URL" : undefined);

  // ---- list helpers ----
  const updateProject = (id: string, p: Partial<Project>) =>
    patch({ projects: data.projects.map((x) => (x.id === id ? { ...x, ...p } : x)) });
  const updateEducation = (id: string, p: Partial<Education>) =>
    patch({ education: data.education.map((x) => (x.id === id ? { ...x, ...p } : x)) });
  const updateExperience = (id: string, p: Partial<Experience>) =>
    patch({ experience: data.experience.map((x) => (x.id === id ? { ...x, ...p } : x)) });

  const askDelete = (what: string, action: () => void) =>
    setConfirm({ title: `Delete ${what}?`, body: `This removes the ${what} from your portfolio draft. This cannot be undone.`, action });

  const addSkill = () => {
    const s = newSkill.trim();
    if (!s) return;
    if (data.skills.some((x) => x.toLowerCase() === s.toLowerCase())) { toast("That skill is already listed.", "err"); return; }
    patch({ skills: [...data.skills, s] });
    setNewSkill("");
  };

  const onSave = async () => {
    setSaving(true);
    await saveNow();
    setSaving(false);
    toast("Portfolio saved.");
  };

  const socialFields: { key: keyof PortfolioData["socials"]; label: string; placeholder: string }[] = [
    { key: "github", label: "GitHub", placeholder: "https://github.com/you" },
    { key: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/in/you" },
    { key: "website", label: "Website", placeholder: "https://your-site.com" },
    { key: "twitter", label: "Twitter / X", placeholder: "https://x.com/you" },
  ];

  const editPanel = (
    <div className="flex flex-col md:flex-row gap-4 min-w-0">
      {/* Section nav */}
      <nav aria-label="Editor sections" className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible shrink-0 md:w-40">
        {SECTIONS.map(({ id, label, Icon }) => (
          <button key={id} type="button" onClick={() => setSection(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition ${section === id ? "bg-accent/15 text-accent border border-accent/40" : "text-muted2 border border-transparent hover:bg-muted hover:text-mist"}`}>
            <Icon size={16} />{label}
          </button>
        ))}
      </nav>

      <div className="flex-1 min-w-0 space-y-4">
        {section === "personal" && (
          <Card className="p-5 space-y-4">
            <h2 className="font-display font-bold text-lg">Personal details</h2>
            <ImageUpload label="Profile photo" value={data.photo} onChange={(v: string) => patch({ photo: v })} />
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Full name"><input className={inputCls} value={data.name} maxLength={80} onChange={(e) => patch({ name: e.target.value })} placeholder="Your name" /><Err msg={pErr.name} /></Field>
              <Field label="Professional title"><input className={inputCls} value={data.title} maxLength={100} onChange={(e) => patch({ title: e.target.value })} placeholder="e.g. Cybersecurity Student and Developer" /><Err msg={pErr.title} /></Field>
              <Field label="Public email"><input className={inputCls} type="email" value={data.email} onChange={(e) => patch({ email: e.target.value })} placeholder="you@example.com" /><Err msg={pErr.email} /></Field>
              <Field label="Location"><input className={inputCls} value={data.location} maxLength={80} onChange={(e) => patch({ location: e.target.value })} placeholder="City, Country" /><Err msg={pErr.location} /></Field>
            </div>
            <Field label="Short intro" hint={`${data.intro.length}/240 characters — shown in your hero section.`}>
              <textarea className={inputCls} rows={2} maxLength={240} value={data.intro} onChange={(e) => patch({ intro: e.target.value })} placeholder="One or two lines about what you do." /><Err msg={pErr.intro} />
            </Field>
            <Field label="About me" hint={`${data.about.length}/3000 characters.`}>
              <textarea className={inputCls} rows={6} maxLength={3000} value={data.about} onChange={(e) => patch({ about: e.target.value })} placeholder="Tell your story: background, interests and goals." /><Err msg={pErr.about} />
            </Field>
          </Card>
        )}

        {section === "skills" && (
          <Card className="p-5 space-y-4">
            <h2 className="font-display font-bold text-lg">Skills</h2>
            <div className="flex gap-2">
              <input className={inputCls} value={newSkill} maxLength={60} placeholder="Add a skill, e.g. Python"
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }} />
              <Btn onClick={addSkill} disabled={!newSkill.trim()}><Plus size={16} />Add</Btn>
            </div>
            {data.skills.length === 0 && <p className="text-sm text-muted2">No skills yet. Add your first skill above.</p>}
            <ul className="space-y-2">
              {data.skills.map((s, i) => (
                <li key={s} className="flex items-center gap-2 rounded-xl border border-border bg-ink/50 px-3.5 py-2">
                  <span className="flex-1 text-sm text-mist">{s}</span>
                  <ReorderBtns index={i} total={data.skills.length} onMove={(dir) => patch({ skills: move(data.skills, i, dir) })} />
                  <IconBtn label={`Remove ${s}`} danger onClick={() => { patch({ skills: data.skills.filter((x) => x !== s) }); toast(`Removed “${s}”.`); }}><X size={15} /></IconBtn>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {section === "education" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Education</h2>
              <Btn onClick={() => patch({ education: [...data.education, { id: uid(), institution: "", degree: "", start: "", end: "", description: "" }] })}><Plus size={16} />Add education</Btn>
            </div>
            {data.education.length === 0 && <Card className="p-5 text-sm text-muted2">No education entries yet.</Card>}
            {data.education.map((ed, i) => (
              <Card key={ed.id} className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-mist">{ed.degree || ed.institution || `Entry ${i + 1}`}</span>
                  <span className="inline-flex gap-1">
                    <ReorderBtns index={i} total={data.education.length} onMove={(dir) => patch({ education: move(data.education, i, dir) })} />
                    <IconBtn label="Delete education entry" danger onClick={() => askDelete("education entry", () => { patch({ education: data.education.filter((x) => x.id !== ed.id) }); toast("Education entry deleted."); })}><Trash2 size={15} /></IconBtn>
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Institution"><input className={inputCls} value={ed.institution} onChange={(e) => updateEducation(ed.id, { institution: e.target.value })} placeholder="University name" /></Field>
                  <Field label="Degree / programme"><input className={inputCls} value={ed.degree} onChange={(e) => updateEducation(ed.id, { degree: e.target.value })} placeholder="e.g. BS Cyber Security" /></Field>
                  <Field label="Start"><input className={inputCls} value={ed.start} onChange={(e) => updateEducation(ed.id, { start: e.target.value })} placeholder="2026" /></Field>
                  <Field label="End"><input className={inputCls} value={ed.end} onChange={(e) => updateEducation(ed.id, { end: e.target.value })} placeholder="2030 or Present" /></Field>
                </div>
                <Field label="Description"><textarea className={inputCls} rows={2} value={ed.description} onChange={(e) => updateEducation(ed.id, { description: e.target.value })} placeholder="Relevant coursework, achievements…" /></Field>
              </Card>
            ))}
          </div>
        )}

        {section === "experience" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Experience</h2>
              <Btn onClick={() => patch({ experience: [...data.experience, { id: uid(), title: "", company: "", start: "", end: "", description: "" }] })}><Plus size={16} />Add experience</Btn>
            </div>
            {data.experience.length === 0 && <Card className="p-5 text-sm text-muted2">No experience entries yet. Internships, freelance work and volunteering all count.</Card>}
            {data.experience.map((ex, i) => (
              <Card key={ex.id} className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-mist">{ex.title || ex.company || `Entry ${i + 1}`}</span>
                  <span className="inline-flex gap-1">
                    <ReorderBtns index={i} total={data.experience.length} onMove={(dir) => patch({ experience: move(data.experience, i, dir) })} />
                    <IconBtn label="Delete experience entry" danger onClick={() => askDelete("experience entry", () => { patch({ experience: data.experience.filter((x) => x.id !== ex.id) }); toast("Experience entry deleted."); })}><Trash2 size={15} /></IconBtn>
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Job title"><input className={inputCls} value={ex.title} onChange={(e) => updateExperience(ex.id, { title: e.target.value })} placeholder="e.g. Web Developer Intern" /></Field>
                  <Field label="Company / organisation"><input className={inputCls} value={ex.company} onChange={(e) => updateExperience(ex.id, { company: e.target.value })} placeholder="Company name" /></Field>
                  <Field label="Start"><input className={inputCls} value={ex.start} onChange={(e) => updateExperience(ex.id, { start: e.target.value })} placeholder="Jan 2026" /></Field>
                  <Field label="End"><input className={inputCls} value={ex.end} onChange={(e) => updateExperience(ex.id, { end: e.target.value })} placeholder="Present" /></Field>
                </div>
                <Field label="Description"><textarea className={inputCls} rows={3} value={ex.description} onChange={(e) => updateExperience(ex.id, { description: e.target.value })} placeholder="What you did and what you achieved." /></Field>
              </Card>
            ))}
          </div>
        )}

        {section === "projects" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Projects</h2>
              <Btn onClick={() => { patch({ projects: [...data.projects, { id: uid(), title: "", description: "", image: "", technologies: [], url: "", repo: "" }] }); toast("Project added — fill in its details."); }}><Plus size={16} />Add project</Btn>
            </div>
            {data.projects.length === 0 && <Card className="p-5 text-sm text-muted2">No projects yet. Add your first project to show what you can build.</Card>}
            {data.projects.map((p, i) => {
              const errs = projErr(p);
              return (
                <Card key={p.id} className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-mist">{p.title || `Project ${i + 1}`}</span>
                    <span className="inline-flex gap-1">
                      <ReorderBtns index={i} total={data.projects.length} onMove={(dir) => patch({ projects: move(data.projects, i, dir) })} />
                      <IconBtn label="Delete project" danger onClick={() => askDelete("project", () => { patch({ projects: data.projects.filter((x) => x.id !== p.id) }); toast("Project deleted."); })}><Trash2 size={15} /></IconBtn>
                    </span>
                  </div>
                  <ImageUpload label="Project thumbnail" value={p.image} onChange={(v: string) => updateProject(p.id, { image: v })} />
                  <Field label="Title"><input className={inputCls} value={p.title} maxLength={100} onChange={(e) => updateProject(p.id, { title: e.target.value })} placeholder="Project name" /><Err msg={errs.title} /></Field>
                  <Field label="Description"><textarea className={inputCls} rows={3} maxLength={1000} value={p.description} onChange={(e) => updateProject(p.id, { description: e.target.value })} placeholder="What it does and why it matters." /><Err msg={errs.description} /></Field>
                  <Field label="Technologies" hint="Comma-separated, e.g. Next.js, TypeScript, Supabase">
                    <input className={inputCls} value={techText[p.id] ?? p.technologies.join(", ")}
                      onChange={(e) => {
                        setTechText((t) => ({ ...t, [p.id]: e.target.value }));
                        updateProject(p.id, { technologies: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) });
                      }} placeholder="Next.js, TypeScript" />
                  </Field>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="Live URL"><input className={inputCls} value={p.url} onChange={(e) => updateProject(p.id, { url: e.target.value })} placeholder="https://…" /><Err msg={errs.url} /></Field>
                    <Field label="Repository URL"><input className={inputCls} value={p.repo} onChange={(e) => updateProject(p.id, { repo: e.target.value })} placeholder="https://github.com/you/project" /><Err msg={errs.repo} /></Field>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {section === "socials" && (
          <Card className="p-5 space-y-4">
            <h2 className="font-display font-bold text-lg">Social links</h2>
            <p className="text-sm text-muted2">Leave a field empty to hide that link on your portfolio.</p>
            {socialFields.map(({ key, label, placeholder }) => (
              <Field key={key} label={label}>
                <input className={inputCls} value={data.socials[key]} placeholder={placeholder}
                  onChange={(e) => patch({ socials: { ...data.socials, [key]: e.target.value } })} />
                <Err msg={socialErr(data.socials[key])} />
              </Field>
            ))}
          </Card>
        )}
      </div>
    </div>
  );

  const previewPanel = (
    <div className="lg:sticky lg:top-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-mist inline-flex items-center gap-2"><Eye size={16} className="text-accent" />Live preview</span>
        <div className="inline-flex rounded-xl border border-border overflow-hidden" role="group" aria-label="Preview width">
          {([["desktop", Monitor, "Desktop preview"], ["mobile", Smartphone, "Mobile preview"]] as const).map(([w, Icon, label]) => (
            <button key={w} type="button" aria-label={label} aria-pressed={width === w} onClick={() => setWidth(w)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ${width === w ? "bg-accent/20 text-accent" : "text-muted2 hover:bg-muted"}`}>
              <Icon size={14} />{w === "desktop" ? "Desktop" : "Mobile"}
            </button>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-border bg-surface/60 p-2 sm:p-3">
        <div className={`mx-auto overflow-y-auto rounded-xl transition-all ${width === "mobile" ? "max-w-[390px]" : "max-w-full"} max-h-[75vh] lg:max-h-[calc(100vh-220px)]`}>
          <PortfolioView d={data} />
        </div>
      </div>
      <p className="text-xs text-muted2 mt-2">Preview updates as you type. Publishing is separate — visitors see your last published version.</p>
    </div>
  );

  return (
    <Shell title="Editor">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <span className="text-sm text-muted2" aria-live="polite">
          <span className={`inline-block w-2 h-2 rounded-full mr-2 ${saveState.startsWith("Saved") ? "bg-emerald-400" : saveState.startsWith("Save failed") ? "bg-red-400" : "bg-amber-400"}`} />
          {saveState} · autosave on
        </span>
        <span className="flex-1" />
        <Btn onClick={onSave} disabled={saving}><Save size={16} />{saving ? "Saving…" : "Save now"}</Btn>
      </div>

      {/* Mobile Edit/Preview tabs */}
      <div className="lg:hidden grid grid-cols-2 gap-1 rounded-xl border border-border p-1 mb-4" role="tablist" aria-label="Editor view">
        {([["edit", Pencil, "Edit"], ["preview", Eye, "Preview"]] as const).map(([tab, Icon, label]) => (
          <button key={tab} type="button" role="tab" aria-selected={mobileTab === tab} onClick={() => setMobileTab(tab)}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${mobileTab === tab ? "bg-accent/20 text-accent" : "text-muted2"}`}>
            <Icon size={15} />{label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <div className={`${mobileTab === "edit" ? "block" : "hidden"} lg:block min-w-0`}>{editPanel}</div>
        <div className={`${mobileTab === "preview" ? "block" : "hidden"} lg:block min-w-0`}>{previewPanel}</div>
      </div>

      <Confirm open={!!confirm} title={confirm?.title ?? ""} body={confirm?.body ?? ""}
        onCancel={() => setConfirm(null)}
        onConfirm={() => { confirm?.action(); setConfirm(null); }} />
    </Shell>
  );
}
