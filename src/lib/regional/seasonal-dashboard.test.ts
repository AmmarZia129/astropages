import { describe, expect, it } from "vitest";
import {
  calendarEntries, humanTimezone, occasionDescription, seasonWindow,
} from "./seasonal";
import {
  closePreview, effectForOccasion, effectForSeason, openPreview,
} from "./effects";
import { BUILTIN_OCCASIONS } from "./seasonal";

const dec25 = new Date(2026, 11, 25); // 25 Dec 2026 local

describe("seasonal calendar list (dynamic, PK example)", () => {
  const entries = calendarEntries("PK", dec25, BUILTIN_OCCASIONS, []);
  it("computes upcoming PK celebrations in date order", () => {
    const names = entries.map((e) => e.occasion.name);
    expect(names).toEqual([
      "New Year", "Ramadan", "Eid al-Fitr", "Eid al-Adha",
      "Pakistan Independence Day",
    ]);
    expect(entries.every((e) => e.state === "upcoming")).toBe(true);
  });
  it("days remaining + expected dates are computed", () => {
    const ny = entries[0];
    expect(ny.start).toEqual(new Date(2027, 0, 1));
    expect(ny.daysRemaining).toBe(7);
    const ramadan = entries[1];
    expect(ramadan.start).toEqual(new Date(2027, 1, 8));
    expect(ramadan.occasion.approximate).toBe(true);
    const aug = entries[4];
    expect(aug.start).toEqual(new Date(2027, 7, 14));
  });
  it("winter is the active season for PK in December", () => {
    const win = seasonWindow("PK", dec25);
    expect(win.season).toBe("winter");
    expect(win.start).toEqual(new Date(2026, 11, 1));
    expect(win.end).toEqual(new Date(2027, 1, 28));
    expect(seasonWindow("AU", dec25).season).toBe("summer");
  });
  it("active occasion reports days left; disabled flagged not hidden", () => {
    const during = calendarEntries("PK", new Date(2026, 1, 20), BUILTIN_OCCASIONS, ["pk-ramadan"]);
    const ramadan = during.find((e) => e.occasion.id === "pk-ramadan")!;
    expect(ramadan.state).toBe("active");
    expect(ramadan.daysRemaining).toBe(0);
    expect(ramadan.daysLeft).toBeGreaterThan(0);
    expect(ramadan.userEnabled).toBe(false);
    expect(during[0].occasion.id).toBe("pk-ramadan"); // active first
  });
  it("only relevant occasions per country", () => {
    const us = calendarEntries("US", dec25, BUILTIN_OCCASIONS, []).map((e) => e.occasion.id);
    expect(us).toContain("us-christmas");
    expect(us).not.toContain("pk-ramadan");
  });
});

describe("human timezone + descriptions", () => {
  it("Pakistan Time UTC+5, no raw IANA", () => {
    const label = humanTimezone("Asia/Karachi", dec25);
    expect(label).toContain("Pakistan");
    expect(label).toContain("UTC+5");
    expect(label).not.toContain("Asia/");
  });
  it("descriptions explain decorations", () => {
    const ramadan = BUILTIN_OCCASIONS.find((o) => o.id === "pk-ramadan")!;
    expect(occasionDescription(ramadan)).toMatch(/lantern/i);
  });
});

describe("effects mapping + preview state", () => {
  const byId = (id: string) => BUILTIN_OCCASIONS.find((o) => o.id === id)!;
  it("maps occasions/seasons to real effects", () => {
    expect(effectForOccasion(byId("pk-ramadan")).kind).toBe("lanterns");
    expect(effectForOccasion(byId("pk-eid-fitr")).kind).toBe("festive");
    expect(effectForOccasion(byId("global-new-year")).kind).toBe("fireworks");
    expect(effectForOccasion(byId("pk-independence")).kind).toBe("national");
    expect(effectForOccasion(byId("pk-independence")).colors).toContain("#01411c");
    expect(effectForSeason("winter").kind).toBe("snow");
  });
  it("preview open/close is pure state, no calendar mutation", () => {
    const before = calendarEntries("PK", dec25, BUILTIN_OCCASIONS, []);
    let s = openPreview(before[0]);
    expect(s.previewing?.occasion.id).toBe("global-new-year");
    s = closePreview();
    expect(s.previewing).toBeNull();
    expect(calendarEntries("PK", dec25, BUILTIN_OCCASIONS, [])).toEqual(before);
  });
});
