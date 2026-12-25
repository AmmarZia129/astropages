"use client";
import Shell from "@/components/dashboard/Shell";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown, ChevronUp, Copy, Download, Eye, EyeOff, FileText, FileUp,
  Plus, Printer, Save, Trash2,
} from "lucide-react";
import { Btn, Card, Confirm, Field, Skeleton, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import {
  RESUME_LIMIT, deleteResume, fetchResumes, resumeFromPortfolio,
  saveResume, uploadResumePdf,
  type ResumeData, type ResumeDoc, type ResumeTemplateId,
} from "@/lib/user/data";
import { uid } from "@/types";

const TEMPLATES: { id: ResumeTemplateId; name: string; blurb: string }[] = [
  { id: "minimal-professional", name: "Minimal Professional", blurb: "Clean single column" },
  { id: "modern-developer", name: "Modern Developer", blurb: "Dark sidebar, tech-first" },
  { id: "student-internship", name: "Student Internship", blurb: "Education-led, friendly" },
  { id: "corporate-executive", name: "Corporate Executive", blurb: "Serif, formal, centred" },
  { id: "creative-portfolio", name: "Creative Portfolio", blurb: "Colour blocks, bold type" },
];
const move = <T,>(arr: T[], i: number, dir: -1 | 1): T[] => {
  const j = i + dir; if (j < 0 || j >= arr.length) return arr;
  const c = [...arr]; [c[i], c[j]] = [c[j], c[i]]; return c;
};

/* A4 résumé sheet. Text stays selectable; print CSS isolates this sheet. */
function ResumeSheet({ doc }: { doc: ResumeDoc }) {
  const r = doc.data;
  const t = doc.template;
  const base = 13.5 * (r.fontScale || 1);
  const gap = r.spacing === "compact" ? 14 : r.spacing === "spacious" ? 30 : 21;
  const accent = t === "modern-developer" ? "#0ea5e9" : t === "creative-portfolio" ? "#7c3aed"
    : t === "student-internship" ? "#059669" : t === "corporate-executive" ? "#334155" : "#111827";
  const contact = r.hidePersonal ? [] :
    [r.email, r.phone, r.location, r.website].filter(Boolean);
  const heading = (label: string) => (
    <h3 style={{
      fontSize: base * 0.92, letterSpacing: "0.14em", textTransform: "uppercase",
      color: accent, fontWeight: 800, marginBottom: 7,
      borderBottom: t === "minimal-professional" ? "1.5px solid #111827" : `1px solid ${accent}55`,
      paddingBottom: 4,
    }}>{label}</h3>
  );
  const sectionBody = (id: string): React.ReactNode => {
    switch (id) {
      case "summary": return r.summary ? <p style={{ lineHeight: 1.55 }}>{r.summary}</p> : null;
      case "skills": return r.skills.length ? (
        <p style={{ lineHeight: 1.7 }}>{r.skills.join("  ·  ")}</p>) : null;
      case "languages": return r.languages.length ? <p>{r.languages.join(", ")}</p> : null;
      case "education": return r.education.length ? r.education.map(e => (
        <div key={e.id} style={{ marginBottom: 9, breakInside: "avoid" }}>
          <strong>{e.degree}</strong>{e.institution ? ` — ${e.institution}` : ""}
          {(e.start || e.end) && <span style={{ color: "#64748b" }}> ({[e.start, e.end].filter(Boolean).join(" – ")})</span>}
          {e.description && <p style={{ color: "#334155", marginTop: 2 }}>{e.description}</p>}
        </div>)) : null;
      case "experience": return r.experience.length ? r.experience.map(e => (
        <div key={e.id} style={{ marginBottom: 9, breakInside: "avoid" }}>
          <strong>{e.title}</strong>{e.company ? ` — ${e.company}` : ""}
          {(e.start || e.end) && <span style={{ color: "#64748b" }}> ({[e.start, e.end].filter(Boolean).join(" – ")})</span>}
          {e.description && <p style={{ color: "#334155", marginTop: 2 }}>{e.description}</p>}
        </div>)) : null;
      case "projects": return r.projects.length ? r.projects.map(p => (
        <div key={p.id} style={{ marginBottom: 9, breakInside: "avoid" }}>
          <strong>{p.title}</strong>
          {p.technologies.length > 0 && <span style={{ color: accent }}> · {p.technologies.join(", ")}</span>}
          {p.description && <p style={{ color: "#334155", marginTop: 2 }}>{p.description}</p>}
        </div>)) : null;
      case "certifications": return r.certifications.length ? r.certifications.map(c => (
        <p key={c.id} style={{ marginBottom: 5 }}><strong>{c.name}</strong>
          {[c.issuer, c.year].filter(Boolean).length ? ` — ${[c.issuer, c.year].filter(Boolean).join(", ")}` : ""}</p>)) : null;
      case "achievements": return r.achievements.length ? r.achievements.map(x => (
        <p key={x.id} style={{ marginBottom: 5 }}><strong>{x.title}</strong>
          {x.year ? ` (${x.year})` : ""}{x.description ? ` — ${x.description}` : ""}</p>)) : null;
      default: return null;
    }
  };
  const sections = r.sections.filter(id => !r.hidden.includes(id))
    .map(id => ({ id, body: sectionBody(id) })).filter(s => s.body);
  const header = (
    <header style={{ textAlign: t === "corporate-executive" ? "center" : "left",
      ...(t === "creative-portfolio" ? { background: accent, color: "#fff", margin: "-42px -48px 26px", padding: "38px 48px 26px" } : {}) }}>
      <h2 style={{ fontSize: base * 2.1, fontWeight: 800, lineHeight: 1.1,
        fontFamily: t === "corporate-executive" ? "Georgia, serif" : "inherit" }}>
        {r.name || "Your Name"}</h2>
      {r.title && <p style={{ fontSize: base * 1.08, marginTop: 4,
        color: t === "creative-portfolio" ? "#e9d5ff" : accent, fontWeight: 600 }}>{r.title}</p>}
      {contact.length > 0 && <p style={{ fontSize: base * 0.9, marginTop: 7,
        color: t === "creative-portfolio" ? "#ede9fe" : "#64748b" }}>{contact.join("  ·  ")}</p>}
    </header>
  );
  if (t === "modern-developer") {
    const side = sections.filter(s => ["skills", "languages", "certifications"].includes(s.id));
    const main = sections.filter(s => !["skills", "languages", "certifications"].includes(s.id));
    return (
      <div className="resume-sheet" style={{ display: "flex", fontSize: base, color: "#0f172a",
        fontFamily: "'Segoe UI', system-ui, sans-serif", minHeight: "100%" }}>
        <aside style={{ width: "32%", background: "#0f172a", color: "#e2e8f0", padding: "42px 26px" }}>
          <h2 style={{ fontSize: base * 1.7, fontWeight: 800, lineHeight: 1.15 }}>{r.name || "Your Name"}</h2>
          {r.title && <p style={{ color: "#38bdf8", fontWeight: 600, marginTop: 5 }}>{r.title}</p>}
          {contact.map(c => <p key={c} style={{ fontSize: base * 0.88, marginTop: 6, wordBreak: "break-word" }}>{c}</p>)}
          {side.map(s => (
            <section key={s.id} style={{ marginTop: gap }}>
              <h3 style={{ fontSize: base * 0.9, letterSpacing: "0.14em", textTransform: "uppercase",
                color: "#38bdf8", fontWeight: 800, marginBottom: 7 }}>{s.id}</h3>
              <div style={{ color: "#e2e8f0" }}>{s.body}</div>
            </section>
          ))}
        </aside>
        <main style={{ flex: 1, padding: "42px 40px" }}>
          {main.map(s => (
            <section key={s.id} style={{ marginBottom: gap }}>{heading(s.id)}{s.body}</section>
          ))}
        </main>
      </div>
    );
  }
  return (
    <div className="resume-sheet" style={{ fontSize: base, color: "#0f172a", padding: "42px 48px",
      fontFamily: t === "corporate-executive" ? "Georgia, serif" : "'Segoe UI', system-ui, sans-serif" }}>
      {header}
      <div style={{ marginTop: t === "creative-portfolio" ? 0 : gap }}>
        {sections.map(s => (
          <section key={s.id} style={{ marginBottom: gap }}>{heading(s.id)}{s.body}</section>
        ))}
      </div>
    </div>
  );
}

export default function ResumePage() {
  const { user, data, setData, flags } = useApp();
  const toast = useToast();
  const [docs, setDocs] = useState<ResumeDoc[] | null>(null);
  const [current, setCurrent] = useState<ResumeDoc | null>(null);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(0.72);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<ResumeDoc | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      const list = await fetchResumes(user.id);
      setDocs(list);
      setCurrent(prev => prev ?? list[0] ?? null);
    } catch (e: any) { setError(e?.message ?? "Résumés could not be loaded."); setDocs([]); }
  }, [user]);
  useEffect(() => { void load(); }, [load]);

  if (!flags.resume_builder) return (
    <Shell title="Résumé Builder"><Card className="p-8 text-center">
      <FileText className="mx-auto text-muted2" size={32} />
      <h1 className="font-display font-bold text-xl mt-3">Résumé builder is turned off</h1>
      <p className="text-sm text-muted2 mt-2">The platform administrator has disabled the résumé builder.</p>
    </Card></Shell>
  );

  const newFromPortfolio = () => {
    if ((docs?.length ?? 0) >= RESUME_LIMIT) { toast(`You can save up to ${RESUME_LIMIT} résumé versions.`, "err"); return; }
    const doc: ResumeDoc = {
      id: `new-${uid()}`, name: `${data.name || "My"} résumé`, template: "minimal-professional",
      data: resumeFromPortfolio(data), is_public: false, uploaded_pdf_url: "",
      updated_at: new Date().toISOString(), created_at: new Date().toISOString(),
    };
    setCurrent(doc);
    toast("Imported from your portfolio — edit freely, your portfolio is unchanged.");
  };
  const patch = (p: Partial<ResumeDoc>) => setCurrent(c => c ? { ...c, ...p } : c);
  const patchData = (p: Partial<ResumeData>) =>
    setCurrent(c => c ? { ...c, data: { ...c.data, ...p } } : c);
  const save = async () => {
    if (!user || !current || saving) return;
    setSaving(true);
    try {
      const saved = await saveResume(user.id, current);
      setCurrent(saved);
      setDocs(list => {
        const rest = (list ?? []).filter(d => d.id !== saved.id);
        return [saved, ...rest];
      });
      /* Public availability is explicit: only a public résumé with an uploaded
         PDF becomes the portfolio download; otherwise it stays private. */
      if (saved.is_public && saved.uploaded_pdf_url)
        setData({ ...data, resumePublic: true, resumeUrl: saved.uploaded_pdf_url });
      else if (!saved.is_public) setData({ ...data, resumePublic: false });
      toast("Résumé saved.");
    } catch (e: any) { toast(e?.message ?? "Save failed.", "err"); }
    setSaving(false);
  };
  const onUpload = async (file: File) => {
    if (!user || !current) return;
    try {
      const url = await uploadResumePdf(user.id, file);
      patch({ uploaded_pdf_url: url });
      toast("PDF uploaded privately. Save to keep it with this version.");
    } catch (e: any) { toast(e?.message ?? "Upload failed.", "err"); }
  };

  return (
    <Shell title="Résumé Builder"><div>
      <style>{`@media print {
        body * { visibility: hidden !important; }
        .resume-print, .resume-print * { visibility: visible !important; }
        .resume-print { position: absolute !important; inset: 0 auto auto 0 !important;
          width: 210mm !important; transform: none !important; box-shadow: none !important; }
        @page { size: A4; margin: 0; }
      }`}</style>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <h1 className="font-display font-bold text-2xl">Résumé builder</h1>
        <span className="text-sm text-muted2">{docs?.length ?? 0}/{RESUME_LIMIT} saved versions · private by default</span>
        <span className="flex-1" />
        <Btn onClick={newFromPortfolio}><Plus size={15} />New from portfolio</Btn>
      </div>
      {error && <Card className="p-5 mb-5 text-sm text-red-600 dark:text-red-300" role="alert">
        {error} <button type="button" className="font-bold underline ml-2" onClick={() => void load()}>Retry</button></Card>}
      {docs === null ? <Skeleton className="h-72" /> : !current ? (
        <Card className="p-10 text-center">
          <FileText className="mx-auto text-muted2" size={32} />
          <p className="font-display font-bold text-lg mt-3">No résumé yet</p>
          <p className="text-sm text-muted2 mt-1 max-w-md mx-auto">
            Create one from your portfolio data in one click, then tailor it per application.
            You can keep up to {RESUME_LIMIT} versions.
          </p>
          <div className="mt-5"><Btn onClick={newFromPortfolio}>Create from my portfolio</Btn></div>
        </Card>
      ) : (
        <div className="grid xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-6 items-start">
          <div className="space-y-4 min-w-0">
            <Card className="p-5 space-y-4">
              <Field label="Version name">
                <input className={inputCls} value={current.name} maxLength={120}
                  onChange={e => patch({ name: e.target.value })}
                  placeholder="e.g. Internship application" /></Field>
              <div>
                <p className="text-sm font-medium mb-2">Template</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Résumé template">
                  {TEMPLATES.map(t => (
                    <button key={t.id} type="button" role="radio" aria-checked={current.template === t.id}
                      onClick={() => patch({ template: t.id })}
                      className={`rounded-xl border p-3 text-left ${current.template === t.id ? "border-accent bg-accent/10" : "border-border hover:bg-muted"}`}>
                      <span className="block text-sm font-bold">{t.name}</span>
                      <span className="block text-xs text-muted2 mt-0.5">{t.blurb}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Full name"><input className={inputCls} value={current.data.name}
                  onChange={e => patchData({ name: e.target.value })} /></Field>
                <Field label="Headline"><input className={inputCls} value={current.data.title}
                  onChange={e => patchData({ title: e.target.value })} /></Field>
                <Field label="Email"><input className={inputCls} value={current.data.email}
                  onChange={e => patchData({ email: e.target.value })} /></Field>
                <Field label="Phone"><input className={inputCls} value={current.data.phone}
                  onChange={e => patchData({ phone: e.target.value })} /></Field>
                <Field label="Location"><input className={inputCls} value={current.data.location}
                  onChange={e => patchData({ location: e.target.value })} /></Field>
                <Field label="Website / LinkedIn"><input className={inputCls} value={current.data.website}
                  onChange={e => patchData({ website: e.target.value })} /></Field>
              </div>
              <Field label="Professional summary">
                <textarea className={inputCls} rows={4} maxLength={1500} value={current.data.summary}
                  onChange={e => patchData({ summary: e.target.value })} /></Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Skills" hint="Comma-separated">
                  <textarea className={inputCls} rows={2} value={current.data.skills.join(", ")}
                    onChange={e => patchData({ skills: e.target.value.split(",").map(s => s.trim()).filter(Boolean) })} /></Field>
                <Field label="Languages" hint="Comma-separated">
                  <input className={inputCls} value={current.data.languages.join(", ")}
                    onChange={e => patchData({ languages: e.target.value.split(",").map(s => s.trim()).filter(Boolean) })} /></Field>
              </div>
              <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                <input type="checkbox" checked={current.data.hidePersonal} className="w-4 h-4 accent-violet-600"
                  onChange={e => patchData({ hidePersonal: e.target.checked })} />
                Hide personal contact info on the résumé</label>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label={`Text size (${Math.round(current.data.fontScale * 100)}%)`}>
                  <input type="range" min={0.85} max={1.2} step={0.05} value={current.data.fontScale}
                    aria-label="Résumé text size" className="w-full accent-violet-600"
                    onChange={e => patchData({ fontScale: Number(e.target.value) })} /></Field>
                <Field label="Spacing">
                  <select className={inputCls} value={current.data.spacing}
                    onChange={e => patchData({ spacing: e.target.value as ResumeData["spacing"] })}>
                    <option value="compact">Compact</option>
                    <option value="comfortable">Comfortable</option>
                    <option value="spacious">Spacious</option>
                  </select></Field>
              </div>
            </Card>
            <Card className="p-5">
              <h2 className="font-display font-bold mb-1">Sections</h2>
              <p className="text-sm text-muted2 mb-3">
                Reorder or hide sections. Education, experience, projects, certifications and
                achievements come from your portfolio import — edit them in the portfolio editor
                and re-import, or adjust summary/skills here independently.
              </p>
              <ul className="space-y-2">
                {current.data.sections.map((id, i) => {
                  const hidden = current.data.hidden.includes(id);
                  return (
                    <li key={id} className={`flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5 ${hidden ? "opacity-55" : ""}`}>
                      <span className="flex-1 capitalize text-sm font-medium">{id}</span>
                      <button type="button" aria-label={`Move ${id} up`} disabled={i === 0}
                        className="w-8 h-8 grid place-items-center rounded-lg border border-border disabled:opacity-30"
                        onClick={() => patchData({ sections: move(current.data.sections, i, -1) })}><ChevronUp size={15} /></button>
                      <button type="button" aria-label={`Move ${id} down`} disabled={i === current.data.sections.length - 1}
                        className="w-8 h-8 grid place-items-center rounded-lg border border-border disabled:opacity-30"
                        onClick={() => patchData({ sections: move(current.data.sections, i, 1) })}><ChevronDown size={15} /></button>
                      <button type="button" aria-label={hidden ? `Show ${id}` : `Hide ${id}`}
                        className="w-8 h-8 grid place-items-center rounded-lg border border-border"
                        onClick={() => patchData({ hidden: hidden
                          ? current.data.hidden.filter(x => x !== id)
                          : [...current.data.hidden, id] })}>
                        {hidden ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                    </li>
                  );
                })}
              </ul>
              <Btn variant="ghost" className="mt-4" onClick={() => {
                patchData({ ...resumeFromPortfolio(data), sections: current.data.sections,
                  hidden: current.data.hidden, fontScale: current.data.fontScale, spacing: current.data.spacing });
                toast("Re-imported portfolio data into this version.");
              }}>Re-import from portfolio</Btn>
            </Card>
            <Card className="p-5 space-y-4">
              <h2 className="font-display font-bold">Saved versions</h2>
              {(docs ?? []).length === 0 && <p className="text-sm text-muted2">Not saved yet — press Save résumé.</p>}
              <ul className="space-y-2">
                {(docs ?? []).map(d => (
                  <li key={d.id} className="flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5">
                    <button type="button" onClick={() => setCurrent(d)}
                      className={`flex-1 text-left text-sm truncate ${current.id === d.id ? "font-bold text-accent" : "font-medium"}`}>
                      {d.name}<span className="block text-xs text-muted2 font-normal">
                        {TEMPLATES.find(t => t.id === d.template)?.name} · {d.is_public ? "Public" : "Private"} ·
                        {" "}{new Date(d.updated_at).toLocaleDateString()}</span>
                    </button>
                    <button type="button" aria-label={`Duplicate ${d.name}`}
                      className="w-8 h-8 grid place-items-center rounded-lg border border-border"
                      onClick={() => {
                        if ((docs?.length ?? 0) >= RESUME_LIMIT) { toast(`Limit of ${RESUME_LIMIT} versions reached.`, "err"); return; }
                        setCurrent({ ...structuredClone(d), id: `new-${uid()}`, name: `${d.name} copy`, is_public: false });
                      }}><Copy size={15} /></button>
                    <button type="button" aria-label={`Delete ${d.name}`}
                      className="w-8 h-8 grid place-items-center rounded-lg border border-border text-red-600 dark:text-red-300"
                      onClick={() => setConfirmDelete(d)}><Trash2 size={15} /></button>
                  </li>
                ))}
              </ul>
              <div className="border-t border-border pt-4 space-y-3">
                <input ref={fileRef} type="file" accept="application/pdf" className="hidden"
                  aria-label="Upload existing résumé PDF"
                  onChange={e => { const f = e.target.files?.[0]; if (f) void onUpload(f); e.target.value = ""; }} />
                <Btn variant="ghost" onClick={() => fileRef.current?.click()}>
                  <FileUp size={15} />Upload existing PDF (max 5 MB)</Btn>
                {current.uploaded_pdf_url && (
                  <p className="text-sm text-muted2">Uploaded PDF attached.{" "}
                    <a className="font-semibold text-accent hover:underline" href={current.uploaded_pdf_url}
                      target="_blank" rel="noreferrer">Open it</a></p>
                )}
                <label className="flex items-start gap-2.5 text-sm font-medium cursor-pointer">
                  <input type="checkbox" checked={current.is_public} className="w-4 h-4 mt-0.5 accent-violet-600"
                    onChange={e => patch({ is_public: e.target.checked })} />
                  <span>Make this résumé public
                    <span className="block text-xs text-muted2 font-normal">
                      Only turn this on if you want visitors to download it from your published
                      portfolio (uses the uploaded PDF). Private versions are never exposed.
                    </span></span></label>
              </div>
            </Card>
          </div>
          <div className="min-w-0 xl:sticky xl:top-24">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-sm font-semibold">A4 preview</span>
              <label className="text-sm text-muted2 inline-flex items-center gap-2">Zoom
                <input type="range" min={0.4} max={1.1} step={0.02} value={zoom} aria-label="Preview zoom"
                  className="accent-violet-600 w-28" onChange={e => setZoom(Number(e.target.value))} />
                {Math.round(zoom * 100)}%</label>
              <span className="flex-1" />
              <Btn variant="ghost" onClick={() => void save()} disabled={saving}>
                <Save size={15} />{saving ? "Saving…" : "Save résumé"}</Btn>
              <Btn onClick={() => window.print()}><Download size={15} />Download PDF</Btn>
            </div>
            <p className="text-xs text-muted2 mb-3 inline-flex items-center gap-1.5">
              <Printer size={13} />Download opens your browser print dialog — choose “Save as PDF”.
              Text stays selectable and the dashboard is hidden automatically.
            </p>
            <div className="overflow-auto rounded-2xl border border-border bg-muted/40 p-4 max-h-[calc(100vh-220px)]">
              <div className="resume-print bg-white shadow-xl mx-auto"
                style={{ width: 794, minHeight: 1123, transform: `scale(${zoom})`,
                  transformOrigin: "top center", marginBottom: -(1123 * (1 - zoom)) }}>
                <ResumeSheet doc={current} />
              </div>
            </div>
          </div>
        </div>
      )}
      <Confirm open={!!confirmDelete} title={`Delete “${confirmDelete?.name ?? ""}”?`}
        body="This résumé version will be permanently removed."
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          const d = confirmDelete!; setConfirmDelete(null);
          void deleteResume(d.id).then(() => {
            setDocs(list => (list ?? []).filter(x => x.id !== d.id));
            if (current?.id === d.id) setCurrent(null);
            toast("Résumé deleted.");
          }).catch(() => toast("Delete failed.", "err"));
        }} />
    </div></Shell>
  );
}
