export const TUTORIAL_KEY="astropages:theme-tutorial-done";
export type TutorialStep="logo"|"choose"|"done";
export function initialStep(done:boolean):TutorialStep{return done?"done":"logo"}
export function nextStep(step:TutorialStep,event:"logo-tap"|"select"|"dismiss"):TutorialStep{
 if(event==="dismiss"||event==="select")return "done";
 if(step==="logo"&&event==="logo-tap")return "choose";
 return step;
}
/** Long scroll range so the brand-name glide is clearly visible. */
export const BRAND_SCROLL_RANGE=420;
export function scrollProgress(y:number){return Math.min(1,Math.max(0,y/BRAND_SCROLL_RANGE))}
/** Per-frame easing factor: displayed progress chases the scroll target,
 *  so the text glides smoothly behind the scroll and settles into place. */
export const BRAND_LERP=0.09;
export function lerpProgress(current:number,target:number,factor=BRAND_LERP){
 const next=current+(target-current)*factor;
 return Math.abs(target-next)<0.001?target:next;
}
/** Brand text is RENDERED at large hero size (34px mobile / 40px desktop)
 *  and scaled DOWN to navbar size (17/18px). Scaling up a small raster
 *  (old approach) looked blurry on desktop; downscaling stays sharp. */
export function brandEndScale(viewportW:number){return viewportW<640?17/34:18/40}
export interface BrandGeom{startX:number;startY:number;endX:number;endY:number;endScale:number}
/** Brand TEXT only: starts centered in hero (startX/startY are viewport
 *  coords at scroll 0), ends beside the stationary navbar icon. Position
 *  is driven purely by (smoothed) progress so the text stays on screen
 *  gliding between the two spots instead of being carried off by scroll. */
export function brandTextTransform(p:number,g:BrandGeom){
 const e=p*p*(3-2*p); // smoothstep
 const x=g.startX+(g.endX-g.startX)*e;
 const y=g.startY+(g.endY-g.startY)*e;
 const s=1+(g.endScale-1)*e; // 1 (sharp hero size) -> navbar scale
 return `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${s.toFixed(3)})`;
}
export function centeredStartX(viewportW:number,textW:number,scale:number){
 return Math.max(8,viewportW/2-(textW*scale)/2);
}
