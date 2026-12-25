"use client";
import React,{useEffect,useState} from "react";
import {useTheme} from "next-themes";
import {Sun,Moon,Monitor} from "lucide-react";
import type {ThemePreference} from "@/types";
import {useApp} from "@/lib/store";

export const THEME_OPTIONS:{id:ThemePreference;label:string;Icon:any;hint:string}[]=[
 {id:"light",label:"Light",Icon:Sun,hint:"Always light"},
 {id:"dark",label:"Dark",Icon:Moon,hint:"Always dark"},
 {id:"system",label:"System",Icon:Monitor,hint:"Match your device"},
];
/** Three-option Light / Dark / System selector. `compact` for navbars and
 *  the dashboard header; full size with labels for account settings.
 *  Preference persists in localStorage (next-themes) and, when signed in,
 *  in Supabase profiles.theme_preference via the store. */
export default function ThemeToggle({compact=false}:{compact?:boolean}){
 const {theme,setTheme}=useTheme();
 const {saveThemePreference}=useApp();
 const [mounted,setMounted]=useState(false);
 useEffect(()=>setMounted(true),[]);
 const current=(mounted?theme:undefined) as ThemePreference|undefined;
 const choose=(id:ThemePreference)=>{setTheme(id);void saveThemePreference(id);};
 if(compact)return(
   <div className="inline-flex items-center rounded-full border border-border bg-muted/60 p-0.5" role="group" aria-label="Theme">
     {THEME_OPTIONS.map(({id,label,Icon})=>(
       <button key={id} type="button" onClick={()=>choose(id)} aria-label={`${label} theme`} aria-pressed={current===id} title={`${label} theme`}
         className={`grid place-items-center w-8 h-8 rounded-full transition ${current===id?"bg-card text-foreground shadow-sm":"text-muted-foreground hover:text-foreground"}`}>
         <Icon size={15}/></button>))}
   </div>);
 return(
   <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Theme preference">
     {THEME_OPTIONS.map(({id,label,Icon,hint})=>(
       <button key={id} type="button" role="radio" aria-checked={current===id} onClick={()=>choose(id)}
         className={`rounded-xl border px-4 py-3.5 text-left transition ${current===id?"border-accent bg-accent/10":"border-border hover:bg-muted/60"}`}>
         <Icon size={18} className={current===id?"text-accent":"text-muted-foreground"}/>
         <span className="block font-semibold text-sm mt-2">{label}</span>
         <span className="block text-xs text-muted-foreground mt-0.5">{hint}</span>
       </button>))}
   </div>);
}
