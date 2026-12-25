import { describe, expect, it } from "vitest";
import { alternateType, revealDuration, staggerDelay, REVEAL_DURATIONS } from "./reveal";

describe("reveal config", () => {
  it("durations within spec ranges", () => {
    expect(REVEAL_DURATIONS.rise).toBeGreaterThanOrEqual(450);
    expect(REVEAL_DURATIONS.rise).toBeLessThanOrEqual(600);
    expect(REVEAL_DURATIONS.left).toBeGreaterThanOrEqual(500);
    expect(REVEAL_DURATIONS.left).toBeLessThanOrEqual(650);
    expect(REVEAL_DURATIONS.pop).toBeGreaterThanOrEqual(350);
    expect(REVEAL_DURATIONS.pop).toBeLessThanOrEqual(500);
  });
  it("stagger grows 100ms per item and caps", () => {
    expect(staggerDelay(0)).toBe(0);
    expect(staggerDelay(2)).toBe(200);
    expect(staggerDelay(50)).toBe(800);
    expect(staggerDelay(-1)).toBe(0);
  });
  it("alternates left/right", () => {
    expect([0, 1, 2, 3].map(alternateType)).toEqual(["left", "right", "left", "right"]);
  });
  it("duration override wins, invalid falls back", () => {
    expect(revealDuration("pop", 300)).toBe(300);
    expect(revealDuration("pop", 0)).toBe(REVEAL_DURATIONS.pop);
    expect(revealDuration("rise")).toBe(500);
  });
});
