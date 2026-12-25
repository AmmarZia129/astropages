import { describe, expect, it } from "vitest";
import {
  COUNTRIES, countryByCode, flagEmoji, hemisphereOf, isValidCountryCode,
  parseDetectedCountry, resolveCountryPreference, searchCountries,
} from "./countries";
import {
  easterSunday, localDateInTimezone, mergeOccasions,
  occasionsFor, seasonFor, seasonalExperience, thanksgivingDay,
} from "./seasonal";

describe("country dataset", () => {
  it("covers the full ISO list with unique codes", () => {
    expect(COUNTRIES.length).toBeGreaterThan(240);
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(COUNTRIES.length);
    expect(countryByCode("PK")?.name).toBe("Pakistan");
    expect(countryByCode("us")?.name).toBe("United States");
    expect(countryByCode("GB")?.name).toBe("United Kingdom");
    expect(countryByCode("AE")?.name).toBe("United Arab Emirates");
    expect(isValidCountryCode("XX")).toBe(false);
    expect(isValidCountryCode("")).toBe(false);
  });
  it("searches by name and code, accent-insensitive", () => {
    expect(searchCountries("pakistan")[0].code).toBe("PK");
    expect(searchCountries("PK")[0].code).toBe("PK");
    expect(searchCountries("united").map((c) => c.code)).toContain("GB");
    expect(searchCountries("cote")[0].code).toBe("CI");
    expect(searchCountries("zzzz")).toEqual([]);
  });
  it("derives flag emoji from code", () => {
    expect(flagEmoji("PK")).toBe("🇵🇰");
    expect(flagEmoji("us")).toBe("🇺🇸");
    expect(flagEmoji(null)).toBe("🌐");
    expect(flagEmoji("P1")).toBe("🌐");
  });
});

describe("detection + preference priority", () => {
  it("validates geo header values against the dataset", () => {
    expect(parseDetectedCountry("PK")).toBe("PK");
    expect(parseDetectedCountry(" pk ")).toBe("PK");
    expect(parseDetectedCountry("XX")).toBeNull();
    expect(parseDetectedCountry("Pakistan")).toBeNull();
    expect(parseDetectedCountry(null)).toBeNull();
    expect(parseDetectedCountry("")).toBeNull();
  });
  it("saved preference always wins over detection and fallback", () => {
    expect(resolveCountryPreference({ saved: "PK", detected: "US", fallback: "GB" }))
      .toEqual({ code: "PK", source: "saved" });
    expect(resolveCountryPreference({ saved: null, detected: "US", fallback: "GB" }))
      .toEqual({ code: "US", source: "ip_detected" });
    expect(resolveCountryPreference({ saved: "XX", detected: null, fallback: "GB" }))
      .toEqual({ code: "GB", source: "fallback" });
    expect(resolveCountryPreference({})).toEqual({ code: null, source: null });
  });
});

describe("hemisphere-aware seasons", () => {
  const dec = new Date(2026, 11, 25), jun = new Date(2026, 5, 15);
  it("northern winter is southern summer", () => {
    expect(seasonFor("PK", dec)).toBe("winter");
    expect(seasonFor("US", dec)).toBe("winter");
    expect(seasonFor("AU", dec)).toBe("summer");
    expect(seasonFor("NZ", jun)).toBe("winter");
    expect(seasonFor("GB", jun)).toBe("summer");
    expect(hemisphereOf("AU")).toBe("south");
  });
  it("equatorial countries are tropical year-round", () => {
    expect(seasonFor("SG", dec)).toBe("tropical");
    expect(seasonFor("SG", jun)).toBe("tropical");
  });
});

describe("occasion date calculation", () => {
  it("computes Easter and Thanksgiving", () => {
    expect(easterSunday(2026).toDateString()).toBe(new Date(2026, 3, 5).toDateString());
    expect(easterSunday(2025).toDateString()).toBe(new Date(2025, 3, 20).toDateString());
    expect(thanksgivingDay(2026).toDateString()).toBe(new Date(2026, 10, 26).toDateString());
    expect(thanksgivingDay(2025).toDateString()).toBe(new Date(2025, 10, 27).toDateString());
  });
  it("fixed occasions activate with lead days (PK Aug 14)", () => {
    const on = occasionsFor("PK", new Date(2026, 7, 14));
    expect(on[0].occasion.id).toBe("pk-independence");
    expect(on[0].active).toBe(true);
    const soon = occasionsFor("PK", new Date(2026, 7, 10));
    expect(soon[0].occasion.id).toBe("pk-independence");
    expect(soon[0].startsInDays).toBe(4);
    expect(occasionsFor("PK", new Date(2026, 7, 20))
      .some((o) => o.occasion.id === "pk-independence")).toBe(false);
  });
  it("lunar occasions use configurable per-year dates (Ramadan/Eid, Diwali)", () => {
    const ramadan = occasionsFor("PK", new Date(2026, 1, 25));
    expect(ramadan[0].occasion.id).toBe("pk-ramadan");
    expect(ramadan[0].occasion.approximate).toBe(true);
    expect(occasionsFor("AE", new Date(2026, 2, 21))[0].occasion.id).toBe("ae-eid-fitr");
    expect(occasionsFor("IN", new Date(2026, 10, 8))[0].occasion.id).toBe("in-diwali");
  });
  it("range + computed occasions (US Christmas, Thanksgiving, GB Easter)", () => {
    expect(occasionsFor("US", new Date(2026, 11, 20))[0].occasion.id).toBe("us-christmas");
    expect(occasionsFor("US", new Date(2026, 10, 26))[0].occasion.id).toBe("us-thanksgiving");
    expect(occasionsFor("GB", new Date(2026, 3, 5))[0].occasion.id).toBe("gb-easter");
    expect(occasionsFor("GB", new Date(2026, 10, 5))[0].occasion.id).toBe("gb-bonfire");
  });
  it("admin-disabled occasions are hidden", () => {
    const merged = mergeOccasions([{ id: "pk-independence", enabled: false }]);
    expect(occasionsFor("PK", new Date(2026, 7, 14), merged)
      .some((o) => o.occasion.id === "pk-independence")).toBe(false);
  });
  it("admin overrides merge and new occasions are added", () => {
    const merged = mergeOccasions([
      { id: "pk-independence", greeting: "Jashn-e-Azadi Mubarak!" },
      { id: "pk-custom", country_code: "PK", name: "Custom Day", kind: "fixed",
        month: 3, day: 23, greeting: "Happy Pakistan Day!", emoji: "🇵🇰", enabled: true },
    ]);
    const exp = seasonalExperience("PK", new Date(2026, 7, 14), merged);
    expect(exp.greeting).toBe("Jashn-e-Azadi Mubarak!");
    expect(occasionsFor("PK", new Date(2026, 2, 23), merged)[0].occasion.id).toBe("pk-custom");
  });
  it("greeting falls back to season (southern summer in December)", () => {
    const exp = seasonalExperience("AU", new Date(2026, 11, 25));
    expect(exp.season).toBe("summer");
    expect(exp.greeting).toContain("summer");
  });
  it("lead-window occasions do not greet early", () => {
    // Dec 30: New Year is inside its lead window but not live yet.
    const exp = seasonalExperience("PK", new Date(2026, 11, 30));
    expect(exp.occasion?.occasion.id).toBe("global-new-year");
    expect(exp.occasion?.active).toBe(false);
    expect(exp.greeting).toBe("Stay warm this winter.");
  });
});

describe("timezone local dates", () => {
  it("resolves the calendar date in an IANA zone across DST", () => {
    // 2026-08-13 20:30 UTC is already Aug 14 in Karachi (UTC+5).
    const d = localDateInTimezone("Asia/Karachi", new Date("2026-08-13T20:30:00Z"));
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate()]).toEqual([2026, 8, 14]);
    // US DST spring-forward day still resolves to the right local date.
    const dst = localDateInTimezone("America/New_York", new Date("2026-03-08T12:00:00Z"));
    expect([dst.getMonth() + 1, dst.getDate()]).toEqual([3, 8]);
    expect(localDateInTimezone("Not/AZone", new Date(2026, 0, 2)).getDate()).toBe(2);
  });
});
