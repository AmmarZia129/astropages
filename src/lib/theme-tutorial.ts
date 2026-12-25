export const TUTORIAL_KEY="astropages:theme-tutorial-done";
export type TutorialStep="logo"|"choose"|"done";
export function initialStep(done:boolean):TutorialStep{return done?"done":"logo"}
export function nextStep(step:TutorialStep,event:"logo-tap"|"select"|"dismiss"):TutorialStep{
 if(event==="dismiss"||event==="select")return "done";
 if(step==="logo"&&event==="logo-tap")return "choose";
 return step;
}
export function scrollProgress(y:number){return Math.min(1,Math.max(0,y/80))}
export function brandingTransform(p:number,reduced=false){
 if(reduced)return "none";
 const y=(1-p)*10, s=1.14-p*0.14;
 return `translateY(${y.toFixed(2)}px) scale(${s.toFixed(3)})`;
}
