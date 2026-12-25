import { describe, expect, it } from "vitest";
import {
  isValidVisitorId, nearestCountry, parseConsent, parseIpGeoHeaders,
  roundCoord, seasonalActivity, shapeLocationAnalytics, shouldRefresh,
  shouldShowConsent, shouldStoreLocation, validateLocationInput,
} from "./location";

const VID = "123e4567-e89b-12d3-a456-426614174000";

describe("visitor location validation", () => {
  it("accepts uuid visitor ids only", () => {
    expect(isValidVisitorId(VID)).toBe(true);
    expect(isValidVisitorId("not-a-uuid")).toBe(false);
    expect(isValidVisitorId(42)).toBe(false);
  });
  it("rounds GPS coords to 3 decimals (~100m)", () => {
    const r = validateLocationInput({ visitor_id: VID, method: "gps", latitude: 31.520369, longitude: 74.358749 });
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.value.latitude).toBe(31.52); expect(r.value.longitude).toBe(74.359); }
    expect(roundCoord(1.23456)).toBe(1.235);
  });
  it("rejects out-of-range / null-island / missing GPS coords", () => {
    for (const body of [
      { visitor_id: VID, method: "gps", latitude: 91, longitude: 0 },
      { visitor_id: VID, method: "gps", latitude: 0, longitude: 0 },
      { visitor_id: VID, method: "gps" },
      { visitor_id: VID, method: "gps", latitude: "31", longitude: 74 },
    ]) expect(validateLocationInput(body).ok).toBe(false);
  });
  it("IP submissions carry no client location fields", () => {
    const r = validateLocationInput({ visitor_id: VID, method: "ip", country_code: "US", latitude: 1, longitude: 2 });
    expect(r).toEqual({ ok: true, value: { visitor_id: VID, method: "ip" } });
  });
  it("rejects bad method / visitor id / body", () => {
    expect(validateLocationInput(null).ok).toBe(false);
    expect(validateLocationInput({ visitor_id: "x", method: "ip" }).ok).toBe(false);
    expect(validateLocationInput({ visitor_id: VID, method: "wifi" }).ok).toBe(false);
  });
});

describe("IP geo headers (server-side, Vercel only)", () => {
  const headers = (m: Record<string, string>) => (n: string) => m[n] ?? null;
  const full = {
    "x-vercel-ip-country": "PK", "x-vercel-ip-country-region": "PB",
    "x-vercel-ip-city": "Lahore%20City",
    "x-vercel-ip-latitude": "31.5497", "x-vercel-ip-longitude": "74.3436",
  };
  it("parses country/region/city/coords on Vercel", () => {
    expect(parseIpGeoHeaders(headers(full), true)).toEqual({
      country: "PK", region: "PB", city: "Lahore City", latitude: 31.55, longitude: 74.344,
    });
  });
  it("ignores spoofable headers off Vercel", () => {
    expect(parseIpGeoHeaders(headers(full), false).country).toBeNull();
  });
  it("drops invalid country and coords", () => {
    const g = parseIpGeoHeaders(headers({
      "x-vercel-ip-country": "XX", "x-vercel-ip-latitude": "999", "x-vercel-ip-longitude": "abc",
    }), true);
    expect(g).toEqual({ country: null, region: null, city: null, latitude: null, longitude: null });
  });
});

describe("offline GPS country naming", () => {
  it("names major countries by nearest centroid", () => {
    expect(nearestCountry(31.52, 74.36)).toBe("PK");   // Lahore
    expect(nearestCountry(51.5, -0.12)).toBe("GB");    // London
    expect(nearestCountry(-33.87, 151.21)).toBe("AU"); // Sydney
    expect(nearestCountry(40.71, -74.0)).toBe("US");   // New York
  });
  it("returns null mid-ocean / invalid", () => {
    expect(nearestCountry(0, -150)).toBeNull();
    expect(nearestCountry(999, 0)).toBeNull();
  });
});

describe("consent + refresh + gps>ip priority", () => {
  it("consent card shows only with no stored choice", () => {
    expect(shouldShowConsent(parseConsent(null))).toBe(true);
    expect(shouldShowConsent(parseConsent('{"choice":"dismissed","at":"2026-01-01"}'))).toBe(false);
    expect(shouldShowConsent(parseConsent('{"choice":"gps"}'))).toBe(false);
    expect(parseConsent("garbage")).toBeNull();
    expect(parseConsent('{"choice":"maybe"}')).toBeNull();
  });
  it("refresh at most daily, or on country change", () => {
    const now = new Date("2026-12-25T12:00:00Z");
    expect(shouldRefresh(null, now)).toBe(true);
    expect(shouldRefresh({ at: "2026-12-25T00:00:00Z", country: "PK" }, now)).toBe(false);
    expect(shouldRefresh({ at: "2026-12-24T00:00:00Z", country: "PK" }, now)).toBe(true);
    expect(shouldRefresh({ at: "2026-12-25T11:00:00Z", country: "PK" }, now, "AE")).toBe(true);
  });
  it("IP never overwrites fresh GPS; GPS always stores", () => {
    const now = new Date("2026-12-25T12:00:00Z");
    const gps = { detection_method: "gps" as const, updated_at: "2026-12-20T00:00:00Z" };
    const oldGps = { detection_method: "gps" as const, updated_at: "2026-10-01T00:00:00Z" };
    const ip = { detection_method: "ip" as const, updated_at: "2026-12-25T00:00:00Z" };
    expect(shouldStoreLocation(null, "ip", now)).toBe(true);
    expect(shouldStoreLocation(gps, "ip", now)).toBe(false);
    expect(shouldStoreLocation(oldGps, "ip", now)).toBe(true);
    expect(shouldStoreLocation(ip, "gps", now)).toBe(true);
    expect(shouldStoreLocation(ip, "ip", now)).toBe(true);
  });
});

describe("admin aggregate shaping", () => {
  it("shapes RPC payload defensively", () => {
    const a = shapeLocationAnalytics({
      total: 3, by_country: [{ country_code: "PK", country_name: "Pakistan", visitors: 3 }],
      by_method: { gps: 1, ip: 2 },
    });
    expect(a.total).toBe(3);
    expect(a.by_method).toEqual({ gps: 1, ip: 2 });
    expect(a.by_city).toEqual([]);
    expect(shapeLocationAnalytics(null).total).toBe(0);
  });
  it("seasonal activity is hemisphere-aware", () => {
    const dec = new Date(2026, 11, 25);
    const rows = seasonalActivity([
      { country_code: "AU", country_name: "Australia", visitors: 2 },
      { country_code: "PK", country_name: "Pakistan", visitors: 5 },
      { country_code: "XX", country_name: "Nowhere", visitors: 9 },
    ], dec);
    expect(rows.map((r) => r.country_code)).toEqual(["PK", "AU"]); // invalid dropped, sorted
    expect(rows[0].season.toLowerCase()).toContain("winter");
    expect(rows[1].season.toLowerCase()).toContain("summer");
  });
});
