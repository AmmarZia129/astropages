import {describe,it,expect} from "vitest";
import {initialStep,nextStep,scrollProgress,brandTextTransform,centeredStartX} from "./theme-tutorial";
describe("theme tutorial",()=>{
 it("starts at logo, advances, completes",()=>{
  expect(initialStep(false)).toBe("logo");expect(initialStep(true)).toBe("done");
  expect(nextStep("logo","logo-tap")).toBe("choose");
  expect(nextStep("choose","select")).toBe("done");
  expect(nextStep("logo","dismiss")).toBe("done");
 });
 it("scroll progress clamps over 160px",()=>{expect(scrollProgress(-5)).toBe(0);expect(scrollProgress(80)).toBe(.5);expect(scrollProgress(160)).toBe(1);expect(scrollProgress(500)).toBe(1)});
 it("brand text: centered hero start -> navbar end, icon untouched",()=>{
  const g={startX:70,startY:150,endX:56,endY:20,startScale:2};
  expect(brandTextTransform(0,g,0)).toContain("translate(70.00px,150.00px) scale(2.000)");
  expect(brandTextTransform(1,g,160)).toContain("translate(56.00px,20.00px) scale(1.000)");
  // midway is between, never overshoots
  const mid=brandTextTransform(.5,g,80);
  expect(mid).toContain("scale(1.500)");
 });
 it("centered start fits 360px",()=>{
  const x=centeredStartX(360,110,2);
  expect(x).toBe(70);expect(x+220).toBeLessThanOrEqual(360);
 });
});
