export const TUTORIAL_KEY="astropages:theme-tutorial-done";
export type TutorialStep="logo"|"choose"|"done";
export function initialStep(done:boolean):TutorialStep{return done?"done":"logo"}
export function nextStep(step:TutorialStep,event:"logo-tap"|"select"|"dismiss"):TutorialStep{
 if(event==="dismiss"||event==="select")return "done";
 if(step==="logo"&&event==="logo-tap")return "choose";
 return step;
}
export function scrollProgress(y:number){return Math.min(1,Math.max(0,y/160))}
export interface BrandGeom{startX:number;startY:number;endX:number;endY:number;startScale:number}
/** Brand TEXT only: starts centered in hero (startX/startY are viewport
 *  coords at scroll 0), ends beside the stationary navbar icon. */
export function brandTextTransform(p:number,g:BrandGeom,scrollY=0){
 const e=p*p*(3-2*p); // smoothstep
 const x=g.startX+(g.endX-g.startX)*e;
 const y=(g.startY-scrollY)*(1-e)+g.endY*e;
 const s=g.startScale+(1-g.startScale)*e;
 return `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${s.toFixed(3)})`;
}
export function centeredStartX(viewportW:number,textW:number,scale:number){
 return Math.max(8,viewportW/2-(textW*scale)/2);
}
