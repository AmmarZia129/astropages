"use client";
import React,{useEffect,useRef,useState} from "react";
import Link from "next/link";
import {useTheme} from "next-themes";
import {Orbit,Sun,Moon,Monitor,Check} from "lucide-react";
import {useApp} from "@/lib/store";
import type {ThemePreference} from "@/types";

const OPTS:{id:ThemePreference;label:string;Icon:any}[]=[
 {id:"light",label:"Light theme",Icon:Sun},
 {id:"dark",label:"Dark theme",Icon:Moon},
 {id:"system",label:"System theme",Icon:Monitor},
];
/** Public-page branding: square logo icon tap opens icon-only vertical
 *  theme dropdown (same pattern as homepage); brand text links home and
 *  does NOT open the dropdown. No permanently visible theme pill. */
export default function LogoTheme(){
 const {settings,saveThemePreference}=useApp();
 const {theme,setTheme}=useTheme();
 const [open,setOpen]=useState(false);
 const [closing,setClosing]=useState(false);
 const [mounted,setMounted]=useState(false);
 const wrapRef=useRef<HTMLDivElement>(null);
 const btnRefs=useRef<(HTMLButtonElement|null)[]>([]);
 const reduced=typeof window!=="undefined"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
 const name=settings.general.name||"AstroPages";
 const split=name.length>5?Math.ceil(name.length/2):name.length;
 useEffect(()=>{setMounted(true)},[]);
 const close=()=>{if(reduced){setOpen(false);return}setClosing(true);
  setTimeout(()=>{setOpen(false);setClosing(false)},200)};
 useEffect(()=>{if(!open)return;
  const onDoc=(e:MouseEvent)=>{if(!wrapRef.current?.contains(e.target as Node))close()};
  const onKey=(e:KeyboardEvent)=>{if(e.key==="Escape")close()};
  document.addEventListener("mousedown",onDoc);document.addEventListener("keydown",onKey);
  return ()=>{document.removeEventListener("mousedown",onDoc);document.removeEventListener("keydown",onKey)};
 },[open]);
 const choose=(id:ThemePreference)=>{setTheme(id);void saveThemePreference(id);close()};
 const onMenuKey=(e:React.KeyboardEvent,i:number)=>{
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();
   const n=(i+(e.key==="ArrowDown"?1:-1)+3)%3;btnRefs.current[n]?.focus()}
 };
 return (
  <div ref={wrapRef} className="relative shrink-0">
   <div className="flex items-center gap-2">
    <button type="button" onClick={()=>open?close():setOpen(true)}
      aria-haspopup="menu" aria-expanded={open} aria-label="Change theme" title="Change theme"
      className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent to-violet2 text-ink outline-none transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:h-10 sm:w-10">
      {settings.branding.logo_url
        ?<img src={settings.branding.logo_url} alt="" className="h-9 w-9 rounded-xl object-contain sm:h-10 sm:w-10"/>
        :<Orbit size={21}/>}
    </button>
    <Link href="/" aria-label={`${name} home`}
      className="whitespace-nowrap font-display text-[17px] font-bold leading-none tracking-tight text-foreground sm:text-lg">
      {name.slice(0,split)}<span className="text-accent">{name.slice(split)}</span>
    </Link>
   </div>
   {open&&(
    <div role="menu" aria-label="Theme"
      className={`absolute left-0 top-full z-[60] mt-2 flex w-11 flex-col gap-1 rounded-2xl border border-border bg-card p-1 shadow-xl transition-all duration-200 ${closing?"-translate-y-1 opacity-0":"translate-y-0 opacity-100"}`}>
      {OPTS.map(({id,label,Icon},i)=>{
       const sel=mounted&&theme===id;
       return <button key={id} ref={el=>{btnRefs.current[i]=el}} type="button" role="menuitemradio"
        aria-checked={!!sel} aria-label={label} title={label}
        onClick={()=>choose(id)} onKeyDown={e=>onMenuKey(e,i)}
        className={`relative grid h-9 w-9 place-items-center rounded-xl outline-none transition focus-visible:ring-2 focus-visible:ring-accent ${sel?"bg-accent/15 text-accent ring-1 ring-accent/50":"text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
        <Icon size={17}/>
        {sel&&<Check size={10} className="absolute right-0.5 top-0.5" aria-hidden/>}
       </button>})}
    </div>)}
  </div>);
}
