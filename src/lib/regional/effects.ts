import {
  occasionsFor, seasonFor, SEASON_META,
  type Occasion, type Season, type SeasonalEffectKind,
} from "./seasonal";

/* Central seasonal-effects engine: which effect + greeting is active for a
   country on a local date, and each effect's rendering configuration.
   Pure logic, unit-tested; canvas rendering lives in
   components/regional/SeasonalEffects.tsx, mounted only inside the
   homepage hero (headline/CTA/selector block) — never globally. */
export type EffectKind = SeasonalEffectKind;
export const EFFECT_KINDS: EffectKind[] = [
  "snow", "fireworks", "lanterns", "festive", "national",
  "leaves", "petals", "sparkles", "sun",
];
export const isEffectKind = (v: unknown): v is EffectKind =>
  typeof v === "string" && (EFFECT_KINDS as string[]).includes(v);

export interface EffectConfig {
  enabled: boolean;
  /** Particles at full density (desktop). */
  count: number;
  /** Density multiplier applied to count (admin-tunable). */
  particleDensity: number;
  /** Velocity multiplier. */
  speed: number;
  animationSpeed: number;
  /** Base particle opacity 0–1. */
  opacity: number;
  /** Particle radius range [min, max] px. */
  size: [number, number];
  movement: "fall" | "rise" | "drift" | "burst";
  /** Seconds a particle lives before respawning (0 = until boundary). */
  duration: number;
  /** Fraction of `count` used on small screens. */
  mobileDensity: number;
  /* Hero-relative boundary: effects live only inside the homepage hero
     container. Clear until fadeStart, fading to invisible at fadeEnd
     (= regionHeight), nothing below. Fractions of hero height. */
  regionHeight: number;
  fadeStart: number;
  fadeEnd: number;
  position: "top" | "top-corners" | "top-edge";
}
export interface EffectSpec {
  kind: EffectKind; colors: string[]; label: string; config: EffectConfig;
}

const CONFIGS: Record<EffectKind, EffectConfig> = {
  // Snow: clear top 65% of hero, fade 65–90%, invisible in final 10%.
  snow:      { enabled: true, count: 140, particleDensity: 1, speed: 1, animationSpeed: 1, opacity: 0.95, size: [1.4, 4], movement: "fall", duration: 0, mobileDensity: 0.65, regionHeight: 0.90, fadeStart: 0.65, fadeEnd: 0.90, position: "top" },
  // New Year: confined to hero, fades out before hero bottom.
  fireworks: { enabled: true, count: 70, particleDensity: 1, speed: 1, animationSpeed: 1, opacity: 0.9, size: [2, 4.5], movement: "burst", duration: 6, mobileDensity: 0.5, regionHeight: 0.85, fadeStart: 0.60, fadeEnd: 0.85, position: "top" },
  // Ramadan: lanterns near top corners/header, particles in upper region.
  lanterns:  { enabled: true, count: 16, particleDensity: 1, speed: 0.8, animationSpeed: 0.8, opacity: 0.9, size: [4, 8], movement: "rise", duration: 0, mobileDensity: 0.6, regionHeight: 0.90, fadeStart: 0.65, fadeEnd: 0.90, position: "top-corners" },
  // Eid: golden particles, low density, hero fade.
  festive:   { enabled: true, count: 36, particleDensity: 1, speed: 0.9, animationSpeed: 0.9, opacity: 0.9, size: [1.5, 3.5], movement: "drift", duration: 8, mobileDensity: 0.5, regionHeight: 0.90, fadeStart: 0.65, fadeEnd: 0.90, position: "top" },
  national:  { enabled: true, count: 60, particleDensity: 1, speed: 1, animationSpeed: 1, opacity: 0.9, size: [2, 4.5], movement: "burst", duration: 6, mobileDensity: 0.5, regionHeight: 0.90, fadeStart: 0.65, fadeEnd: 0.90, position: "top" },
  leaves:    { enabled: true, count: 36, particleDensity: 1, speed: 0.9, animationSpeed: 0.9, opacity: 0.85, size: [3, 6], movement: "fall", duration: 0, mobileDensity: 0.5, regionHeight: 0.90, fadeStart: 0.65, fadeEnd: 0.90, position: "top" },
  petals:    { enabled: true, count: 40, particleDensity: 1, speed: 0.8, animationSpeed: 0.8, opacity: 0.8, size: [3, 6], movement: "fall", duration: 0, mobileDensity: 0.5, regionHeight: 0.90, fadeStart: 0.65, fadeEnd: 0.90, position: "top" },
  sparkles:  { enabled: true, count: 45, particleDensity: 1, speed: 0.7, animationSpeed: 0.7, opacity: 0.8, size: [1, 2.6], movement: "drift", duration: 7, mobileDensity: 0.5, regionHeight: 0.90, fadeStart: 0.65, fadeEnd: 0.90, position: "top" },
  // Summer: subtle glow at the top edge only.
  sun:       { enabled: true, count: 24, particleDensity: 1, speed: 0.6, animationSpeed: 0.6, opacity: 0.7, size: [1.5, 3.5], movement: "drift", duration: 9, mobileDensity: 0.5, regionHeight: 0.45, fadeStart: 0.20, fadeEnd: 0.45, position: "top-edge" },
};
const COLORS: Record<EffectKind, string[]> = {
  snow: ["#ffffff", "#dbeafe"],
  fireworks: ["#39d5ff", "#8b5cf6", "#f6c453", "#ff6b9d"],
  lanterns: ["#f6c453", "#ffe9b0", "#8b5cf6"],
  festive: ["#f6c453", "#ffe9b0", "#d4af37", "#ffffff"], // Eid golden particles
  national: ["#39d5ff", "#ffffff", "#8b5cf6"],
  leaves: ["#f4932a", "#b45309", "#a16207"],
  petals: ["#fbcfe8", "#ffffff", "#bbf7d0"],
  sparkles: ["#39d5ff", "#8b5cf6", "#ffffff"],
  sun: ["#f6c453", "#ffe9b0", "#39d5ff"],
};
const LABELS: Record<EffectKind, string> = {
  snow: "Snowfall", fireworks: "Fireworks & confetti", lanterns: "Lanterns & crescent",
  festive: "Golden particles", national: "National colours", leaves: "Falling leaves",
  petals: "Floating petals", sparkles: "Sparkle", sun: "Sunlight particles",
};
const NATIONAL_COLORS: Record<string, string[]> = {
  PK: ["#01411c", "#ffffff", "#2e9e5b"],
  IN: ["#f4932a", "#ffffff", "#138808"],
  AE: ["#00732f", "#ffffff", "#ff0000", "#000000"],
  US: ["#b22234", "#ffffff", "#3c3b6e"],
  GB: ["#012169", "#ffffff", "#c8102e"],
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Apply admin effect_config overrides, clamped to safe ranges. */
export function withEffectConfig(spec: EffectSpec,
  overrides?: Record<string, number> | null): EffectSpec {
  if (!overrides) return spec;
  const c = { ...spec.config };
  if (Number.isFinite(overrides.count)) c.count = Math.round(clamp(overrides.count, 0, 220));
  if (Number.isFinite(overrides.speed)) c.speed = clamp(overrides.speed, 0.2, 3);
  if (Number.isFinite(overrides.opacity)) c.opacity = clamp(overrides.opacity, 0.1, 1);
  if (Number.isFinite(overrides.mobileDensity))
    c.mobileDensity = clamp(overrides.mobileDensity, 0.1, 1);
  if (Number.isFinite(overrides.particleDensity))
    c.particleDensity = clamp(overrides.particleDensity, 0, 2);
  if (Number.isFinite(overrides.animationSpeed)) {
    c.animationSpeed = clamp(overrides.animationSpeed, 0.2, 3); c.speed = c.animationSpeed;
  }
  if (Number.isFinite(overrides.enabled)) c.enabled = overrides.enabled !== 0;
  if (Number.isFinite(overrides.regionHeight))
    c.regionHeight = clamp(overrides.regionHeight, 0.05, 1);
  if (Number.isFinite(overrides.fadeStart))
    c.fadeStart = clamp(overrides.fadeStart, 0, c.regionHeight);
  if (Number.isFinite(overrides.fadeEnd))
    c.fadeEnd = clamp(overrides.fadeEnd, c.fadeStart, 1);
  c.fadeEnd = Math.max(c.fadeEnd, c.fadeStart);
  c.regionHeight = Math.max(c.regionHeight, c.fadeEnd);
  return { ...spec, config: c };
}
const spec = (kind: EffectKind, colors = COLORS[kind]): EffectSpec =>
  ({ kind, colors, label: LABELS[kind], config: CONFIGS[kind] });

export function effectForOccasion(o: Occasion): EffectSpec {
  // Admin-chosen effect wins over the automatic mapping.
  if (isEffectKind(o.effect)) {
    const colors = o.effect === "national"
      ? NATIONAL_COLORS[o.country_code.toUpperCase()] ?? COLORS.national
      : COLORS[o.effect];
    return withEffectConfig(spec(o.effect, colors), o.effect_config);
  }
  const id = o.id;
  const auto =
    /ramadan|diwali/.test(id) ? spec("lanterns", id.includes("diwali")
      ? ["#f6c453", "#ff9f43", "#ffe9b0"] : COLORS.lanterns)
    : /eid/.test(id) ? spec("festive") // elegant golden particles
    : /new-year|bonfire/.test(id) ? spec("fireworks")
    : /independence|national-day/.test(id) ? spec("national",
        NATIONAL_COLORS[o.country_code.toUpperCase()] ?? COLORS.national)
    : /christmas/.test(id) ? spec("snow", ["#ffffff", "#dbeafe", "#f6c453"])
    : /halloween|thanksgiving/.test(id) ? spec("leaves")
    : /easter/.test(id) ? spec("petals")
    : /holi/.test(id) ? spec("festive",
        ["#ff6b9d", "#39d5ff", "#f6c453", "#2e9e5b", "#8b5cf6"])
    : spec("sparkles");
  return withEffectConfig(auto, o.effect_config);
}

export function effectForSeason(season: Season): EffectSpec {
  switch (season) {
    case "winter": return spec("snow");
    case "spring": return spec("petals");
    case "summer": return spec("sun");
    case "autumn": return spec("leaves");
    case "tropical": return spec("sun", ["#2e9e5b", "#f6c453", "#39d5ff"]);
  }
}

export interface ActiveSeasonal {
  /** Null when effects are off (user toggle or admin global switch). */
  spec: EffectSpec | null;
  /** Null only when the admin global seasonal switch is off. */
  greeting: string | null;
  emoji: string;
  season: Season;
  occasionId: string | null;
}
/** The one automatic decision: live occasion beats season; greeting always
    follows the live experience; visuals additionally need both switches on.
    An occasion in its lead window does not activate early. */
export function resolveActiveSeasonal(opts: {
  countryCode?: string | null;
  date: Date;
  occasions?: Occasion[];
  /** Admin global seasonal system switch (default on). */
  globalEnabled?: boolean;
  /** User's single Special Effects toggle (default on). */
  specialEffects?: boolean;
}): ActiveSeasonal {
  const season = seasonFor(opts.countryCode, opts.date);
  const meta = SEASON_META[season];
  if (opts.globalEnabled === false)
    return { spec: null, greeting: null, emoji: meta.emoji, season, occasionId: null };
  const live = occasionsFor(opts.countryCode, opts.date, opts.occasions)
    .find((a) => a.active) ?? null;
  const full = live ? effectForOccasion(live.occasion) : effectForSeason(season);
  return {
    spec: opts.specialEffects === false || !full.config.enabled ? null : full,
    greeting: live ? live.occasion.greeting : meta.greeting,
    emoji: live?.occasion.emoji ?? meta.emoji,
    season,
    occasionId: live?.occasion.id ?? null,
  };
}

/** Special Effects preference: a saved account preference wins; otherwise
    the anonymous local preference is preserved; default ON. */
export function resolveSpecialEffectsPref(
  account: boolean | null | undefined, local: boolean | null | undefined): boolean {
  if (typeof account === "boolean") return account;
  if (typeof local === "boolean") return local;
  return true;
}
export const SPECIAL_EFFECTS_KEY = "astropages:special-effects";
export function readLocalSpecialEffects(): boolean | null {
  try {
    const v = localStorage.getItem(SPECIAL_EFFECTS_KEY);
    return v === "1" ? true : v === "0" ? false : null;
  } catch { return null; }
}
export function writeLocalSpecialEffects(on: boolean): void {
  try { localStorage.setItem(SPECIAL_EFFECTS_KEY, on ? "1" : "0"); } catch { /* ignore */ }
}

/** Particle count for a viewport width (reduced density on mobile). */
export function particleCount(config: EffectConfig, width: number, density = 1): number {
  if (!config.enabled) return 0;
  const base = width < 640 ? config.count * config.mobileDensity : config.count;
  return Math.max(0, Math.round(base * config.particleDensity * density));
}
/** Per-particle opacity from its hero-relative height: fully clear
    until fadeStart, smooth linear fade to invisible at fadeEnd, zero below
    the hero region — no visible boundary line. */
export function boundaryOpacity(yFraction: number, config: EffectConfig): number {
  if (yFraction <= config.fadeStart) return 1;
  if (yFraction >= config.fadeEnd) return 0;
  return 1 - (yFraction - config.fadeStart) / (config.fadeEnd - config.fadeStart);
}
/** Region height as a fraction of the hero container height. Same
    boundaries on mobile and desktop (only particle density differs). */
export function effectiveRegionHeight(config: EffectConfig, _width?: number): number {
  return config.regionHeight;
}
/** Animation runs only when visible, enabled, and motion is allowed. */
export function shouldAnimate(opts: {
  enabled: boolean; documentHidden: boolean; reducedMotion: boolean;
}): boolean {
  return opts.enabled && !opts.documentHidden && !opts.reducedMotion;
}
