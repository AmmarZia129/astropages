"use client";
import React,{useEffect,useLayoutEffect,useRef,useState} from "react";
import Link from "next/link";
import {useTheme} from "next-themes";
import {Orbit,Sun,Moon,Monitor,Check,X} from "lucide-react";
import {useApp} from "@/lib/store";
import type {ThemePreference} from "@/types";
import {TUTORIAL_KEY,initialStep,nextStep,scrollProgress,lerpProgress,brandTextTransform,centeredStartX,brandEndScale,type TutorialStep,type BrandGeom} from "@/lib/theme-tutorial";

const OPTS:{id:ThemePreference;label:string;Icon:any}[]=[
 {id:"light",label:"Light theme",Icon:Sun},
 {id:"dark",label:"Dark theme",Icon:Moon},
 {id:"system",label:"System theme",Icon:Monitor},
];
/** Homepage branding per user clarification: square icon stays stationary
 *  top-left in navbar (tap = theme dropdown). Brand TEXT starts large and
 *  centered in hero above the pill, slides up beside the icon on scroll. */
export default function HomeBranding(){
 const {settings,saveThemePreference}=useApp();
 const {theme,setTheme}=useTheme();
 const [open,setOpen]=useState(false);
 const [closing,setClosing]=useState(false);
 const [mounted,setMounted]=useState(false);
 const [step,setStep]=useState<TutorialStep>("done");
 const [progress,setProgress]=useState(0);
 const [geom,setGeom]=useState<BrandGeom|null>(null);
 const [textW,setTextW]=useState(126);
 const wrapRef=useRef<HTMLDivElement>(null);
 const spacerRef=useRef<HTMLSpanElement>(null);
 const textRef=useRef<HTMLAnchorElement>(null);
 const btnRefs=useRef<(HTMLButtonElement|null)[]>([]);
 const reduced=typeof window!=="undefined"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
 const name=settings.general.name||"AstroPages";
 const split=name.length>5?Math.ceil(name.length/2):name.length;

 useLayoutEffect(()=>{
  const measure=()=>{
   const start=document.querySelector<HTMLElement>("[data-brand-start]");
   const spacer=spacerRef.current, text=textRef.current;
   if(!start||!spacer||!text)return;
   const tw=text.offsetWidth, th=text.offsetHeight; // large hero-size render
   const endScale=brandEndScale(window.innerWidth);
   setTextW(Math.round(tw*endScale)); // spacer reserves navbar-size slot
   const sr=start.getBoundingClientRect(), er=spacer.getBoundingClientRect();
   setGeom({
    startX:centeredStartX(window.innerWidth,tw,1),
    startY:sr.top+window.scrollY+sr.height/2-th/2,
    endX:er.left, endY:er.top+er.height/2-(th*endScale)/2, endScale});
  };
  measure();
  const ro=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;
  const start=document.querySelector("[data-brand-start]");
  if(ro&&start)ro.observe(start);
  if(ro&&wrapRef.current?.parentElement)ro.observe(wrapRef.current.parentElement);
  window.addEventListener("resize",measure);
  const t=setTimeout(measure,300);
  return ()=>{ro?.disconnect();window.removeEventListener("resize",measure);clearTimeout(t)};
 },[]);
 useEffect(()=>{setMounted(true);
  try{setStep(initialStep(localStorage.getItem(TUTORIAL_KEY)==="1"))}catch{}
  // Smoothed progress: displayed value lerps toward the scroll target each
  // frame, so the brand text glides visibly and settles beside the icon.
  let raf=0,running=false;
  let target=scrollProgress(window.scrollY);
  let current=target; // first paint matches scroll position, no load animation
  setProgress(reduced?(target>0.5?1:0):current);
  const tick=()=>{
   current=lerpProgress(current,target);
   setProgress(current);
   if(current!==target){raf=requestAnimationFrame(tick)}
   else running=false;
  };
  const onScroll=()=>{
   target=scrollProgress(window.scrollY);
   if(reduced){current=target;setProgress(target>0.5?1:0);return}
   if(!running){running=true;raf=requestAnimationFrame(tick)}
  };
  window.addEventListener("scroll",onScroll,{passive:true});
  return ()=>{window.removeEventListener("scroll",onScroll);cancelAnimationFrame(raf)};
 },[]);
 const finish=(ev:"select"|"dismiss")=>{setStep(s=>nextStep(s,ev));
  try{localStorage.setItem(TUTORIAL_KEY,"1")}catch{}};
 const close=()=>{if(reduced){setOpen(false);return}setClosing(true);
  setTimeout(()=>{setOpen(false);setClosing(false)},200)};
 useEffect(()=>{if(!open)return;
  const onDoc=(e:MouseEvent)=>{if(!wrapRef.current?.contains(e.target as Node))close()};
  const onKey=(e:KeyboardEvent)=>{if(e.key==="Escape"){close();if(step!=="done")finish("dismiss")}};
  document.addEventListener("mousedown",onDoc);document.addEventListener("keydown",onKey);
  return ()=>{document.removeEventListener("mousedown",onDoc);document.removeEventListener("keydown",onKey)};
 },[open,step]);
 const toggle=()=>{if(open){close();return}setOpen(true);
  setStep(s=>nextStep(s,"logo-tap"))};
 const choose=(id:ThemePreference)=>{setTheme(id);void saveThemePreference(id);
  if(step!=="done")finish("select");close()};
 const onMenuKey=(e:React.KeyboardEvent,i:number)=>{
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();
   const n=(i+(e.key==="ArrowDown"?1:-1)+3)%3;btnRefs.current[n]?.focus()}
 };
 return (
  <div ref={wrapRef} className="relative shrink-0">
   <div className="flex items-center gap-2">
    <button type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={open}
      aria-label="Change theme" title="Change theme"
      className={`grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent to-violet2 text-ink outline-none transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${step==="logo"?"shadow-[0_0_0_3px_rgba(57,213,255,.55),0_0_18px_rgba(57,213,255,.5)]":""}`}>
      {settings.branding.logo_url
        ?<img src={settings.branding.logo_url} alt="" className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl object-contain"/>
        :<Orbit size={21}/>}
    </button>
    <span ref={spacerRef} aria-hidden className="block h-[26px] shrink-0" style={{width:textW}}/>
   </div>
   <Link ref={textRef} href="/" aria-label={`${name} home`}
      className="fixed left-0 top-0 z-[55] whitespace-nowrap font-display text-[34px] font-bold leading-none tracking-tight text-foreground antialiased [text-rendering:optimizeLegibility] will-change-transform sm:text-[40px]"
      style={{transform:geom?brandTextTransform(progress,geom):"translate(-9999px,-9999px)",transformOrigin:"left top",visibility:geom?"visible":"hidden"}}>
      {name.slice(0,split)}<span className="text-accent">{name.slice(split)}</span>
    </Link>
   {step==="logo"&&!open&&progress>0.15&&(
    <div role="status" className="absolute left-0 top-full z-[60] mt-3 w-56 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-3 text-sm text-foreground shadow-xl motion-safe:animate-[fadeSlide_.2s_ease-out]">
      <span aria-hidden className="absolute -top-1.5 left-4 h-3 w-3 rotate-45 border-l border-t border-border bg-card"/>
      Tap the AstroPages logo to change your theme.
      <button type="button" aria-label="Dismiss theme tutorial" onClick={()=>finish("dismiss")}
        className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:bg-muted"><X size={14}/></button>
    </div>)}
   {open&&(
    <div className="absolute left-0 top-full z-[60] mt-2">
     <div role="menu" aria-label="Theme"
       className={`flex w-11 flex-col gap-1 rounded-2xl border border-border bg-card p-1 shadow-xl ${closing?"opacity-0 -translate-y-1":"opacity-100 translate-y-0"} transition-all duration-200`}>
      {OPTS.map(({id,label,Icon},i)=>{
       const sel=mounted&&theme===id;
       return <button key={id} ref={el=>{btnRefs.current[i]=el}} type="button" role="menuitemradio"
        aria-checked={!!sel} aria-label={label} title={label}
        onClick={()=>choose(id)} onKeyDown={e=>onMenuKey(e,i)}
        className={`relative grid h-9 w-9 place-items-center rounded-xl outline-none transition focus-visible:ring-2 focus-visible:ring-accent ${sel?"bg-accent/15 text-accent ring-1 ring-accent/50":"text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
        <Icon size={17}/>
        {sel&&<Check size={10} className="absolute right-0.5 top-0.5" aria-hidden/>}
       </button>})}
     </div>
     {step==="choose"&&(
      <div role="status" className="absolute left-14 top-0 w-48 max-w-[calc(100vw-6rem)] rounded-xl border border-border bg-card p-3 text-sm text-foreground shadow-xl motion-safe:animate-[fadeSlide_.2s_ease-out]">
        <span aria-hidden className="absolute -left-1.5 top-4 h-3 w-3 rotate-45 border-b border-l border-border bg-card"/>
        Choose your preferred appearance.
        <button type="button" aria-label="Dismiss theme tutorial" onClick={()=>finish("dismiss")}
          className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:bg-muted"><X size={14}/></button>
      </div>)}
    </div>)}
   <style>{`@keyframes fadeSlide{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}`}</style>
  </div>);
}
