export const TUTORIAL_KEY="astropages:theme-tutorial-done";
export type TutorialStep="logo"|"choose"|"done";
export function initialStep(done:boolean):TutorialStep{return done?"done":"logo"}
export function nextStep(step:TutorialStep,event:"logo-tap"|"select"|"dismiss"):TutorialStep{
 if(event==="dismiss"||event==="select")return "done";
 if(step==="logo"&&event==="logo-tap")return "choose";
 return step;
}
export function scrollProgress(y:number){return Math.min(1,Math.max(0,y/120))}
export const BRAND_START_SCALE=1.12;
export function brandingTransform(p:number,centerOffset=0,reduced=false){
 const x=centerOffset*(1-p), y=(1-p)*6, s=BRAND_START_SCALE-p*(BRAND_START_SCALE-1);
 return `translateX(${x.toFixed(2)}px) translateY(${y.toFixed(2)}px) scale(${s.toFixed(3)})`;
}
/** Offset that centers the lockup in the navbar, capped so it never
 *  overlaps the actions (Dashboard) or visible nav links. */
export function centerOffset(parentW:number,left:number,width:number,limitRight:number){
 const scaled=width*BRAND_START_SCALE;
 const centered=parentW/2-scaled/2-left;
 const max=Math.max(0,limitRight-8-(left+scaled));
 return Math.max(0,Math.min(centered,max));
}
