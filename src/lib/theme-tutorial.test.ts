import {describe,it,expect} from "vitest";
import {initialStep,nextStep,scrollProgress,brandingTransform,centerOffset} from "./theme-tutorial";
describe("theme tutorial",()=>{
 it("starts at logo, advances, completes",()=>{
  expect(initialStep(false)).toBe("logo");expect(initialStep(true)).toBe("done");
  expect(nextStep("logo","logo-tap")).toBe("choose");
  expect(nextStep("choose","select")).toBe("done");
  expect(nextStep("logo","dismiss")).toBe("done");
 });
 it("scroll progress clamps",()=>{expect(scrollProgress(-5)).toBe(0);expect(scrollProgress(60)).toBe(.5);expect(scrollProgress(120)).toBe(1);expect(scrollProgress(500)).toBe(1)});
 it("transform interpolates and respects reduced motion",()=>{
  expect(brandingTransform(0,80)).toContain("translateX(80.00px)");
  expect(brandingTransform(0,80)).toContain("scale(1.120)");
  expect(brandingTransform(1,80)).toContain("translateX(0.00px)");
  expect(brandingTransform(1,80)).toContain("scale(1.000)");
  // reduced motion: correct end positions, no intermediate animation handled by caller snapping progress
  expect(brandingTransform(0,80,true)).toContain("translateX(80.00px)");
 });
 it("center offset centers but never overlaps actions",()=>{
  expect(centerOffset(1200,20,160,1050)).toBeCloseTo(1200/2-160*1.12/2-20);
  const o=centerOffset(360,12,154,218);
  expect(12+o+154*1.12).toBeLessThanOrEqual(210);
  expect(o).toBeGreaterThan(0);
 });
});
