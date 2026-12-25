"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crown,
  Loader2,
  Plus,
  Rocket,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { Btn, Card, Field, Logo, inputCls, useToast } from "@/components/ui/ui";
import ImageUpload from "@/components/shared/ImageUpload";
import PortfolioView from "@/components/templates/PortfolioView";
import { TEMPLATES, templateMeta, uid, type PortfolioData, type TemplateId } from "@/types";
import { canUseTemplate, safeUrl, slugify, validateSlug } from "@/lib/utilities/logic";

const STEPS = ["About you", "Your story", "Skills & education", "Project & links", "Pick a template"];
const SUGGESTED_SKILLS = [
  "Python", "JavaScript", "TypeScript", "C++", "React", "Next.js",
  "Networking", "Cybersecurity", "Linux", "SQL", "UI Design", "Git",
];

interface Draft {
  name: string; title: string; email: string; location: string; slug: string; photo: string;
  intro: string; about: string;
  skills: string[];
  eduInstitution: string; eduDegree: string; eduStart: string; eduEnd: string; eduDescription: string;
  projTitle: string; projDescription: string; projTech: string; projUrl: string; projRepo: string;
  github: string; linkedin: string; website: string; twitter: string;
  template: TemplateId;
}

function draftFrom(d: PortfolioData): Draft {
  const edu = d.education[0];
  const proj = d.projects[0];
  return {
    name: d.name, title: d.title, email: d.email, location: d.location,
    slug: d.slug, photo: d.photo, intro: d.intro, about: d.about,
    skills: [...d.skills],
    eduInstitution: edu?.institution || "", eduDegree: edu?.degree || "",
    eduStart: edu?.start || "", eduEnd: edu?.end || "", eduDescription: edu?.description || "",
    projTitle: proj?.title || "", projDescription: proj?.description || "",
    projTech: proj?.technologies.join(", ") || "", projUrl: proj?.url || "", projRepo: proj?.repo || "",
    github: d.socials.github, linkedin: d.socials.linkedin,
    website: d.socials.website, twitter: d.socials.twitter,
    template: d.template,
  };
}

export default function OnboardingPage() {
  const { ready, demo, user, plan, data, setData, setOnboarded } = useApp();
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [skillInput, setSkillInput] = useState("");
  const hydrated = useRef(false);

  useEffect(() => {
    if (ready && !user) router.replace("/login?next=/onboarding");
  }, [ready, user, router]);

  useEffect(() => {
    if (ready && user && !hydrated.current) {
      hydrated.current = true;
      const d = draftFrom(data);
      if (!d.name && user.name) d.name = user.name;
      if (!d.email && user.email) d.email = user.email;
      if (!d.slug && d.name) d.slug = slugify(d.name);
      setDraft(d);
    }
    // Hydrate once from the loaded portfolio; later edits live in `draft`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user]);

  const previewData = useMemo<PortfolioData | null>(() => {
    if (!draft) return null;
    return {
      ...data,
      name: draft.name, title: draft.title, intro: draft.intro, about: draft.about,
      photo: draft.photo, email: draft.email, location: draft.location,
      skills: draft.skills, template: draft.template, slug: draft.slug,
      socials: { github: draft.github, linkedin: draft.linkedin, website: draft.website, twitter: draft.twitter },
    };
  }, [draft, data]);

  if (!ready || !user || !draft || !previewData) {
    return (
      <main className="min-h-screen bg-ink grid place-items-center">
        <div className="text-center">
          <Loader2 className="animate-spin text-accent mx-auto" size={28} />
          <p className="text-sm text-muted2 mt-3">
            {ready && !user ? "Redirecting to sign in…" : "Preparing your setup…"}
          </p>
        </div>
      </main>
    );
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  /** Merge the draft into the stored portfolio, preserving anything not edited here. */
  function commit(d: Draft) {
    const eduFilled = [d.eduInstitution, d.eduDegree, d.eduStart, d.eduEnd, d.eduDescription]
      .some((v) => v.trim());
    const education = eduFilled
      ? [
          {
            id: data.education[0]?.id || uid(),
            institution: d.eduInstitution.trim(), degree: d.eduDegree.trim(),
            start: d.eduStart.trim(), end: d.eduEnd.trim(),
            description: d.eduDescription.trim(),
          },
          ...data.education.slice(1),
        ]
      : data.education.slice(1);
    const projFilled = [d.projTitle, d.projDescription, d.projTech, d.projUrl, d.projRepo]
      .some((v) => v.trim());
    const projects = projFilled
      ? [
          {
            id: data.projects[0]?.id || uid(),
            title: d.projTitle.trim(), description: d.projDescription.trim(),
            image: data.projects[0]?.image || "",
            technologies: d.projTech.split(",").map((t) => t.trim()).filter(Boolean),
            url: d.projUrl.trim(), repo: d.projRepo.trim(),
          },
          ...data.projects.slice(1),
        ]
      : data.projects.slice(1);
    setData({
      ...data,
      name: d.name.trim(), title: d.title.trim(), intro: d.intro.trim(),
      about: d.about.trim(), photo: d.photo, email: d.email.trim(),
      location: d.location.trim(), skills: d.skills, education, projects,
      socials: {
        github: d.github.trim(), linkedin: d.linkedin.trim(),
        website: d.website.trim(), twitter: d.twitter.trim(),
      },
      template: d.template,
      slug: validateSlug(d.slug).ok ? d.slug : data.slug,
    });
  }

  function validateStep(s: number, d: Draft): Record<string, string> {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (d.name.trim().length < 2) e.name = "Enter your full name.";
      if (d.title.trim().length > 100) e.title = "Keep your title under 100 characters.";
      if (d.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim()))
        e.email = "Enter a valid email, or leave it blank.";
      const slug = d.slug.trim() || slugify(d.name);
      const v = validateSlug(slug);
      if (!v.ok) e.slug = v.error || "Choose a valid URL slug.";
    }
    if (s === 1) {
      if (d.intro.trim().length < 10)
        e.intro = "Write a one-line intro (at least 10 characters) — or Skip for now.";
      if (d.intro.length > 240) e.intro = "Intro must be 240 characters or fewer.";
      if (d.about.length > 3000) e.about = "About must be 3,000 characters or fewer.";
    }
    if (s === 2) {
      const eduTouched = [d.eduInstitution, d.eduDegree].some((v) => v.trim());
      if (eduTouched && !d.eduInstitution.trim()) e.eduInstitution = "Add your institution, or clear the degree.";
      if (eduTouched && !d.eduDegree.trim()) e.eduDegree = "Add your degree / programme, or clear the institution.";
      for (const [key, val] of [["eduStart", d.eduStart], ["eduEnd", d.eduEnd]] as const) {
        if (val.trim() && !/^\d{4}$/.test(val.trim())) e[key] = "Use a 4-digit year.";
      }
    }
    if (s === 3) {
      const projTouched = [d.projDescription, d.projTech, d.projUrl, d.projRepo].some((v) => v.trim());
      if (projTouched && d.projTitle.trim().length < 2)
        e.projTitle = "Give your project a title, or clear the other project fields.";
      for (const [key, val] of [
        ["projUrl", d.projUrl], ["projRepo", d.projRepo], ["github", d.github],
        ["linkedin", d.linkedin], ["website", d.website], ["twitter", d.twitter],
      ] as const) {
        if (val.trim() && !safeUrl(val.trim())) e[key] = "Enter a full http(s) URL, e.g. https://…";
      }
    }
    if (s === 4 && !canUseTemplate(plan, d.template)) {
      e.template = "That template needs Pro. Pick a free template or upgrade.";
    }
    return e;
  }

  function finish(d: Draft) {
    commit(d);
    setOnboarded(true);
    toast("Your portfolio draft is ready — make it yours in the editor.");
    router.push("/dashboard/editor");
  }

  function onContinue() {
    if (!draft) return;
    const d = { ...draft, slug: draft.slug.trim() || slugify(draft.name) };
    const e = validateStep(step, d);
    setErrors(e);
    if (Object.keys(e).length) return;
    setDraft(d);
    commit(d);
    if (step === STEPS.length - 1) finish(d);
    else setStep(step + 1);
  }

  function onSkip() {
    if (!draft) return;
    setErrors({});
    commit(draft);
    if (step === STEPS.length - 1) finish(draft);
    else setStep(step + 1);
  }

  function addSkill(raw: string) {
    const s = raw.trim().replace(/,$/, "");
    if (!s || !draft) return;
    if (draft.skills.some((x) => x.toLowerCase() === s.toLowerCase())) {
      setSkillInput("");
      return;
    }
    set("skills", [...draft.skills, s].slice(0, 30));
    setSkillInput("");
  }

  const err = (key: string) =>
    errors[key] ? <span className="block text-xs text-red-600 dark:text-red-300 mt-1.5">{errors[key]}</span> : null;
  const pct = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <main className="min-h-screen bg-ink">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(800px_400px_at_90%_-10%,rgba(57,213,255,.14),transparent),radial-gradient(700px_400px_at_-10%_20%,rgba(139,92,246,.14),transparent)]" />
      <div className="relative max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <Link href="/dashboard" className="text-sm text-muted2 hover:text-mist">
            Finish later →
          </Link>
        </div>

        <div className="mt-10">
          <p className="text-xs font-semibold uppercase tracking-[.25em] text-accent">
            Step {step + 1} of {STEPS.length} · {STEPS[step]}
          </p>
          <div
            className="mt-3 h-2 rounded-full bg-muted overflow-hidden"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Onboarding progress"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent to-violet2 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <ol className="mt-3 hidden sm:flex justify-between text-xs">
            {STEPS.map((label, i) => (
              <li key={label}>
                <button
                  type="button"
                  disabled={i > step}
                  onClick={() => i < step && setStep(i)}
                  className={`inline-flex items-center gap-1.5 ${
                    i === step ? "text-mist font-semibold" : i < step ? "text-accent hover:underline" : "text-muted2"
                  }`}
                >
                  {i < step ? <Check size={13} /> : null}
                  {label}
                </button>
              </li>
            ))}
          </ol>
        </div>

        {demo && (
          <div className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300" role="note">
            <strong className="font-semibold">Demo mode:</strong> everything you enter is
            saved locally in this browser.
          </div>
        )}

        <Card className="mt-6 p-6 sm:p-8">
          {step === 0 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-extrabold">Let&apos;s start with you</h1>
                <p className="text-sm text-muted2 mt-1">This becomes the headline of your portfolio.</p>
              </div>
              <ImageUpload label="Profile photo" value={draft.photo} onChange={(v) => set("photo", v)} />
              <div className="grid sm:grid-cols-2 gap-5">
                <Field label="Full name *">
                  <input
                    className={inputCls} placeholder="e.g. Alex Carter" value={draft.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setDraft((d) =>
                        d ? { ...d, name, slug: !d.slug || d.slug === slugify(d.name) ? slugify(name) : d.slug } : d,
                      );
                    }}
                    aria-invalid={!!errors.name}
                  />
                  {err("name")}
                </Field>
                <Field label="Title / role">
                  <input
                    className={inputCls} placeholder="e.g. Cybersecurity Student and Developer"
                    value={draft.title} onChange={(e) => set("title", e.target.value)}
                    aria-invalid={!!errors.title}
                  />
                  {err("title")}
                </Field>
                <Field label="Contact email">
                  <input
                    type="email" className={inputCls} placeholder="you@example.com"
                    value={draft.email} onChange={(e) => set("email", e.target.value)}
                    aria-invalid={!!errors.email}
                  />
                  {err("email")}
                </Field>
                <Field label="Location">
                  <input
                    className={inputCls} placeholder="e.g. Pakistan"
                    value={draft.location} onChange={(e) => set("location", e.target.value)}
                  />
                </Field>
              </div>
              <Field label="Your portfolio URL *" hint="Lowercase letters, numbers and hyphens. You can change this before publishing.">
                <span className="flex items-center rounded-xl bg-ink/70 border border-border focus-within:border-accent/70 focus-within:ring-2 focus-within:ring-accent/20 overflow-hidden">
                  <span className="pl-3.5 text-sm text-muted2 shrink-0">/p/</span>
                  <input
                    className="w-full bg-transparent px-1 py-2.5 text-sm text-mist placeholder:text-muted-foreground outline-none"
                    placeholder="your-name" value={draft.slug}
                    onChange={(e) => set("slug", e.target.value.toLowerCase())}
                    aria-invalid={!!errors.slug}
                  />
                </span>
                {err("slug")}
              </Field>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-extrabold">Your story in two parts</h1>
                <p className="text-sm text-muted2 mt-1">
                  A sharp one-liner for the hero, then the longer version for your About section.
                </p>
              </div>
              <Field label="One-line intro *" hint={`${draft.intro.length}/240 characters`}>
                <textarea
                  className={`${inputCls} min-h-20 resize-y`} maxLength={260}
                  placeholder="e.g. Exploring cybersecurity, programming and computer networks."
                  value={draft.intro} onChange={(e) => set("intro", e.target.value)}
                  aria-invalid={!!errors.intro}
                />
                {err("intro")}
              </Field>
              <Field label="About you" hint={`${draft.about.length}/3,000 characters. What you study or do, what you build, what you're aiming for.`}>
                <textarea
                  className={`${inputCls} min-h-40 resize-y`}
                  placeholder="I am a BS Cyber Security student who builds practical tools while studying how systems, networks and attacks actually work…"
                  value={draft.about} onChange={(e) => set("about", e.target.value)}
                  aria-invalid={!!errors.about}
                />
                {err("about")}
              </Field>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-7">
              <div>
                <h1 className="font-display text-2xl font-extrabold">Skills &amp; education</h1>
                <p className="text-sm text-muted2 mt-1">Add the skills you want to be hired or noticed for.</p>
              </div>
              <div>
                <Field label="Skills" hint="Press Enter or comma to add. Click a suggestion to add it instantly.">
                  <span className="flex gap-2">
                    <input
                      className={inputCls} placeholder="e.g. Python" value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          addSkill(skillInput);
                        }
                      }}
                    />
                    <Btn variant="ghost" onClick={() => addSkill(skillInput)} className="shrink-0">
                      <Plus size={15} /> Add
                    </Btn>
                  </span>
                </Field>
                {draft.skills.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {draft.skills.map((s) => (
                      <span key={s} className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 text-cyan-100 pl-3 pr-1.5 py-1 text-sm">
                        {s}
                        <button
                          type="button" aria-label={`Remove ${s}`}
                          onClick={() => set("skills", draft.skills.filter((x) => x !== s))}
                          className="grid place-items-center w-5 h-5 rounded-full hover:bg-muted"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 mt-4">
                  {SUGGESTED_SKILLS.filter(
                    (s) => !draft.skills.some((x) => x.toLowerCase() === s.toLowerCase()),
                  ).map((s) => (
                    <button
                      key={s} type="button" onClick={() => addSkill(s)}
                      className="rounded-full border border-border px-3 py-1 text-xs text-muted2 hover:border-accent/50 hover:text-mist transition"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="border-t border-border pt-6 space-y-5">
                <h2 className="font-display font-bold">Education <span className="text-muted2 font-normal text-sm">(optional — add more later)</span></h2>
                <div className="grid sm:grid-cols-2 gap-5">
                  <Field label="Institution">
                    <input
                      className={inputCls} placeholder="e.g. City University"
                      value={draft.eduInstitution} onChange={(e) => set("eduInstitution", e.target.value)}
                      aria-invalid={!!errors.eduInstitution}
                    />
                    {err("eduInstitution")}
                  </Field>
                  <Field label="Degree / programme">
                    <input
                      className={inputCls} placeholder="e.g. BS Cyber Security"
                      value={draft.eduDegree} onChange={(e) => set("eduDegree", e.target.value)}
                      aria-invalid={!!errors.eduDegree}
                    />
                    {err("eduDegree")}
                  </Field>
                  <Field label="Start year">
                    <input
                      className={inputCls} placeholder="2026" inputMode="numeric"
                      value={draft.eduStart} onChange={(e) => set("eduStart", e.target.value)}
                      aria-invalid={!!errors.eduStart}
                    />
                    {err("eduStart")}
                  </Field>
                  <Field label="End year">
                    <input
                      className={inputCls} placeholder="2030" inputMode="numeric"
                      value={draft.eduEnd} onChange={(e) => set("eduEnd", e.target.value)}
                      aria-invalid={!!errors.eduEnd}
                    />
                    {err("eduEnd")}
                  </Field>
                </div>
                <Field label="Notes">
                  <textarea
                    className={`${inputCls} min-h-20 resize-y`}
                    placeholder="Semester, focus areas, societies…"
                    value={draft.eduDescription} onChange={(e) => set("eduDescription", e.target.value)}
                  />
                </Field>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-7">
              <div>
                <h1 className="font-display text-2xl font-extrabold">Show one project, add your links</h1>
                <p className="text-sm text-muted2 mt-1">
                  One strong project beats an empty page. You can add the rest in the Projects tab.
                </p>
              </div>
              <div className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-5">
                  <Field label="Project title">
                    <input
                      className={inputCls} placeholder="e.g. Network Visualizer"
                      value={draft.projTitle} onChange={(e) => set("projTitle", e.target.value)}
                      aria-invalid={!!errors.projTitle}
                    />
                    {err("projTitle")}
                  </Field>
                  <Field label="Technologies" hint="Comma-separated.">
                    <input
                      className={inputCls} placeholder="JavaScript, Canvas, Networking"
                      value={draft.projTech} onChange={(e) => set("projTech", e.target.value)}
                    />
                  </Field>
                </div>
                <Field label="What does it do?">
                  <textarea
                    className={`${inputCls} min-h-24 resize-y`}
                    placeholder="Interactive visualization of packets, routing and common network attacks for classroom learning."
                    value={draft.projDescription} onChange={(e) => set("projDescription", e.target.value)}
                  />
                </Field>
                <div className="grid sm:grid-cols-2 gap-5">
                  <Field label="Live URL">
                    <input
                      className={inputCls} placeholder="https://…"
                      value={draft.projUrl} onChange={(e) => set("projUrl", e.target.value)}
                      aria-invalid={!!errors.projUrl}
                    />
                    {err("projUrl")}
                  </Field>
                  <Field label="Code / repo URL">
                    <input
                      className={inputCls} placeholder="https://github.com/you/project"
                      value={draft.projRepo} onChange={(e) => set("projRepo", e.target.value)}
                      aria-invalid={!!errors.projRepo}
                    />
                    {err("projRepo")}
                  </Field>
                </div>
              </div>
              <div className="border-t border-border pt-6 space-y-5">
                <h2 className="font-display font-bold">Social links <span className="text-muted2 font-normal text-sm">(optional)</span></h2>
                <div className="grid sm:grid-cols-2 gap-5">
                  {(
                    [
                      ["github", "GitHub", "https://github.com/you"],
                      ["linkedin", "LinkedIn", "https://linkedin.com/in/you"],
                      ["website", "Website", "https://your-site.com"],
                      ["twitter", "Twitter / X", "https://x.com/you"],
                    ] as const
                  ).map(([key, label, ph]) => (
                    <Field key={key} label={label}>
                      <input
                        className={inputCls} placeholder={ph}
                        value={draft[key]} onChange={(e) => set(key, e.target.value)}
                        aria-invalid={!!errors[key]}
                      />
                      {err(key)}
                    </Field>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-extrabold">Pick your look</h1>
                <p className="text-sm text-muted2 mt-1">
                  Previews use your own details. You can switch templates any time — your
                  content carries over.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {TEMPLATES.map((t) => {
                  const locked = !canUseTemplate(plan, t.id);
                  const selected = draft.template === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        if (locked) {
                          setErrors({ template: `${t.name} is a Pro template. Pick a free template, or upgrade to unlock it.` });
                          return;
                        }
                        setErrors({});
                        set("template", t.id);
                      }}
                      className={`text-left rounded-2xl border overflow-hidden transition ${
                        selected
                          ? "border-accent ring-2 ring-accent/30"
                          : "border-border hover:border-accent/50"
                      } ${locked ? "opacity-80" : ""}`}
                    >
                      <span className="relative block h-44 overflow-hidden bg-ink pointer-events-none">
                        <span className="absolute left-0 top-0 w-[900px] origin-top-left scale-[0.34]">
                          <PortfolioView d={{ ...previewData, template: t.id }} branding={false} />
                        </span>
                        {locked && (
                          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-violet2 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                            <Crown size={12} /> Pro
                          </span>
                        )}
                        {selected && (
                          <span className="absolute top-2.5 left-2.5 grid place-items-center w-6 h-6 rounded-full bg-accent text-ink">
                            <Check size={14} />
                          </span>
                        )}
                      </span>
                      <span className="block p-4 bg-card/60">
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm">{t.name}</span>
                          <span className={`text-[11px] font-bold uppercase tracking-wider ${t.plan === "pro" ? "text-violet-700 dark:text-violet-300" : "text-emerald-700 dark:text-emerald-300"}`}>
                            {t.plan}
                          </span>
                        </span>
                        <span className="block text-xs text-muted2 mt-1 leading-relaxed">{t.description}</span>
                        <span className="block text-xs text-muted2/80 mt-1.5">For: {t.audience}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {err("template")}
              {plan !== "pro" && (
                <p className="text-sm text-muted2">
                  Want the Pro templates?{" "}
                  <Link href="/dashboard/upgrade" className="text-accent font-semibold hover:underline">
                    See Upgrade to Pro
                  </Link>{" "}
                  — you can finish setup now and switch later.
                </p>
              )}
              <div className="rounded-xl border border-border bg-ink/60 px-4 py-3 text-sm text-muted2">
                Ready to go live at{" "}
                <strong className="text-mist">/p/{draft.slug || slugify(draft.name) || "your-name"}</strong>{" "}
                with the{" "}
                <strong className="text-mist">
                  {templateMeta(draft.template).name}
                </strong>{" "}
                template. Next stop: the editor, then Publish.
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 mt-8 pt-6 border-t border-border">
            {step > 0 ? (
              <Btn variant="ghost" onClick={() => { setErrors({}); setStep(step - 1); }}>
                <ArrowLeft size={15} /> Back
              </Btn>
            ) : (
              <span />
            )}
            <div className="ml-auto flex items-center gap-3">
              <button
                type="button"
                onClick={onSkip}
                className="text-sm font-medium text-muted2 hover:text-mist px-2 py-2"
              >
                Skip{step === STEPS.length - 1 ? " & finish" : " this step"}
              </button>
              <Btn onClick={onContinue}>
                {step === STEPS.length - 1 ? (
                  <>
                    <Rocket size={15} /> Finish &amp; open editor
                  </>
                ) : (
                  <>
                    Continue <ArrowRight size={15} />
                  </>
                )}
              </Btn>
            </div>
          </div>
        </Card>
      </div>
    </main>
  );
}
