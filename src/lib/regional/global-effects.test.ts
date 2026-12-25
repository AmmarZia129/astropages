import { describe, expect, it } from "vitest";
import { BUILTIN_OCCASIONS, mergeOccasions } from "./seasonal";
import {
  boundaryOpacity, effectForOccasion, effectiveRegionHeight, particleCount,
  resolveActiveSeasonal, resolveSpecialEffectsPref, shouldAnimate,
  withEffectConfig, EFFECT_KINDS,
} from "./effects";

const dec25 = new Date(2026, 11, 25);

describe("global automatic effect selection", () => {
  it("Pakistan in December: winter snowfall + winter greeting", () => {
    const a = resolveActiveSeasonal({ countryCode: "PK", date: dec25 });
    expect(a.season).toBe("winter");
    expect(a.spec?.kind).toBe("snow");
    expect(a.greeting).toBe("Stay warm this winter.");
    expect(a.occasionId).toBeNull();
  });
  it("Australia in December: summer sunlight (southern hemisphere)", () => {
    const a = resolveActiveSeasonal({ countryCode: "AU", date: dec25 });
    expect(a.season).toBe("summer");
    expect(a.spec?.kind).toBe("sun");
  });
  it("autumn leaves and spring petals by season", () => {
    expect(resolveActiveSeasonal({ countryCode: "GB", date: new Date(2026, 9, 15) })
      .spec?.kind).toBe("leaves");
    expect(resolveActiveSeasonal({ countryCode: "GB", date: new Date(2026, 3, 15) })
      .spec?.kind).toBe("petals");
  });
  it("New Year fireworks only on the day, not in the lead window", () => {
    const eve = resolveActiveSeasonal({ countryCode: "PK", date: new Date(2026, 11, 31) });
    expect(eve.spec?.kind).toBe("snow");
    expect(eve.greeting).toBe("Stay warm this winter.");
    const day = resolveActiveSeasonal({ countryCode: "PK", date: new Date(2027, 0, 1) });
    expect(day.spec?.kind).toBe("fireworks");
    expect(day.greeting).toBe("Happy New Year!");
    expect(day.occasionId).toBe("global-new-year");
  });
  it("Ramadan lanterns and Eid golden particles (lunar dates)", () => {
    const ramadan = resolveActiveSeasonal({ countryCode: "PK", date: new Date(2026, 1, 25) });
    expect(ramadan.spec?.kind).toBe("lanterns");
    expect(ramadan.greeting).toBe("Ramadan Mubarak");
    const eid = resolveActiveSeasonal({ countryCode: "PK", date: new Date(2026, 2, 21) });
    expect(eid.spec?.kind).toBe("festive");
    expect(eid.spec?.colors).toContain("#f6c453"); // golden
    expect(eid.greeting).toBe("Eid Mubarak!");
  });
  it("country occasions beat the season; other countries unaffected", () => {
    const pk = resolveActiveSeasonal({ countryCode: "PK", date: new Date(2026, 7, 14) });
    expect(pk.spec?.kind).toBe("national");
    expect(pk.spec?.colors).toContain("#01411c");
    const us = resolveActiveSeasonal({ countryCode: "US", date: new Date(2026, 7, 14) });
    expect(us.occasionId).toBeNull();
    expect(us.spec?.kind).toBe("sun"); // northern summer
  });
  it("detection failure still yields a season effect + greeting", () => {
    const a = resolveActiveSeasonal({ countryCode: null, date: dec25 });
    expect(a.spec?.kind).toBe("snow");
    expect(a.greeting).toBeTruthy();
  });
  it("admin-disabled occasion falls back to the season", () => {
    const occasions = mergeOccasions([{ id: "pk-ramadan", enabled: false }]);
    const a = resolveActiveSeasonal({ countryCode: "PK", date: new Date(2026, 1, 25), occasions });
    expect(a.occasionId).toBeNull();
    expect(a.spec?.kind).toBe("snow"); // February winter
  });
  it("admin effect override + tuning wins and is clamped", () => {
    const occasions = mergeOccasions([{
      id: "pk-independence", effect: "snow",
      effect_config: { count: 9999, opacity: 5, speed: 0 },
    }]);
    const a = resolveActiveSeasonal({ countryCode: "PK", date: new Date(2026, 7, 14), occasions });
    expect(a.spec?.kind).toBe("snow");
    expect(a.spec?.config.count).toBe(220);
    expect(a.spec?.config.opacity).toBe(1);
    expect(a.spec?.config.speed).toBe(0.2);
    const bad = effectForOccasion({ ...BUILTIN_OCCASIONS[0], effect: "bogus" as never });
    expect(bad.kind).toBe("fireworks"); // invalid override ignored
  });
});

describe("the one Special Effects toggle", () => {
  it("off removes visuals immediately but keeps the greeting", () => {
    const a = resolveActiveSeasonal({ countryCode: "PK", date: dec25, specialEffects: false });
    expect(a.spec).toBeNull();
    expect(a.greeting).toBe("Stay warm this winter.");
  });
  it("admin global switch off removes visuals and greeting", () => {
    const a = resolveActiveSeasonal({ countryCode: "PK", date: dec25, globalEnabled: false });
    expect(a.spec).toBeNull();
    expect(a.greeting).toBeNull();
  });
  it("preference resolution: account > anonymous local > default on", () => {
    expect(resolveSpecialEffectsPref(false, true)).toBe(false);
    expect(resolveSpecialEffectsPref(true, false)).toBe(true);
    expect(resolveSpecialEffectsPref(null, false)).toBe(false); // preserved on sign-in
    expect(resolveSpecialEffectsPref(undefined, undefined)).toBe(true);
  });
});

describe("performance guards", () => {
  it("mobile density is reduced", () => {
    const cfg = resolveActiveSeasonal({ countryCode: "PK", date: dec25 }).spec!.config;
    expect(particleCount(cfg, 390)).toBeLessThan(particleCount(cfg, 1440));
    expect(particleCount(cfg, 1440)).toBe(cfg.count);
  });
  it("animation pauses when hidden or reduced-motion", () => {
    expect(shouldAnimate({ enabled: true, documentHidden: false, reducedMotion: false })).toBe(true);
    expect(shouldAnimate({ enabled: true, documentHidden: true, reducedMotion: false })).toBe(false);
    expect(shouldAnimate({ enabled: true, documentHidden: false, reducedMotion: true })).toBe(false);
    expect(shouldAnimate({ enabled: false, documentHidden: false, reducedMotion: false })).toBe(false);
  });
  it("effect config overrides never exceed safe bounds", () => {
    const base = resolveActiveSeasonal({ countryCode: "PK", date: dec25 }).spec!;
    const tuned = withEffectConfig(base, { count: -5, mobileDensity: 9 });
    expect(tuned.config.count).toBe(0);
    expect(tuned.config.mobileDensity).toBe(1);
  });
});

describe("effect boundaries (homepage hero only)", () => {
  const specFor = (kind: string) =>
    resolveActiveSeasonal({ countryCode: "PK", date: dec25 }).spec!;
  it("snow: clear top 65% of hero, fade 65–90%, invisible final 10%", () => {
    const cfg = specFor("snow").config;
    expect([cfg.regionHeight, cfg.fadeStart, cfg.fadeEnd]).toEqual([0.9, 0.65, 0.9]);
    expect(boundaryOpacity(0, cfg)).toBe(1);
    expect(boundaryOpacity(0.65, cfg)).toBe(1);
    expect(boundaryOpacity(0.775, cfg)).toBeCloseTo(0.5);
    expect(boundaryOpacity(0.9, cfg)).toBe(0);
    expect(boundaryOpacity(1, cfg)).toBe(0);
  });
  it("every effect fades out inside the hero (fireworks 85%, sun glow 45%)", () => {
    const cases: [string, Date, number][] = [
      ["PK", new Date(2027, 0, 1), 0.85],  // fireworks
      ["PK", new Date(2026, 1, 25), 0.9],  // lanterns
      ["PK", new Date(2026, 2, 21), 0.9],  // Eid golden
      ["GB", new Date(2026, 9, 15), 0.9],  // leaves
      ["GB", new Date(2026, 3, 15), 0.9],  // petals
      ["AU", dec25, 0.45],                 // summer glow
    ];
    for (const [cc, date, max] of cases) {
      const cfg = resolveActiveSeasonal({ countryCode: cc, date }).spec!.config;
      expect(cfg.regionHeight).toBeLessThanOrEqual(max);
      expect(cfg.regionHeight).toBeLessThan(1); // never reaches hero bottom
      expect(cfg.fadeEnd).toBe(cfg.regionHeight);
      expect(cfg.fadeStart).toBeLessThan(cfg.fadeEnd);
      expect(boundaryOpacity(cfg.regionHeight, cfg)).toBe(0);
      expect(boundaryOpacity(1, cfg)).toBe(0);
      expect(cfg.enabled).toBe(true);
      expect(cfg.position).toMatch(/^top/);
    }
    expect(EFFECT_KINDS.length).toBe(9);
  });
  it("Ramadan lanterns sit at top corners; Eid density is low", () => {
    const lanterns = resolveActiveSeasonal({ countryCode: "PK", date: new Date(2026, 1, 25) }).spec!;
    expect(lanterns.config.position).toBe("top-corners");
    const eid = resolveActiveSeasonal({ countryCode: "PK", date: new Date(2026, 2, 21) }).spec!;
    expect(eid.config.count).toBeLessThan(50);
    const sun = resolveActiveSeasonal({ countryCode: "AU", date: dec25 }).spec!;
    expect(sun.config.position).toBe("top-edge");
  });
  it("same hero boundaries on mobile/desktop; only density is reduced", () => {
    const cfg = specFor("snow").config;
    expect(effectiveRegionHeight(cfg, 390)).toBe(effectiveRegionHeight(cfg, 1440));
    expect(effectiveRegionHeight(cfg, 1440)).toBe(0.9);
    expect(particleCount(cfg, 390)).toBeLessThan(particleCount(cfg, 1440));
  });
  it("admin boundary overrides are clamped inside the hero; enabled:0 disables", () => {
    const base = specFor("snow");
    const tuned = withEffectConfig(base, { regionHeight: 2, fadeStart: 0.4, fadeEnd: 0.1 });
    expect(tuned.config.regionHeight).toBeLessThanOrEqual(1);
    expect(tuned.config.fadeEnd).toBeGreaterThanOrEqual(tuned.config.fadeStart);
    const occasions = mergeOccasions([{ id: "pk-ramadan", effect_config: { enabled: 0 } }]);
    const a = resolveActiveSeasonal({ countryCode: "PK", date: new Date(2026, 1, 25), occasions });
    expect(a.spec).toBeNull();
    expect(a.greeting).toBe("Ramadan Mubarak"); // greeting unaffected
  });
});
