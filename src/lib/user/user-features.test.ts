import { describe, expect, it } from "vitest";
import QRCode from "qrcode";
import {
  aggregateAnalytics, duplicateSlug, findProjectBySlug, makeSnapshot,
  projectSlug, qrContrastOk, readiness, readinessProgress, referrerLabel,
  deviceCategory, restoreVersion, shareIntro, switchTemplate,
  uniqueProjectSlugs, unsupportedSections, validateContact,
} from "@/lib/utilities/logic";
import { normalizePortfolio, SAMPLE } from "@/types";
import { resumeFromPortfolio, RESUME_SECTIONS } from "@/lib/user/data";
import { DEFAULT_SETTINGS, formatUsd, mergeSettings } from "@/lib/platform";

const base = () => normalizePortfolio(structuredClone(SAMPLE));

describe("draft / published isolation", () => {
  it("snapshot is a deep copy; editing the draft does not change it", () => {
    const d = base(); d.slug = "alex-carter";
    const snap = makeSnapshot(d);
    d.name = "Changed After Publish";
    d.projects[0].title = "Mutated";
    expect(snap.data.name).not.toBe("Changed After Publish");
    expect(snap.data.projects[0].title).not.toBe("Mutated");
    expect(snap.data.published).toBe(true);
  });
  it("restore puts the version in the draft and preserves live slug/published state", () => {
    const current = base();
    current.slug = "live-slug"; current.published = true;
    current.publishedAt = "2026-12-01T00:00:00.000Z";
    const old = base(); old.name = "Old Name"; old.slug = "old-slug"; old.published = false;
    const restored = restoreVersion(current, old);
    expect(restored.name).toBe("Old Name");
    expect(restored.slug).toBe("live-slug");
    expect(restored.published).toBe(true);
    expect(restored.publishedAt).toBe("2026-12-01T00:00:00.000Z");
  });
});

describe("template switching", () => {
  it("preserves content including new fields", () => {
    const d = base();
    d.certifications = [{ id: "c1", name: "Cert", issuer: "Issuer", year: "2026", url: "" }];
    d.customSections = [{ id: "x1", title: "Volunteering", body: "Helped out." }];
    const switched = switchTemplate(d, "bento-grid");
    expect(switched.template).toBe("bento-grid");
    expect(switched.certifications).toEqual(d.certifications);
    expect(switched.customSections).toEqual(d.customSections);
    expect(switched.projects).toEqual(d.projects);
    expect(switched.socials).toEqual(d.socials);
  });
  it("warns only when an unsupported section actually has content", () => {
    const d = base();
    d.certifications = [{ id: "c1", name: "Cert", issuer: "", year: "", url: "" }];
    expect(unsupportedSections(d, "photography-gallery")).toContain("certifications");
    const empty = base(); empty.certifications = [];
    expect(unsupportedSections(empty, "photography-gallery")).not.toContain("certifications");
  });
});

describe("project case-study slugs", () => {
  it("slugifies and dedupes", () => {
    const projects = [
      { id: "1", title: "My App!", description: "", image: "", technologies: [], url: "", repo: "" },
      { id: "2", title: "My App", description: "", image: "", technologies: [], url: "", repo: "" },
    ] as any;
    const slugs = uniqueProjectSlugs(projects);
    expect(slugs.get("1")).toBe("my-app");
    expect(slugs.get("2")).toBe("my-app-2");
    expect(findProjectBySlug(projects, "my-app-2")?.id).toBe("2");
    expect(projectSlug({ ...projects[0], slug: "custom-slug" })).toBe("custom-slug");
  });
  it("duplicate portfolio slug is unique", () => {
    expect(duplicateSlug("alex", ["alex", "alex-copy"])).toBe("alex-copy-2");
    expect(duplicateSlug("alex", [])).toBe("alex-copy");
  });
});

describe("contact validation (client + server mirror)", () => {
  const ok = { name: "Jane Smith", email: "jane@example.com", subject: "Hello there", message: "I would like to discuss a project with you." };
  it("accepts a valid message", () => expect(validateContact(ok)).toBeNull());
  it("rejects honeypot spam", () => expect(validateContact({ ...ok, honeypot: "http://spam" })).toBeTruthy());
  it("rejects bad email, short message and HTML", () => {
    expect(validateContact({ ...ok, email: "not-an-email" })).toBeTruthy();
    expect(validateContact({ ...ok, message: "hi" })).toBeTruthy();
    expect(validateContact({ ...ok, message: "<script>alert(1)</script> hello there friend" })).toBeTruthy();
  });
});

describe("analytics aggregation", () => {
  const now = new Date("2026-12-25T12:00:00.000Z");
  it("counts real events, zero-fills days, handles zero previous period", () => {
    const s = aggregateAnalytics([
      { type: "portfolio_view", day: "2026-12-25", referrer: "Google", device: "Mobile", count: 3 },
      { type: "project_view", day: "2026-12-24", project_slug: "my-app", count: 2 },
      { type: "contact_submit", day: "2026-12-25", count: 1 },
    ], 7, now);
    expect(s.totals.portfolio_view).toBe(3);
    expect(s.totals.project_view).toBe(2);
    expect(s.totals.contact_submit).toBe(1);
    expect(s.byDay).toHaveLength(7);
    expect(s.topProjects[0]).toEqual({ slug: "my-app", views: 2 });
    expect(s.viewsDeltaPct).toBeNull(); // no previous data -> no invented %
  });
  it("computes delta from real previous-period views", () => {
    const s = aggregateAnalytics([
      { type: "portfolio_view", day: "2026-12-25", count: 10 },
      { type: "portfolio_view", day: "2026-12-15", count: 5 },
    ], 7, now);
    expect(s.previousViews).toBe(5);
    expect(s.viewsDeltaPct).toBe(100);
  });
  it("labels referrers and devices without storing personal data", () => {
    expect(referrerLabel("https://www.google.com/search", "astropages-six.vercel.app")).toBe("Google");
    expect(referrerLabel("", "astropages-six.vercel.app")).toBe("Direct");
    expect(referrerLabel("https://astropages-six.vercel.app/p/x", "astropages-six.vercel.app")).toBe("Direct");
    expect(deviceCategory("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)")).toBe("Mobile");
    expect(deviceCategory("Mozilla/5.0 (iPad; CPU OS 17_0)")).toBe("Tablet");
    expect(deviceCategory("Mozilla/5.0 (Windows NT 10.0; Win64)")).toBe("Desktop");
  });
});

describe("sharing / QR", () => {
  it("generates a QR SVG encoding the exact public URL", async () => {
    const url = "https://astropages-six.vercel.app/p/alex-carter";
    const svg = await QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M" });
    expect(svg).toContain("<svg");
    const other = await QRCode.toString(url + "-other", { type: "svg", errorCorrectionLevel: "M" });
    expect(svg).not.toBe(other); // different URL -> different code
    const png = await QRCode.toDataURL(url, { width: 640, errorCorrectionLevel: "M" });
    expect(png.startsWith("data:image/png")).toBe(true);
  });
  it("enforces readable QR contrast", () => {
    expect(qrContrastOk("#111827", "#ffffff")).toBe(true);
    expect(qrContrastOk("#facc15", "#ffffff")).toBe(false);
    expect(qrContrastOk("#ffffff", "#111827")).toBe(false); // inverted rejected
  });
  it("builds a short introduction with the URL", () => {
    const intro = shareIntro(base(), "https://example.com/p/alex");
    expect(intro).toContain("https://example.com/p/alex");
  });
});

describe("readiness checklist", () => {
  it("progress counts core items only", () => {
    const d = base(); d.published = false; d.slug = "";
    const items = readiness(d, false);
    const pct = readinessProgress(items);
    expect(pct).toBeGreaterThan(0);
    expect(pct).toBeLessThan(100);
    expect(items.find(i => i.id === "published")?.done).toBe(false);
    expect(items.filter(i => i.optional).length).toBeGreaterThan(0);
  });
});

describe("résumé builder data", () => {
  it("imports portfolio data with all sections", () => {
    const r = resumeFromPortfolio(base());
    expect(r.name).toBe(base().name);
    expect(r.sections).toEqual(RESUME_SECTIONS);
    expect(r.hidePersonal).toBe(false);
    expect(r.projects.length).toBe(base().projects.length);
  });
});

describe("USD pricing", () => {
  it("defaults to $3/month USD", () => {
    expect(DEFAULT_SETTINGS.plans.pro_price_usd).toBe(3);
    expect(formatUsd(3)).toBe("$3");
    expect(formatUsd(3.5)).toBe("$3.50");
  });
  it("legacy PKR settings rows fall back to the USD default", () => {
    const merged = mergeSettings([{ key: "plans", value: { pro_price_pkr: 1000, free_features: [], pro_features: [] } }]);
    expect(merged.plans.pro_price_usd).toBe(3);
    const updated = mergeSettings([{ key: "plans", value: { pro_price_usd: 5, free_features: [], pro_features: [] } }]);
    expect(updated.plans.pro_price_usd).toBe(5);
  });
});

describe("normalisation of older portfolios", () => {
  it("fills defaults for new fields without losing data", () => {
    const legacy: any = { name: "Legacy User", title: "Dev", projects: [{ id: "p1", title: "Old", description: "", image: "", technologies: [], url: "", repo: "" }] };
    const d = normalizePortfolio(legacy);
    expect(d.certifications).toEqual([]);
    expect(d.contact).toEqual({ enabled: true, showEmail: true });
    expect(d.projects[0].screenshots).toEqual([]);
    expect(d.appearance.sections).toContain("certifications");
  });
});
