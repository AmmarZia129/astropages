/* Seasonal Experience Engine: hemisphere-aware seasons + a centralized
   regional calendar. Built-in occasions live here; admins can override or
   add occasions in the regional_occasions table (merged by id). Lunar /
   movable dates are approximate published estimates, configurable per year
   and correctable by admins — never inferred from a user's beliefs, and
   every occasion can be switched off by the user. */
import { countryByCode, hemisphereOf } from "./countries";

export type Season = "winter" | "spring" | "summer" | "autumn" | "tropical";
export interface Occasion {
  id: string;               // stable slug, e.g. "pk-independence"
  country_code: string;     // ISO alpha-2, or "*" for everywhere
  name: string;
  kind: "fixed" | "range" | "lunar" | "computed";
  month?: number; day?: number;           // fixed / range start (1-12)
  end_month?: number; end_day?: number;   // range end
  computed?: "easter" | "thanksgiving";   // computed kind
  lead_days?: number;       // banner appears this many days before the day
  dates?: Record<string, { start: string; end: string }>; // lunar: year -> ISO range
  greeting: string;
  emoji: string;
  enabled: boolean;
  approximate?: boolean;
}

const RAMADAN: Record<string, { start: string; end: string }> = {
  "2025": { start: "2025-03-01", end: "2025-03-29" },
  "2026": { start: "2026-02-18", end: "2026-03-19" },
  "2027": { start: "2027-02-08", end: "2027-03-09" },
  "2028": { start: "2028-01-28", end: "2028-02-26" },
};
const EID_FITR: Record<string, { start: string; end: string }> = {
  "2025": { start: "2025-03-30", end: "2025-04-01" },
  "2026": { start: "2026-03-20", end: "2026-03-22" },
  "2027": { start: "2027-03-10", end: "2027-03-12" },
  "2028": { start: "2028-02-27", end: "2028-02-29" },
};
const EID_ADHA: Record<string, { start: string; end: string }> = {
  "2025": { start: "2025-06-06", end: "2025-06-09" },
  "2026": { start: "2026-05-26", end: "2026-05-29" },
  "2027": { start: "2027-05-16", end: "2027-05-19" },
  "2028": { start: "2028-05-05", end: "2028-05-08" },
};
const lunar = (id: string, cc: string, name: string, dates: typeof RAMADAN,
  greeting: string, emoji: string): Occasion => ({
  id, country_code: cc, name, kind: "lunar", dates, greeting, emoji,
  enabled: true, approximate: true, lead_days: 3,
});

export const BUILTIN_OCCASIONS: Occasion[] = [
  { id: "global-new-year", country_code: "*", name: "New Year", kind: "fixed", month: 1, day: 1, lead_days: 3, greeting: "Happy New Year!", emoji: "🎆", enabled: true },
  // Pakistan
  lunar("pk-ramadan", "PK", "Ramadan", RAMADAN, "Ramadan Mubarak", "🌙"),
  lunar("pk-eid-fitr", "PK", "Eid al-Fitr", EID_FITR, "Eid Mubarak!", "🌙"),
  lunar("pk-eid-adha", "PK", "Eid al-Adha", EID_ADHA, "Eid Mubarak!", "🌙"),
  { id: "pk-independence", country_code: "PK", name: "Pakistan Independence Day", kind: "fixed", month: 8, day: 14, lead_days: 7, greeting: "Happy Independence Day, Pakistan!", emoji: "🇵🇰", enabled: true },
  // United States
  { id: "us-independence", country_code: "US", name: "Independence Day", kind: "fixed", month: 7, day: 4, lead_days: 5, greeting: "Happy Fourth of July!", emoji: "🎆", enabled: true },
  { id: "us-halloween", country_code: "US", name: "Halloween", kind: "fixed", month: 10, day: 31, lead_days: 6, greeting: "Happy Halloween!", emoji: "🎃", enabled: true },
  { id: "us-thanksgiving", country_code: "US", name: "Thanksgiving", kind: "computed", computed: "thanksgiving", lead_days: 5, greeting: "Happy Thanksgiving!", emoji: "🦃", enabled: true },
  { id: "us-christmas", country_code: "US", name: "Christmas", kind: "range", month: 12, day: 1, end_month: 12, end_day: 25, greeting: "Merry Christmas!", emoji: "🎄", enabled: true },
  // United Kingdom
  { id: "gb-easter", country_code: "GB", name: "Easter", kind: "computed", computed: "easter", lead_days: 5, greeting: "Happy Easter!", emoji: "🐣", enabled: true },
  { id: "gb-bonfire", country_code: "GB", name: "Bonfire Night", kind: "fixed", month: 11, day: 5, lead_days: 4, greeting: "Happy Bonfire Night!", emoji: "🎇", enabled: true },
  { id: "gb-christmas", country_code: "GB", name: "Christmas", kind: "range", month: 12, day: 1, end_month: 12, end_day: 25, greeting: "Merry Christmas!", emoji: "🎄", enabled: true },
  // India
  lunar("in-holi", "IN", "Holi", {
    "2025": { start: "2025-03-14", end: "2025-03-14" },
    "2026": { start: "2026-03-04", end: "2026-03-04" },
    "2027": { start: "2027-03-22", end: "2027-03-22" },
    "2028": { start: "2028-03-11", end: "2028-03-11" },
  }, "Happy Holi!", "🎨"),
  lunar("in-diwali", "IN", "Diwali", {
    "2025": { start: "2025-10-20", end: "2025-10-21" },
    "2026": { start: "2026-11-08", end: "2026-11-09" },
    "2027": { start: "2027-10-28", end: "2027-10-29" },
    "2028": { start: "2028-10-17", end: "2028-10-18" },
  }, "Happy Diwali!", "🪔"),
  { id: "in-independence", country_code: "IN", name: "India Independence Day", kind: "fixed", month: 8, day: 15, lead_days: 7, greeting: "Happy Independence Day, India!", emoji: "🇮🇳", enabled: true },
  // United Arab Emirates
  lunar("ae-ramadan", "AE", "Ramadan", RAMADAN, "Ramadan Mubarak", "🌙"),
  lunar("ae-eid-fitr", "AE", "Eid al-Fitr", EID_FITR, "Eid Mubarak!", "🌙"),
  lunar("ae-eid-adha", "AE", "Eid al-Adha", EID_ADHA, "Eid Mubarak!", "🌙"),
  { id: "ae-national-day", country_code: "AE", name: "UAE National Day", kind: "fixed", month: 12, day: 2, lead_days: 5, greeting: "Happy UAE National Day!", emoji: "🇦🇪", enabled: true },
];

/* Merge admin DB rows over built-ins (same id = override, new id = addition). */
export function mergeOccasions(overrides: Partial<Occasion>[] | null | undefined): Occasion[] {
  const map = new Map(BUILTIN_OCCASIONS.map((o) => [o.id, { ...o }]));
  for (const r of overrides ?? []) {
    if (!r.id) continue;
    const base = map.get(r.id);
    map.set(r.id, { ...(base ?? {
      id: r.id, country_code: "*", name: r.id, kind: "fixed" as const,
      greeting: "", emoji: "✨", enabled: true,
    }), ...Object.fromEntries(Object.entries(r).filter(([, v]) => v !== null && v !== undefined)) } as Occasion);
  }
  return [...map.values()];
}

export function seasonFor(countryCode: string | null | undefined, date: Date): Season {
  const hemi = hemisphereOf(countryCode);
  if (hemi === "tropical") return "tropical";
  const m = date.getMonth() + 1;
  const north: Season = m === 12 || m <= 2 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "autumn";
  if (hemi === "north") return north;
  return north === "winter" ? "summer" : north === "summer" ? "winter"
    : north === "spring" ? "autumn" : "spring";
}
export const SEASON_META: Record<Season, { label: string; emoji: string; greeting: string }> = {
  winter: { label: "Winter", emoji: "❄️", greeting: "Stay warm this winter" },
  spring: { label: "Spring", emoji: "🌸", greeting: "Happy spring" },
  summer: { label: "Summer", emoji: "☀️", greeting: "Enjoy the summer" },
  autumn: { label: "Autumn", emoji: "🍂", greeting: "Happy autumn" },
  tropical: { label: "Tropical season", emoji: "🌴", greeting: "Warm greetings" },
};

/* Gregorian computus (Anonymous Gregorian algorithm). */
export function easterSunday(year: number): Date {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}
export function thanksgivingDay(year: number): Date {
  const first = new Date(year, 10, 1);
  const offset = (4 - first.getDay() + 7) % 7; // first Thursday
  return new Date(year, 10, 1 + offset + 21);  // fourth Thursday
}

const dayMs = 864e5;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const parseIso = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };

/* Active window [start, end] for an occasion in a given year, or null. */
export function occasionWindow(o: Occasion, year: number): { start: Date; end: Date } | null {
  if (o.kind === "lunar") {
    const r = o.dates?.[String(year)];
    return r ? { start: parseIso(r.start), end: parseIso(r.end) } : null;
  }
  if (o.kind === "computed") {
    const day = o.computed === "easter" ? easterSunday(year) : thanksgivingDay(year);
    // Easter window: Good Friday through Easter Monday.
    return o.computed === "easter"
      ? { start: new Date(day.getTime() - 2 * dayMs), end: new Date(day.getTime() + dayMs) }
      : { start: day, end: day };
  }
  if (!o.month || !o.day) return null;
  const start = new Date(year, o.month - 1, o.day);
  let end = o.kind === "range" && o.end_month && o.end_day
    ? new Date(year, o.end_month - 1, o.end_day) : start;
  if (end < start) end = new Date(year + 1, (o.end_month ?? 1) - 1, o.end_day ?? 1); // crosses new year
  return { start, end };
}

export interface ActiveOccasion { occasion: Occasion; startsInDays: number; active: boolean }
export function occasionsFor(countryCode: string | null | undefined, date: Date,
  occasions: Occasion[] = BUILTIN_OCCASIONS, disabledIds: string[] = []): ActiveOccasion[] {
  const cc = (countryCode ?? "").toUpperCase();
  const today = startOfDay(date).getTime();
  const out: ActiveOccasion[] = [];
  for (const o of occasions) {
    if (!o.enabled || disabledIds.includes(o.id)) continue;
    if (o.country_code !== "*" && o.country_code.toUpperCase() !== cc) continue;
    for (const year of [date.getFullYear() - 1, date.getFullYear(), date.getFullYear() + 1]) {
      const w = occasionWindow(o, year);
      if (!w) continue;
      const lead = (o.lead_days ?? 0) * dayMs;
      if (today >= w.start.getTime() - lead && today <= w.end.getTime()) {
        out.push({ occasion: o, startsInDays: Math.round((w.start.getTime() - today) / dayMs),
          active: today >= w.start.getTime() });
        break;
      }
    }
  }
  // Live occasions first, then soonest; country-specific before global.
  return out.sort((a, b) =>
    Number(b.active) - Number(a.active)
    || Number(b.occasion.country_code !== "*") - Number(a.occasion.country_code !== "*")
    || a.startsInDays - b.startsInDays);
}
export function nextOccasion(countryCode: string | null | undefined, date: Date,
  occasions: Occasion[] = BUILTIN_OCCASIONS, disabledIds: string[] = []):
  { occasion: Occasion; startsInDays: number } | null {
  const cc = (countryCode ?? "").toUpperCase();
  const today = startOfDay(date).getTime();
  let best: { occasion: Occasion; startsInDays: number } | null = null;
  for (const o of occasions) {
    if (!o.enabled || disabledIds.includes(o.id)) continue;
    if (o.country_code !== "*" && o.country_code.toUpperCase() !== cc) continue;
    for (const year of [date.getFullYear(), date.getFullYear() + 1]) {
      const w = occasionWindow(o, year);
      if (!w || w.start.getTime() <= today) continue;
      const days = Math.round((w.start.getTime() - today) / dayMs);
      if (!best || days < best.startsInDays) best = { occasion: o, startsInDays: days };
      break;
    }
  }
  return best;
}

export interface SeasonalExperience {
  country: { code: string; name: string } | null;
  season: Season; seasonLabel: string; emoji: string;
  greeting: string; occasion: ActiveOccasion | null;
}
export function seasonalExperience(countryCode: string | null | undefined, date: Date,
  occasions: Occasion[] = BUILTIN_OCCASIONS, disabledIds: string[] = []): SeasonalExperience {
  const season = seasonFor(countryCode, date);
  const meta = SEASON_META[season];
  const [top] = occasionsFor(countryCode, date, occasions, disabledIds);
  const country = countryByCode(countryCode);
  return {
    country, season, seasonLabel: meta.label,
    emoji: top?.occasion.emoji ?? meta.emoji,
    greeting: top ? top.occasion.greeting : meta.greeting,
    occasion: top ?? null,
  };
}

/* Local calendar date in an IANA timezone (DST-safe via Intl parts).
   Falls back to the runtime's local date for an invalid zone. */
export function localDateInTimezone(timeZone: string | null | undefined, now = new Date()): Date {
  if (!timeZone) return now;
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    }).formatToParts(now);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
    return new Date(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  } catch { return now; }
}
export const browserTimezone = (): string => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; }
};
export function isValidTimezone(tz: string): boolean {
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; }
}
export function timezoneOptions(): string[] {
  try {
    const all = (Intl as any).supportedValuesOf?.("timeZone") as string[] | undefined;
    if (all?.length) return all;
  } catch { /* fall through */ }
  return ["UTC", "Asia/Karachi", "Asia/Dubai", "Asia/Kolkata", "Europe/London",
    "Europe/Berlin", "America/New_York", "America/Chicago", "America/Denver",
    "America/Los_Angeles", "Australia/Sydney", "Pacific/Auckland"];
}

/* ---- Seasonal Experience Dashboard helpers ---- */

/** Human-readable timezone, e.g. "Pakistan Time (UTC+5)" — no raw IANA id. */
export function humanTimezone(timeZone: string | null | undefined, date = new Date()): string {
  const tz = timeZone || browserTimezone();
  try {
    const parts = new Intl.DateTimeFormat("en", {
      timeZone: tz, timeZoneName: "long",
    }).formatToParts(date);
    let name = parts.find((p) => p.type === "timeZoneName")?.value ?? tz;
    name = name.replace(/ (Standard|Daylight) Time$/, " Time");
    const off = new Intl.DateTimeFormat("en", {
      timeZone: tz, timeZoneName: "shortOffset",
    }).formatToParts(date).find((p) => p.type === "timeZoneName")?.value ?? "";
    const utc = off.replace("GMT", "UTC");
    return utc && utc !== "UTC" ? `${name} (${utc})` : name;
  } catch { return tz; }
}

/** Start/end of the season containing `date` for this country. */
export function seasonWindow(countryCode: string | null | undefined, date: Date):
  { season: Season; start: Date; end: Date } {
  const season = seasonFor(countryCode, date);
  const y = date.getFullYear(), m = date.getMonth(); // 0-based
  if (season === "tropical") return { season, start: new Date(y, 0, 1), end: new Date(y, 11, 31) };
  // Meteorological seasons start Mar/Jun/Sep/Dec (north); flipped south.
  // Meteorological season containing this month starts Mar/Jun/Sep/Dec.
  const startMonth = m === 11 || m < 2 ? 11 : m < 5 ? 2 : m < 8 ? 5 : 8;
  const startYear = m < 2 ? y - 1 : y;
  const start = new Date(startYear, startMonth, 1);
  const end = new Date(startYear, startMonth + 3, 0);
  return { season, start, end };
}

const DESCRIPTIONS: [RegExp, string][] = [
  [/ramadan/, "A month of fasting, reflection and community. Lantern and crescent decorations with a Ramadan greeting."],
  [/eid/, "Festive celebration marking the end of a holy period, with joyful decorations and an Eid greeting."],
  [/new-year/, "Ring in the new year with fireworks, confetti and a Happy New Year greeting."],
  [/independence|national-day/, "National celebration with flag colours, festive effects and a patriotic greeting."],
  [/christmas/, "Festive winter celebration with snow, warm lights and a Merry Christmas greeting."],
  [/halloween/, "Spooky autumn fun with pumpkins and a Halloween greeting."],
  [/thanksgiving/, "A harvest-season day of gratitude with autumn decorations."],
  [/easter/, "Spring celebration with pastel colours and an Easter greeting."],
  [/bonfire/, "Bonfire Night fireworks and autumn sparkle."],
  [/holi/, "Festival of colours with bright, joyful effects."],
  [/diwali/, "Festival of lights with warm lamps and sparkle."],
];
export function occasionDescription(o: Occasion): string {
  for (const [re, text] of DESCRIPTIONS) if (re.test(o.id)) return text;
  return `Seasonal celebration with decorations and the greeting “${o.greeting}”.`;
}

export interface CalendarEntry {
  occasion: Occasion;
  start: Date; end: Date;
  state: "active" | "upcoming";
  /** Days until it starts (0 while active). */
  daysRemaining: number;
  /** Days left including today while active, else null. */
  daysLeft: number | null;
  userEnabled: boolean;
  description: string;
}
/** Full dynamic calendar for a country: active first, then upcoming by
    start date. Computed from the occasion calendar + local date — nothing
    hardcoded per country. Disabled-by-user entries are included flagged,
    so the UI can show status; filter on userEnabled for the timeline. */
export function calendarEntries(countryCode: string | null | undefined, date: Date,
  occasions: Occasion[] = BUILTIN_OCCASIONS, disabledIds: string[] = []): CalendarEntry[] {
  const cc = (countryCode ?? "").toUpperCase();
  const today = startOfDay(date).getTime();
  const out: CalendarEntry[] = [];
  for (const o of occasions) {
    if (!o.enabled) continue;
    if (o.country_code !== "*" && o.country_code.toUpperCase() !== cc) continue;
    // Next window that hasn't ended yet (this year or next).
    let found: { start: Date; end: Date } | null = null;
    for (const year of [date.getFullYear() - 1, date.getFullYear(), date.getFullYear() + 1]) {
      const w = occasionWindow(o, year);
      if (w && w.end.getTime() >= today) { found = w; break; }
    }
    if (!found) continue;
    const active = today >= found.start.getTime();
    out.push({
      occasion: o, start: found.start, end: found.end,
      state: active ? "active" : "upcoming",
      daysRemaining: active ? 0 : Math.round((found.start.getTime() - today) / dayMs),
      daysLeft: active ? Math.round((found.end.getTime() - today) / dayMs) + 1 : null,
      userEnabled: !disabledIds.includes(o.id),
      description: occasionDescription(o),
    });
  }
  return out.sort((a, b) =>
    Number(b.state === "active") - Number(a.state === "active")
    || a.start.getTime() - b.start.getTime());
}

export const formatDateRange = (start: Date, end: Date): string => {
  const f = (d: Date) => d.toLocaleDateString(undefined,
    { day: "numeric", month: "short", year: "numeric" });
  return start.getTime() === end.getTime() ? f(start) : `${f(start)} – ${f(end)}`;
};
