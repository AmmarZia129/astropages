import {describe,it,expect} from "vitest";
import {initialStep,nextStep,scrollProgress,lerpProgress,BRAND_SCROLL_RANGE,brandTextTransform,centeredStartX,brandEndScale} from "./theme-tutorial";
describe("theme tutorial",()=>{
 it("starts at logo, advances, completes",()=>{
  expect(initialStep(false)).toBe("logo");expect(initialStep(true)).toBe("done");
  expect(nextStep("logo","logo-tap")).toBe("choose");
  expect(nextStep("choose","select")).toBe("done");
  expect(nextStep("logo","dismiss")).toBe("done");
 });
 it("scroll progress clamps over a long 420px range",()=>{
  expect(BRAND_SCROLL_RANGE).toBe(420);
  expect(scrollProgress(-5)).toBe(0);expect(scrollProgress(210)).toBe(.5);
  expect(scrollProgress(420)).toBe(1);expect(scrollProgress(900)).toBe(1);
  // still mid-animation where the old 160px range had already finished
  expect(scrollProgress(160)).toBeLessThan(.4);
 });
 it("lerp glides toward target and settles exactly",()=>{
  let p=0;const seen:number[]=[];
  for(let i=0;i<200&&p!==1;i++){p=lerpProgress(p,1);seen.push(p)}
  expect(p).toBe(1);
  expect(seen.length).toBeGreaterThan(30); // visibly gradual, not a snap
  expect(seen[0]).toBeGreaterThan(0);expect(seen[0]).toBeLessThan(.2);
  // reverse direction settles too
  let q=1;for(let i=0;i<200&&q!==0;i++)q=lerpProgress(q,0);
  expect(q).toBe(0);
 });
 it("brand text: centered hero start -> navbar end, icon untouched",()=>{
  const g={startX:70,startY:150,endX:56,endY:20,endScale:.5};
  // rendered at large hero size: scale 1 at start (sharp), down to navbar
  expect(brandTextTransform(0,g)).toContain("translate(70.00px,150.00px) scale(1.000)");
  expect(brandTextTransform(1,g)).toContain("translate(56.00px,20.00px) scale(0.500)");
  // midway is between start and end on both axes, never overshoots
  const mid=brandTextTransform(.5,g);
  expect(mid).toContain("translate(63.00px,85.00px) scale(0.750)");
 });
 it("centered start fits 360px",()=>{
  const x=centeredStartX(360,220,1); // large-render width, no upscale
  expect(x).toBe(70);expect(x+220).toBeLessThanOrEqual(360);
  expect(brandEndScale(390)).toBe(.5); // 34px hero -> 17px navbar
  expect(brandEndScale(1440)).toBe(.45); // 40px hero -> 18px navbar
 });
});
