"use client";
import React,{createContext,useCallback,useContext,useEffect,useRef,useState} from "react";
import type {Plan,PortfolioData,ThemePreference} from "@/types";
import {SAMPLE,emptyPortfolio,normalizePortfolio,TEMPLATES,resolveTemplateId} from "@/types";
import {useTheme} from "next-themes";
import {demoForTemplate} from "@/lib/personas";
import {DEFAULT_FLAGS,DEFAULT_SETTINGS,mergeSettings,type FeatureFlagKey,type PlatformSettings} from "@/lib/platform";
import {browserClient,supabaseConfigured} from "@/lib/supabase/client";
import {makeSnapshot,type Snapshot} from "@/lib/utilities/logic";
import {countryByCode} from "@/lib/regional/countries";
import {readLocalSpecialEffects,resolveSpecialEffectsPref,writeLocalSpecialEffects} from "@/lib/regional/effects";
export type CountrySource="ip_detected"|"user_selected"|"admin_updated";
export interface RegionalPrefs{countryCode:string|null;countrySource:CountrySource|null;timezone:string|null;specialEffects:boolean}
export interface AppUser{id:string;email:string;name:string}
export interface UpgradeReq{id:string;user_id:string;email?:string;method:string;note:string;status:"pending"|"approved"|"rejected";created_at:string;decided_at?:string|null;pro_expires_at?:string|null}
interface Ctx{
 ready:boolean;demo:boolean;user:AppUser|null;plan:Plan;role:"user"|"admin";proExpires:string|null;
 data:PortfolioData;setData:(d:PortfolioData)=>void;saveState:string;saveNow:(force?:boolean)=>Promise<boolean>;
 signIn:(e:string,p:string)=>Promise<string|null>;signUp:(e:string,p:string,n:string,country?:{code:string;source:CountrySource})=>Promise<string|null>;signOut:()=>Promise<void>;reset:(e:string)=>Promise<string|null>;
 publish:()=>Promise<string|null>;unpublish:()=>Promise<void>;getPublic:(slug:string)=>Promise<Snapshot|null>;
 submitUpgrade:(method:string,note:string)=>Promise<string|null>;myRequest:UpgradeReq|null;
 setDemoPlan:(p:Plan)=>void;onboarded:boolean;setOnboarded:(b:boolean)=>void;
 themePreference:ThemePreference;saveThemePreference:(t:ThemePreference)=>Promise<void>;
 status:"active"|"suspended";settings:PlatformSettings;flags:Record<FeatureFlagKey,boolean>;
 refreshPlatform:()=>Promise<void>;
 regional:RegionalPrefs;saveCountry:(code:string,source?:CountrySource)=>Promise<string|null>;
 saveTimezone:(tz:string|null)=>Promise<void>;setSpecialEffects:(on:boolean)=>Promise<void>;
}
const C=createContext<Ctx>(null as any);
export const useApp=()=>useContext(C);
const LS={regional:"astropages:regional",user:"astropages:user",data:"astropages:data",snap:"astropages:snapshot",plan:"astropages:plan",req:"astropages:request",onb:"astropages:onboarded",users:"astropages:demo-users",reqs:"astropages:demo-requests"};
const read=(k:string,f:any)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch{return f}};
const write=(k:string,v:any)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
export function AppProvider({children}:{children:React.ReactNode}){
 const demo=!supabaseConfigured;
 const {setTheme}=useTheme();
 const [themePreference,setThemePreference]=useState<ThemePreference>("system");
 const [status,setStatus]=useState<"active"|"suspended">("active");
 const [settings,setSettings]=useState<PlatformSettings>(DEFAULT_SETTINGS);
 const [flags,setFlags]=useState<Record<FeatureFlagKey,boolean>>(DEFAULT_FLAGS);
 const [ready,setReady]=useState(false);const [user,setUser]=useState<AppUser|null>(null);
 const [plan,setPlan]=useState<Plan>("free");const [role,setRole]=useState<"user"|"admin">("user");
 const [proExpires,setProExpires]=useState<string|null>(null);
 const [data,setDataState]=useState<PortfolioData>(structuredClone(SAMPLE));
 const [saveState,setSaveState]=useState("Saved");const [myRequest,setMyRequest]=useState<UpgradeReq|null>(null);
 const [onboarded,setOnboardedState]=useState(false);
 const [regional,setRegional]=useState<RegionalPrefs>({countryCode:null,countrySource:null,timezone:null,specialEffects:true});
 const timer=useRef<any>(null);const dataRef=useRef(data);dataRef.current=data;const userRef=useRef(user);userRef.current=user;
 const baseUpdatedRef=useRef<string|null>(null);
 const persist=useCallback(async(d:PortfolioData,force=false):Promise<boolean>=>{
   setSaveState("Saving…");
   if(demo){write(LS.data,d);setSaveState("Saved just now");return true}
   const sb=browserClient();const u=userRef.current;if(!sb||!u){setSaveState("Sign in to save");return false}
   /* Concurrent-edit guard: if another tab/device saved a newer draft since
      we loaded, refuse to silently overwrite it (unless forced via retry). */
   if(!force&&baseUpdatedRef.current){
     const {data:row}=await sb.from("portfolios").select("updated_at").eq("user_id",u.id).maybeSingle();
     if(row?.updated_at&&new Date(row.updated_at).getTime()>new Date(baseUpdatedRef.current).getTime()+1500){
       setSaveState("Save conflict: a newer version was saved elsewhere. Refresh to load it, or Save now to overwrite.");
       return false;
     }
   }
   const now=new Date().toISOString();
   const {error}=await sb.from("portfolios").upsert({user_id:u.id,slug:d.slug||null,template:d.template,content:d,published:d.published,updated_at:now},{onConflict:"user_id"});
   if(error){setSaveState("Save failed: "+error.message);return false}
   baseUpdatedRef.current=now;setSaveState("Saved just now");return true;
 },[demo]);
 const setData=useCallback((d:PortfolioData)=>{const nd={...d,updatedAt:new Date().toISOString()};setDataState(nd);setSaveState("Unsaved changes");clearTimeout(timer.current);timer.current=setTimeout(()=>persist(nd),900)},[persist]);
 const saveNow=useCallback(async(force=false)=>{clearTimeout(timer.current);return persist(dataRef.current,force)},[persist]);
 const applyBranding=useCallback((merged:PlatformSettings)=>{
   try{
     const hex=merged.branding.accent;
     if(/^#[0-9a-fA-F]{6}$/.test(hex)){
       const n=parseInt(hex.slice(1),16);
       document.documentElement.style.setProperty("--accent",`${n>>16&255} ${n>>8&255} ${n&255}`);
     }
     if(merged.branding.favicon_url){
       let link=document.querySelector<HTMLLinkElement>("link[rel='icon']");
       if(!link){link=document.createElement("link");link.rel="icon";document.head.appendChild(link)}
       link.href=merged.branding.favicon_url;
     }
     if(!localStorage.getItem("astropages:theme")&&merged.platform.default_theme!=="system")
       setTheme(merged.platform.default_theme);
   }catch{}
 },[setTheme]);
 const refreshPlatform=useCallback(async()=>{
   if(demo){
     try{
       const raw=localStorage.getItem("astropages:platform-settings");
       if(raw){const merged=mergeSettings(Object.entries(JSON.parse(raw)).map(([key,value])=>({key,value})));setSettings(merged);applyBranding(merged)}
       const fr=localStorage.getItem("astropages:feature-flags");
       if(fr)setFlags({...DEFAULT_FLAGS,...JSON.parse(fr)});
     }catch{}
     return;
   }
   const sb=browserClient();if(!sb)return;
   const [{data:rows},{data:flagRows}]=await Promise.all([
     sb.from("platform_settings").select("key,value"),
     sb.from("feature_flags").select("key,enabled"),
   ]);
   if(rows){const merged=mergeSettings(rows as any);setSettings(merged);applyBranding(merged)}
   if(flagRows)setFlags({...DEFAULT_FLAGS,...Object.fromEntries((flagRows as any[]).map(f=>[f.key,f.enabled]))});
 },[demo,applyBranding]);
 useEffect(()=>{void refreshPlatform()},[refreshPlatform]);
 useEffect(()=>{(async()=>{
   if(demo){
     setUser(read(LS.user,null));
     {const stored=read(LS.regional,null);
      setRegional({countryCode:stored?.countryCode??null,countrySource:stored?.countrySource??null,
        timezone:stored?.timezone??null,
        specialEffects:resolveSpecialEffectsPref(
          typeof stored?.specialEffects==="boolean"?stored.specialEffects:null,
          readLocalSpecialEffects())});}setPlan(read(LS.plan,"free"));setMyRequest(read(LS.req,null));setOnboardedState(read(LS.onb,false));
     const d=read(LS.data,null);if(d)setDataState(normalizePortfolio(d));
     if(!read(LS.users,null))write(LS.users,[{id:"demo-user",email:"demo@astropages.example",name:"Alex Carter",plan:"free",role:"admin",status:"active"}]);
     setRole("admin");setReady(true);return;
   }
   const sb=browserClient()!;
   const load=async()=>{
     const {data:{user:u}}=await sb.auth.getUser();
     if(!u){setUser(null);
       setRegional(r=>({...r,specialEffects:resolveSpecialEffectsPref(null,readLocalSpecialEffects())}));
       setReady(true);return}
     setUser({id:u.id,email:u.email||"",name:(u.user_metadata?.name as string)||""});
     const {data:prof}=await sb.from("profiles").select("*").eq("id",u.id).single();
     if(prof){setPlan(prof.plan);setRole(prof.role);setStatus(prof.status??"active");sb.from("profiles").update({last_active_at:new Date().toISOString()}).eq("id",u.id).then(()=>{});setProExpires(prof.pro_expires_at);setOnboardedState(!!prof.onboarded);if(prof.theme_preference){setThemePreference(prof.theme_preference);setTheme(prof.theme_preference)}
       const acctFx=typeof prof.regional_prefs?.special_effects==="boolean"
         ? prof.regional_prefs.special_effects : null;
       const fx=resolveSpecialEffectsPref(acctFx,readLocalSpecialEffects());
       setRegional({countryCode:prof.country_code??null,countrySource:prof.country_source??null,
         timezone:prof.timezone??null,specialEffects:fx});
       /* Preserve an anonymous preference on sign-in when the account has
          none saved yet. */
       if(acctFx===null&&readLocalSpecialEffects()!==null)
         sb.from("profiles").update({regional_prefs:{special_effects:fx}}).eq("id",u.id).then(()=>{});}
     const {data:pf}=await sb.from("portfolios").select("*").eq("user_id",u.id).maybeSingle();
     if(pf?.content){setDataState(normalizePortfolio(pf.content));baseUpdatedRef.current=pf.updated_at??null}
     const {data:req}=await sb.from("upgrade_requests").select("*").eq("user_id",u.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
     if(req)setMyRequest(req);
     setReady(true);
   };
   await load();
   const {data:sub}=sb.auth.onAuthStateChange(()=>load());
   return ()=>sub.subscription.unsubscribe();
 })()},[demo]);
 const signIn=async(email:string,password:string)=>{
   if(demo){const u={id:"demo-user",email,name:email.split("@")[0].replace(/[._-]/g," ")};write(LS.user,u);setUser(u);if(!read(LS.data,null)){const d={...structuredClone(SAMPLE),email};setDataState(d);write(LS.data,d)}return null}
   const sb=browserClient()!;const {error}=await sb.auth.signInWithPassword({email,password});return error?error.message:null;
 };
 const signUp=async(email:string,password:string,name:string,country?:{code:string;source:CountrySource})=>{
   const tz=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||null}catch{return null}})();
   if(country&&countryByCode(country.code)){
     const rp:RegionalPrefs={countryCode:country.code.toUpperCase(),countrySource:country.source,timezone:tz,specialEffects:resolveSpecialEffectsPref(null,readLocalSpecialEffects())};
     setRegional(rp);write(LS.regional,rp);
   }
   if(demo){const u={id:"demo-"+Date.now(),email,name};write(LS.user,u);setUser(u);const d=emptyPortfolio(name);d.email=email;setDataState(d);write(LS.data,d);write(LS.onb,false);setOnboardedState(false);return null}
   const sb=browserClient()!;
   const meta:Record<string,string>={name};
   if(country&&countryByCode(country.code)){meta.country_code=country.code.toUpperCase();
     meta.country_name=countryByCode(country.code)!.name;meta.country_source=country.source}
   if(tz)meta.timezone=tz;
   const {error}=await sb.auth.signUp({email,password,options:{data:meta,emailRedirectTo:location.origin+"/onboarding"}});
   return error?error.message:null;
 };
 const saveRegional=async(next:RegionalPrefs):Promise<string|null>=>{
   setRegional(next);write(LS.regional,next);
   if(demo)return null;
   const sb=browserClient();const u=userRef.current;if(!sb||!u)return null;
   const c=countryByCode(next.countryCode);
   const {error}=await sb.from("profiles").update({
     country_code:c?c.code:null,country_name:c?c.name:null,
     country_source:next.countrySource,country_updated_at:new Date().toISOString(),
     timezone:next.timezone,regional_prefs:{special_effects:next.specialEffects},
   }).eq("id",u.id);
   return error?error.message:null;
 };
 const saveCountry=async(code:string,source:CountrySource="user_selected")=>{
   if(!countryByCode(code))return "Please choose a country from the list.";
   return saveRegional({...regional,countryCode:code.toUpperCase(),countrySource:source});
 };
 const saveTimezone=async(tz:string|null)=>{await saveRegional({...regional,timezone:tz})};
 /* The one Special Effects toggle: local persistence always (anonymous
    visitors), plus the Supabase profile when signed in. State updates
    immediately, so effects stop/start without a refresh. */
 const setSpecialEffects=async(on:boolean)=>{
   writeLocalSpecialEffects(on);
   await saveRegional({...regional,specialEffects:on});
 };
 const signOut=async()=>{if(demo){localStorage.removeItem(LS.user);setUser(null);return}await browserClient()!.auth.signOut();setUser(null)};
 const reset=async(email:string)=>{if(demo)return null;const {error}=await browserClient()!.auth.resetPasswordForEmail(email,{redirectTo:location.origin+"/login"});return error?error.message:null};
 const publish=async():Promise<string|null>=>{
   try{
     if(!dataRef.current.name.trim())return "Add your name before publishing.";
     if(!dataRef.current.title.trim())return "Add a professional headline before publishing.";
     const snap=makeSnapshot(dataRef.current);
     if(demo){write(LS.snap,snap);const d={...dataRef.current,published:true,publishedAt:snap.publishedAt};setDataState(d);write(LS.data,d);
       try{const {createVersion}=await import("@/lib/user/data");await createVersion(userRef.current?.id??"demo-user",`Published ${new Date().toLocaleDateString()}`,"published",snap.data)}catch{}
       return null}
     const sb=browserClient()!;const u=userRef.current;if(!u)return "Sign in first.";
     const {data:existing}=await sb.from("published_portfolios").select("user_id").eq("slug",snap.slug).maybeSingle();
     if(existing&&existing.user_id!==u.id)return "That slug is already taken.";
     const {error}=await sb.from("published_portfolios").upsert({user_id:u.id,slug:snap.slug,snapshot:snap.data,published_at:snap.publishedAt},{onConflict:"user_id"});
     if(error)return error.message;
     const d={...dataRef.current,published:true,publishedAt:snap.publishedAt};setDataState(d);await persist(d,true);
     try{const {createVersion}=await import("@/lib/user/data");await createVersion(u.id,`Published ${new Date().toLocaleDateString()}`,"published",snap.data)}catch{}
     return null;
   }catch(e:any){return e.message}
 };
 const unpublish=async()=>{
   const d={...dataRef.current,published:false};setDataState(d);
   if(demo){localStorage.removeItem(LS.snap);write(LS.data,d);return}
   const sb=browserClient()!;const u=userRef.current;if(u)await sb.from("published_portfolios").delete().eq("user_id",u.id);await persist(d);
 };
 const getPublic=useCallback(async(slug:string):Promise<Snapshot|null>=>{
   if(slug.startsWith("demo-")){const t=slug.replace("demo-","");const known=TEMPLATES.some(x=>x.id===t)||["cyber","minimal","bento","executive"].includes(t);if(known)return{slug,data:demoForTemplate(resolveTemplateId(t)),publishedAt:new Date().toISOString()}}
   if(demo){const s=read(LS.snap,null);return s&&s.slug===slug?s:null}
   const sb=browserClient()!;const {data}=await sb.from("published_portfolios").select("*").eq("slug",slug).maybeSingle();
   return data?{slug:data.slug,data:data.snapshot,publishedAt:data.published_at}:null;
 },[demo]);
 const submitUpgrade=async(method:string,note:string)=>{
   const req:UpgradeReq={id:"req-"+Date.now(),user_id:userRef.current?.id||"",email:userRef.current?.email,method,note,status:"pending",created_at:new Date().toISOString()};
   if(demo){write(LS.req,req);setMyRequest(req);const all=read(LS.reqs,[]);write(LS.reqs,[req,...all.filter((r:any)=>r.user_id!==req.user_id)]);return null}
   const sb=browserClient()!;const {data,error}=await sb.from("upgrade_requests").insert({user_id:req.user_id,method,note}).select().single();
   if(error)return error.message;setMyRequest(data);return null;
 };
 const setDemoPlan=(p:Plan)=>{if(demo){setPlan(p);write(LS.plan,p)}};
 const setOnboarded=(b:boolean)=>{setOnboardedState(b);if(demo)write(LS.onb,b);else{const sb=browserClient();const u=userRef.current;if(sb&&u)sb.from("profiles").update({onboarded:b}).eq("id",u.id).then(()=>{})}};
 const saveThemePreference=async(t:ThemePreference)=>{
   setThemePreference(t);
   if(demo)return; /* next-themes already persisted it to localStorage */
   const sb=browserClient();const u=userRef.current;
   if(sb&&u)await sb.from("profiles").update({theme_preference:t}).eq("id",u.id);
 };
 return <C.Provider value={{ready,demo,user,plan,role,proExpires,data,setData,saveState,saveNow,signIn,signUp,signOut,reset,publish,unpublish,getPublic,submitUpgrade,myRequest,setDemoPlan,onboarded,setOnboarded,themePreference,saveThemePreference,status,settings,flags,refreshPlatform,regional,saveCountry,saveTimezone,setSpecialEffects}}>{children}</C.Provider>;
}
export const demoKeys=LS;export const demoRead=read;export const demoWrite=write;
