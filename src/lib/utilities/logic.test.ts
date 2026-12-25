import {describe, expect, it} from "vitest";
import {
  canUseTemplate,
  filterTemplates,
  resolvePortfolioMode,
  switchTemplate,
  completion,
  isProActive,
  makeSnapshot,
  safeUrl,
  slugify,
  validateSlug,
} from "./logic";
import {SAMPLE, TEMPLATES, TEMPLATE_CATEGORIES, emptyPortfolio, resolveTemplateId, templateMeta} from "@/types";
import {PERSONAS, demoForTemplate} from "@/lib/personas";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Alex Carter")).toBe("alex-carter");
    expect(slugify("  Jane   Doe!! ")).toBe("jane-doe");
  });
  it("strips leading/trailing separators and collapses runs", () => {
    expect(slugify("--Hello__World--")).toBe("hello-world");
    expect(slugify("C++ Developer")).toBe("c-developer");
  });
  it("caps at 40 characters", () => {
    expect(slugify("a".repeat(60))).toHaveLength(40);
  });
  it("returns empty for symbol-only input", () => {
    expect(slugify("!!!")).toBe("");
  });
});

describe("validateSlug", () => {
  it("accepts valid slugs", () => {
    expect(validateSlug("alex-carter").ok).toBe(true);
    expect(validateSlug("abc").ok).toBe(true);
    expect(validateSlug("a1-b2-c3").ok).toBe(true);
    expect(validateSlug("a".repeat(40)).ok).toBe(true);
  });
  it("rejects empty and too-short/too-long slugs", () => {
    expect(validateSlug("").ok).toBe(false);
    expect(validateSlug("ab").ok).toBe(false);
    expect(validateSlug("a".repeat(41)).ok).toBe(false);
  });
  it("rejects reserved slugs", () => {
    for (const reserved of ["admin", "dashboard", "login", "api", "www"]) {
      const result = validateSlug(reserved);
      expect(result.ok, reserved).toBe(false);
      expect(result.error).toMatch(/reserved/i);
    }
    // "p" is also reserved, but the length check fires first.
    expect(validateSlug("p").ok).toBe(false);
  });
  it("rejects bad characters and malformed hyphens", () => {
    for (const bad of ["Alex", "alex_carter", "alex carter", "-alex", "alex-", "alex--carter", "alex.carter", "alex/carter"]) {
      expect(validateSlug(bad).ok, bad).toBe(false);
    }
  });
});

describe("canUseTemplate", () => {
  it("free plan can use free templates only", () => {
    expect(canUseTemplate("free", "cyber")).toBe(true);
    expect(canUseTemplate("free", "minimal")).toBe(true);
    expect(canUseTemplate("free", "bento")).toBe(false);
    expect(canUseTemplate("free", "executive")).toBe(false);
  });
  it("pro plan can use every template", () => {
    expect(canUseTemplate("pro", "cyber")).toBe(true);
    expect(canUseTemplate("pro", "minimal")).toBe(true);
    expect(canUseTemplate("pro", "bento")).toBe(true);
    expect(canUseTemplate("pro", "executive")).toBe(true);
  });
});

describe("isProActive", () => {
  const now = new Date("2026-12-25T12:00:00Z");
  it("free plan is never pro, even with a future expiry", () => {
    expect(isProActive("free", null, now)).toBe(false);
    expect(isProActive("free", "2027-01-25T12:00:00Z", now)).toBe(false);
  });
  it("pro with no expiry is active", () => {
    expect(isProActive("pro", null, now)).toBe(true);
  });
  it("pro with a future expiry is active", () => {
    expect(isProActive("pro", "2027-01-24T12:00:00Z", now)).toBe(true);
  });
  it("pro with a past expiry is inactive", () => {
    expect(isProActive("pro", "2026-12-24T12:00:00Z", now)).toBe(false);
    expect(isProActive("pro", "2026-12-25T12:00:00Z", now)).toBe(false);
  });
});

describe("completion", () => {
  it("empty portfolio scores low", () => {
    const empty = emptyPortfolio("");
    // emptyPortfolio keeps the sample education entry; clear it for a true blank.
    empty.education = [];
    expect(completion(empty)).toBe(0);
  });
  it("sample portfolio is mostly complete but missing a photo", () => {
    // Sample fills 9 of 10 checks (no photo).
    expect(completion(structuredClone(SAMPLE))).toBe(90);
  });
  it("fully filled portfolio scores 100", () => {
    const full = structuredClone(SAMPLE);
    full.photo = "https://example.com/photo.jpg";
    expect(completion(full)).toBe(100);
  });
  it("counts each filled section", () => {
    const partial = emptyPortfolio("Test User");
    partial.education = [];
    partial.title = "Developer";
    partial.slug = "test-user";
    // name, title, slug = 3 of 10
    expect(completion(partial)).toBe(30);
  });
});

describe("makeSnapshot", () => {
  it("marks the snapshot published with a timestamp", () => {
    const draft = structuredClone(SAMPLE);
    const now = new Date("2026-12-25T12:00:00Z");
    const snap = makeSnapshot(draft, now);
    expect(snap.slug).toBe("alex-carter");
    expect(snap.publishedAt).toBe(now.toISOString());
    expect(snap.data.published).toBe(true);
    expect(snap.data.publishedAt).toBe(now.toISOString());
    // The draft itself is untouched.
    expect(draft.published).toBe(false);
    expect(draft.publishedAt).toBeNull();
  });
  it("is isolated from later draft edits (deep copy)", () => {
    const draft = structuredClone(SAMPLE);
    const snap = makeSnapshot(draft);
    draft.name = "Changed Name";
    draft.title = "Changed Title";
    draft.skills.push("Rust");
    draft.projects[0].title = "Changed Project";
    draft.projects.push({id: "x", title: "New", description: "", image: "", technologies: [], url: "", repo: ""});
    draft.education[0].institution = "Changed University";
    draft.socials.github = "https://github.com/someone-else";
    draft.appearance.accent = "#000000";
    draft.appearance.hidden.push("skills");

    expect(snap.data.name).toBe(SAMPLE.name);
    expect(snap.data.title).toBe(SAMPLE.title);
    expect(snap.data.skills).toEqual(SAMPLE.skills);
    expect(snap.data.projects).toHaveLength(SAMPLE.projects.length);
    expect(snap.data.projects[0].title).toBe(SAMPLE.projects[0].title);
    expect(snap.data.education[0].institution).toBe(SAMPLE.education[0].institution);
    expect(snap.data.socials.github).toBe(SAMPLE.socials.github);
    expect(snap.data.appearance.accent).toBe(SAMPLE.appearance.accent);
    expect(snap.data.appearance.hidden).toEqual([]);
  });
  it("rejects an invalid or reserved slug", () => {
    const draft = structuredClone(SAMPLE);
    draft.slug = "admin";
    expect(() => makeSnapshot(draft)).toThrow(/reserved/i);
    draft.slug = "";
    expect(() => makeSnapshot(draft)).toThrow();
  });
});

describe("safeUrl", () => {
  it("allows http, https, mailto and empty", () => {
    expect(safeUrl("")).toBe(true);
    expect(safeUrl("https://github.com/example-user")).toBe(true);
    expect(safeUrl("http://example.com/page")).toBe(true);
    expect(safeUrl("mailto:hello@example.com")).toBe(true);
  });
  it("rejects script and data URLs", () => {
    expect(safeUrl("javascript:alert(1)")).toBe(false);
    expect(safeUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(safeUrl("vbscript:msgbox(1)")).toBe(false);
  });
  it("rejects relative and malformed URLs", () => {
    expect(safeUrl("/relative/path")).toBe(false);
    expect(safeUrl("example.com")).toBe(false);
    expect(safeUrl("not a url")).toBe(false);
  });
});

describe("template registry (section 27)", () => {
  it("has exactly 12 templates with unique ids and names", () => {
    expect(TEMPLATES).toHaveLength(12);
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(12);
    expect(new Set(TEMPLATES.map((t) => t.name)).size).toBe(12);
  });
  it("splits 5 free / 7 premium and covers every gallery category", () => {
    expect(TEMPLATES.filter((t) => t.plan === "free")).toHaveLength(5);
    expect(TEMPLATES.filter((t) => t.plan === "pro")).toHaveLength(7);
    for (const c of TEMPLATE_CATEGORIES.filter((c) => c !== "All")) {
      expect(TEMPLATES.some((t) => t.category === c), c).toBe(true);
    }
    expect(TEMPLATES.some((t) => t.tone === "light")).toBe(true);
    expect(TEMPLATES.some((t) => t.tone === "dark")).toBe(true);
  });
  it("legacy ids resolve to modern templates so published portfolios keep rendering", () => {
    expect(resolveTemplateId("cyber")).toBe("cyber-neon");
    expect(resolveTemplateId("minimal")).toBe("astro-minimal");
    expect(resolveTemplateId("bento")).toBe("bento-grid");
    expect(resolveTemplateId("executive")).toBe("corporate-executive");
    expect(resolveTemplateId("unknown-thing")).toBe("astro-minimal");
    expect(templateMeta("executive").plan).toBe("pro");
  });
  it("free plan is gated from premium templates, legacy ids included", () => {
    for (const t of TEMPLATES) {
      expect(canUseTemplate("free", t.id), t.id).toBe(t.plan === "free");
      expect(canUseTemplate("pro", t.id), t.id).toBe(true);
    }
  });
  it("switching templates preserves all content", () => {
    const before = structuredClone(SAMPLE);
    for (const t of TEMPLATES) {
      const after = switchTemplate(before, t.id);
      expect(after.template).toBe(t.id);
      const {template: _a, ...restAfter} = after;
      const {template: _b, ...restBefore} = before;
      expect(restAfter).toEqual(restBefore);
    }
    // Original is not mutated.
    expect(before.template).toBe(SAMPLE.template);
  });
  it("gallery filters combine search, category, plan and tone", () => {
    expect(filterTemplates(TEMPLATES, {})).toHaveLength(12);
    expect(filterTemplates(TEMPLATES, {query: "terminal"})).toHaveLength(1);
    expect(filterTemplates(TEMPLATES, {category: "Photography"})).toHaveLength(1);
    expect(filterTemplates(TEMPLATES, {plan: "free"})).toHaveLength(5);
    expect(filterTemplates(TEMPLATES, {tone: "light", plan: "pro"}).every((t) => t.tone === "light" && t.plan === "pro")).toBe(true);
    expect(filterTemplates(TEMPLATES, {query: "no-such-template"})).toHaveLength(0);
  });
  it("every template has a fictional demo persona with real content", () => {
    expect(Object.keys(PERSONAS)).toHaveLength(6);
    for (const t of TEMPLATES) {
      const demo = demoForTemplate(t.id);
      expect(demo.template).toBe(t.id);
      expect(demo.name.length).toBeGreaterThan(2);
      expect(demo.projects.length).toBeGreaterThan(0);
      expect(JSON.stringify(demo).toLowerCase()).not.toContain("lorem ipsum");
    }
  });
});

describe("portfolio theme mode resolution (section 26)", () => {
  it("explicit light/dark always wins over OS and template", () => {
    expect(resolvePortfolioMode("light", "cyber-neon", true)).toBe("light");
    expect(resolvePortfolioMode("dark", "astro-minimal", false)).toBe("dark");
  });
  it("system follows the visitor's OS preference", () => {
    expect(resolvePortfolioMode("system", "astro-minimal", true)).toBe("dark");
    expect(resolvePortfolioMode("system", "cyber-neon", false)).toBe("light");
  });
  it("template-default (and unset) uses the template's own tone", () => {
    expect(resolvePortfolioMode("template-default", "cyber-neon", false)).toBe("dark");
    expect(resolvePortfolioMode("template-default", "astro-minimal", true)).toBe("light");
    expect(resolvePortfolioMode(undefined, "developer-terminal", false)).toBe("dark");
    expect(resolvePortfolioMode("template-default", "minimal", true)).toBe("light");
  });
});
