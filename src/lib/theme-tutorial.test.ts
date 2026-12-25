import {describe,it,expect} from "vitest";
import {initialStep,nextStep,scrollProgress,brandingTransform} from "./theme-tutorial";
describe("theme tutorial",()=>{
 it("starts at logo, advances, completes",()=>{
  expect(initialStep(false)).toBe("logo");expect(initialStep(true)).toBe("done");
  expect(nextStep("logo","logo-tap")).toBe("choose");
  expect(nextStep("choose","select")).toBe("done");
  expect(nextStep("logo","dismiss")).toBe("done");
 });
 it("scroll progress clamps",()=>{expect(scrollProgress(-5)).toBe(0);expect(scrollProgress(40)).toBe(.5);expect(scrollProgress(500)).toBe(1)});
 it("transform interpolates and respects reduced motion",()=>{
  expect(brandingTransform(0)).toContain("translateY(10.00px)");
  expect(brandingTransform(1)).toContain("scale(1.000)");
  expect(brandingTransform(0,true)).toBe("none");
 });
});
