import type { Occasion, Season } from "./seasonal";

/* Which visual effect an experience uses. Pure mapping, unit-tested;
   rendering lives in components/regional/SeasonalEffects.tsx. */
export type EffectKind =
  | "snow" | "fireworks" | "lanterns" | "festive" | "national"
  | "leaves" | "petals" | "sparkles" | "sun";

export interface EffectSpec { kind: EffectKind; colors: string[]; label: string }

const NATIONAL_COLORS: Record<string, string[]> = {
  PK: ["#01411c", "#ffffff", "#2e9e5b"],
  IN: ["#f4932a", "#ffffff", "#138808"],
  AE: ["#00732f", "#ffffff", "#ff0000", "#000000"],
  US: ["#b22234", "#ffffff", "#3c3b6e"],
  GB: ["#012169", "#ffffff", "#c8102e"],
};

export function effectForOccasion(o: Occasion): EffectSpec {
  const id = o.id;
  if (/ramadan/.test(id))
    return { kind: "lanterns", colors: ["#f6c453", "#ffe9b0", "#8b5cf6"], label: "Lanterns & crescent" };
  if (/eid/.test(id))
    return { kind: "festive", colors: ["#f6c453", "#2e9e5b", "#ffffff", "#8b5cf6"], label: "Festive sparkle" };
  if (/new-year|bonfire/.test(id))
    return { kind: "fireworks", colors: ["#39d5ff", "#8b5cf6", "#f6c453", "#ff6b9d"], label: "Fireworks & confetti" };
  if (/independence|national-day/.test(id))
    return { kind: "national",
      colors: NATIONAL_COLORS[o.country_code.toUpperCase()] ?? ["#39d5ff", "#ffffff", "#8b5cf6"],
      label: "National colours" };
  if (/christmas/.test(id))
    return { kind: "snow", colors: ["#ffffff", "#dbeafe", "#f6c453"], label: "Snowfall & warm lights" };
  if (/halloween|thanksgiving/.test(id))
    return { kind: "leaves", colors: ["#f4932a", "#b45309", "#f6c453"], label: "Autumn leaves" };
  if (/easter/.test(id))
    return { kind: "petals", colors: ["#fbcfe8", "#bbf7d0", "#fef9c3"], label: "Spring petals" };
  if (/holi/.test(id))
    return { kind: "festive", colors: ["#ff6b9d", "#39d5ff", "#f6c453", "#2e9e5b", "#8b5cf6"], label: "Colour festival" };
  if (/diwali/.test(id))
    return { kind: "lanterns", colors: ["#f6c453", "#ff9f43", "#ffe9b0"], label: "Festival lights" };
  return { kind: "sparkles", colors: ["#39d5ff", "#8b5cf6", "#ffffff"], label: "Sparkle" };
}

export function effectForSeason(season: Season): EffectSpec {
  switch (season) {
    case "winter": return { kind: "snow", colors: ["#ffffff", "#dbeafe"], label: "Snowfall & frost" };
    case "spring": return { kind: "petals", colors: ["#fbcfe8", "#ffffff", "#bbf7d0"], label: "Spring petals" };
    case "summer": return { kind: "sun", colors: ["#f6c453", "#ffe9b0", "#39d5ff"], label: "Summer sunshine" };
    case "autumn": return { kind: "leaves", colors: ["#f4932a", "#b45309", "#a16207"], label: "Falling leaves" };
    case "tropical": return { kind: "sun", colors: ["#2e9e5b", "#f6c453", "#39d5ff"], label: "Tropical warmth" };
  }
}

/** Preview state: opening a preview never mutates calendar/preferences. */
export interface PreviewState<T> { previewing: T | null }
export const openPreview = <T,>(item: T): PreviewState<T> => ({ previewing: item });
export const closePreview = <T,>(): PreviewState<T> => ({ previewing: null });
