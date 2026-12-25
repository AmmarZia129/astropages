"use client";
import React, { useState } from "react";
import Link from "next/link";
import { Plus, Trash2, ChevronUp, ChevronDown, Pencil, FolderKanban, ExternalLink, Github } from "lucide-react";
import Shell from "@/components/dashboard/Shell";
import ImageUpload from "@/components/shared/ImageUpload";
import { Btn, Card, Confirm, Field, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import { projectSchema } from "@/lib/validation/schemas";
import { uid, type Project } from "@/types";

function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const copy = [...arr];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

const Err = ({ msg }: { msg?: string }) =>
  msg ? <span className="block text-xs text-red-600 dark:text-red-300 mt-1">{msg}</span> : null;

export default function ProjectsPage() {
  const { data, setData, saveState } = useApp();
  const toast = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [techText, setTechText] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<Project | null>(null);

  const setProjects = (projects: Project[]) => setData({ ...data, projects });
  const update = (id: string, p: Partial<Project>) =>
    setProjects(data.projects.map((x) => (x.id === id ? { ...x, ...p } : x)));

  const add = () => {
    const p: Project = { id: uid(), title: "", description: "", image: "", technologies: [], url: "", repo: "" };
    setProjects([...data.projects, p]);
    setEditingId(p.id);
    toast("Project added — fill in its details.");
  };

  const errsFor = (p: Project): Record<string, string> => {
    const r = projectSchema.safeParse({ title: p.title, description: p.description, url: p.url, repo: p.repo });
    const out: Record<string, string> = {};
    if (!r.success) for (const i of r.error.issues) out[String(i.path[0])] ??= i.message;
    return out;
  };

  return (
    <Shell title="Projects">
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div>
          <h2 className="font-display font-bold text-xl">Project manager</h2>
          <p className="text-sm text-muted2 mt-0.5">
            {data.projects.length} project{data.projects.length === 1 ? "" : "s"} · {saveState.toLowerCase()} · order here is the order on your portfolio.
          </p>
        </div>
        <span className="flex-1" />
        <Btn variant="ghost" href="/dashboard/editor">Open in editor</Btn>
        <Btn onClick={add}><Plus size={16} />Add project</Btn>
      </div>

      {data.projects.length === 0 && (
        <Card className="p-10 text-center">
          <FolderKanban size={36} className="mx-auto text-accent" />
          <h3 className="font-display font-bold text-lg mt-3">No projects yet</h3>
          <p className="text-sm text-muted2 mt-1 max-w-sm mx-auto">Projects are the strongest part of a portfolio. Add coursework, tools or anything you have built.</p>
          <div className="mt-5"><Btn onClick={add}><Plus size={16} />Add your first project</Btn></div>
        </Card>
      )}

      <div className="space-y-4">
        {data.projects.map((p, i) => {
          const editing = editingId === p.id;
          const errs = errsFor(p);
          return (
            <Card key={p.id} className="p-4 sm:p-5">
              <div className="flex gap-4">
                {p.image
                  ? <img src={p.image} alt={p.title || "Project thumbnail"} className="w-24 h-20 sm:w-32 sm:h-24 object-cover rounded-xl shrink-0 border border-border" />
                  : <div className="w-24 h-20 sm:w-32 sm:h-24 rounded-xl shrink-0 border border-dashed border-border bg-ink/50 grid place-items-center text-muted2"><FolderKanban size={24} /></div>}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2">
                    <h3 className="font-display font-bold text-mist truncate">{p.title || "Untitled project"}</h3>
                    <span className="flex-1" />
                    <span className="inline-flex gap-1 shrink-0">
                      <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => setProjects(move(data.projects, i, -1))}
                        className="grid place-items-center w-8 h-8 rounded-lg border border-border text-muted2 hover:bg-muted disabled:opacity-30"><ChevronUp size={15} /></button>
                      <button type="button" aria-label="Move down" disabled={i === data.projects.length - 1} onClick={() => setProjects(move(data.projects, i, 1))}
                        className="grid place-items-center w-8 h-8 rounded-lg border border-border text-muted2 hover:bg-muted disabled:opacity-30"><ChevronDown size={15} /></button>
                      <button type="button" aria-label={editing ? "Close editor" : "Edit project"} aria-expanded={editing} onClick={() => setEditingId(editing ? null : p.id)}
                        className={`grid place-items-center w-8 h-8 rounded-lg border ${editing ? "border-accent/50 text-accent bg-accent/10" : "border-border text-muted2 hover:bg-muted"}`}><Pencil size={15} /></button>
                      <button type="button" aria-label="Delete project" onClick={() => setConfirm(p)}
                        className="grid place-items-center w-8 h-8 rounded-lg border border-border text-red-600 dark:text-red-300 hover:bg-red-500/10"><Trash2 size={15} /></button>
                    </span>
                  </div>
                  <p className="text-sm text-muted2 mt-1 line-clamp-2">{p.description || "No description yet."}</p>
                  {p.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {p.technologies.map((t) => <span key={t} className="px-2 py-0.5 rounded-md bg-accent/10 text-accent text-xs">{t}</span>)}
                    </div>
                  )}
                  {(p.url || p.repo) && (
                    <div className="flex gap-4 mt-2.5 text-sm">
                      {p.url && <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">Live <ExternalLink size={13} /></a>}
                      {p.repo && <a href={p.repo} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">Code <Github size={13} /></a>}
                    </div>
                  )}
                </div>
              </div>

              {editing && (
                <div className="mt-5 pt-5 border-t border-border space-y-4">
                  <ImageUpload label="Project thumbnail" value={p.image} onChange={(v: string) => update(p.id, { image: v })} />
                  <Field label="Title"><input className={inputCls} value={p.title} maxLength={100} onChange={(e) => update(p.id, { title: e.target.value })} placeholder="Project name" /><Err msg={errs.title} /></Field>
                  <Field label="Description"><textarea className={inputCls} rows={3} maxLength={1000} value={p.description} onChange={(e) => update(p.id, { description: e.target.value })} placeholder="What it does and why it matters." /><Err msg={errs.description} /></Field>
                  <Field label="Technologies" hint="Comma-separated, e.g. Next.js, TypeScript, Supabase">
                    <input className={inputCls} value={techText[p.id] ?? p.technologies.join(", ")}
                      onChange={(e) => {
                        setTechText((t) => ({ ...t, [p.id]: e.target.value }));
                        update(p.id, { technologies: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) });
                      }} placeholder="Next.js, TypeScript" />
                  </Field>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="Live URL"><input className={inputCls} value={p.url} onChange={(e) => update(p.id, { url: e.target.value })} placeholder="https://…" /><Err msg={errs.url} /></Field>
                    <Field label="Repository URL"><input className={inputCls} value={p.repo} onChange={(e) => update(p.id, { repo: e.target.value })} placeholder="https://github.com/you/project" /><Err msg={errs.repo} /></Field>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Btn onClick={() => { setEditingId(null); toast("Project updated."); }}>Done</Btn>
                    <Link href="/dashboard/editor" className="inline-flex items-center text-sm text-muted2 hover:text-accent">Preview in editor →</Link>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <Confirm open={!!confirm} title="Delete project?"
        body={`“${confirm?.title || "Untitled project"}” will be removed from your portfolio draft. This cannot be undone.`}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm) { setProjects(data.projects.filter((x) => x.id !== confirm.id)); toast("Project deleted."); }
          setConfirm(null);
        }} />
    </Shell>
  );
}
