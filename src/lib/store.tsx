"use client";
import React,{createContext,useCallback,useContext,useEffect,useRef,useState} from "react";
import type {Plan,PortfolioData} from "@/types";
import {SAMPLE,emptyPortfolio} from "@/types";
import {browserClient,supabaseConfigured} from "@/lib/supabase/client";
import {makeSnapshot,type Snapshot} from "@/lib/utilities/logic";
export interface AppUser{id:string;email:string;name:string}
export interface UpgradeReq{id:string;user_id:string;email?:string;method:string;note:string;status:"pending"|"approved"|"rejected";created_at:string;decided_at?:string|null;pro_expires_at?:string|null}
interface Ctx{
 ready:boolean;demo:boolean;user:AppUser|null;plan:Plan;role:"user"|"admin";proExpires:string|null;
 data:PortfolioData;setData:(d:PortfolioData)=>void;saveState:string;saveNow:()=>Promise<void>;
 signIn:(e:string,p:string)=>Promise<string|null>;signUp:(e:string,p:string,n:string)=>Promise<string|null>;signOut:()=>Promise<void>;reset:(e:string)=>Promise<string|null>;
 publish:()=>Promise<string|null>;unpublish:()=>Promise<void>;getPublic:(slug:string)=>Promise<Snapshot|null>;
 submitUpgrade:(method:string,note:string)=>Promise<string|null>;myRequest:UpgradeReq|null;
 setDemoPlan:(p:Plan)=>void;onboarded:boolean;setOnboarded:(b:boolean)=>void;
}
const C=createContext<Ctx>(null as any);
export const useApp=()=>useContext(C);
const LS={user:"astropages:user",data:"astropages:data",snap:"astropages:snapshot",plan:"astropages:plan",req:"astropages:request",onb:"astropages:onboarded",users:"astropages:demo-users",reqs:"astropages:demo-requests"};
const read=(k:string,f:any)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch{return f}};
const write=(k:string,v:any)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
export function AppProvider({children}:{children:React.ReactNode}){
 const demo=!supabaseConfigured;
 const [ready,setReady]=useState(false);const [user,setUser]=useState<AppUser|null>(null);
 const [plan,setPlan]=useState<Plan>("free");const [role,setRole]=useState<"user"|"admin">("user");
 const [proExpires,setProExpires]=useState<string|null>(null);
 const [data,setDataState]=useState<PortfolioData>(structuredClone(SAMPLE));
 const [saveState,setSaveState]=useState("Saved");const [myRequest,setMyRequest]=useState<UpgradeReq|null>(null);
 const [onboarded,setOnboardedState]=useState(false);
 const timer=useRef<any>(null);const dataRef=useRef(data);dataRef.current=data;const userRef=useRef(user);userRef.current=user;
 const persist=useCallback(async(d:PortfolioData)=>{
   setSaveState("Saving…");
   if(demo){write(LS.data,d);setSaveState("Saved just now");return}
   const sb=browserClient();const u=userRef.current;if(!sb||!u){setSaveState("Sign in to save");return}
   const {error}=await sb.from("portfolios").upsert({user_id:u.id,slug:d.slug||null,template:d.template,content:d,published:d.published,updated_at:new Date().toISOString()},{onConflict:"user_id"});
   setSaveState(error?"Save failed: "+error.message:"Saved just now");
 },[demo]);
 const setData=useCallback((d:PortfolioData)=>{const nd={...d,updatedAt:new Date().toISOString()};setDataState(nd);setSaveState("Unsaved changes");clearTimeout(timer.current);timer.current=setTimeout(()=>persist(nd),900)},[persist]);
 const saveNow=useCallback(async()=>{clearTimeout(timer.current);await persist(dataRef.current)},[persist]);
 useEffect(()=>{(async()=>{
   if(demo){
     setUser(read(LS.user,null));setPlan(read(LS.plan,"free"));setMyRequest(read(LS.req,null));setOnboardedState(read(LS.onb,false));
     const d=read(LS.data,null);if(d)setDataState(d);
     if(!read(LS.users,null))write(LS.users,[{id:"demo-user",email:"demo@astropages.example",name:"Alex Carter",plan:"free",role:"admin",status:"active"}]);
     setRole("admin");setReady(true);return;
   }
   const sb=browserClient()!;
   const load=async()=>{
     const {data:{user:u}}=await sb.auth.getUser();
     if(!u){setUser(null);setReady(true);return}
     setUser({id:u.id,email:u.email||"",name:(u.user_metadata?.name as string)||""});
     const {data:prof}=await sb.from("profiles").select("*").eq("id",u.id).single();
     if(prof){setPlan(prof.plan);setRole(prof.role);setProExpires(prof.pro_expires_at);setOnboardedState(!!prof.onboarded)}
     const {data:pf}=await sb.from("portfolios").select("*").eq("user_id",u.id).maybeSingle();
     if(pf?.content)setDataState(pf.content);
     const {data:req}=await sb.from("upgrade_requests").select("*").eq("user_id",u.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
     if(req)setMyRequest(req);
     setReady(true);
   };
   await load();
   const {data:sub}=sb.auth.onAuthStateChange(()=>load());
   return ()=>sub.subscription.unsubscribe();
 })()},[demo]);
 const signIn=async(email:string,password:string)=>{
   if(demo){const u={id:"demo-ammar",email,name:email.split("@")[0].replace(/[._-]/g," ")};write(LS.user,u);setUser(u);if(!read(LS.data,null)){const d={...structuredClone(SAMPLE),email};setDataState(d);write(LS.data,d)}return null}
   const sb=browserClient()!;const {error}=await sb.auth.signInWithPassword({email,password});return error?error.message:null;
 };
 const signUp=async(email:string,password:string,name:string)=>{
   if(demo){const u={id:"demo-"+Date.now(),email,name};write(LS.user,u);setUser(u);const d=emptyPortfolio(name);d.email=email;setDataState(d);write(LS.data,d);write(LS.onb,false);setOnboardedState(false);return null}
   const sb=browserClient()!;const {error}=await sb.auth.signUp({email,password,options:{data:{name},emailRedirectTo:location.origin+"/onboarding"}});return error?error.message:null;
 };
 const signOut=async()=>{if(demo){localStorage.removeItem(LS.user);setUser(null);return}await browserClient()!.auth.signOut();setUser(null)};
 const reset=async(email:string)=>{if(demo)return null;const {error}=await browserClient()!.auth.resetPasswordForEmail(email,{redirectTo:location.origin+"/login"});return error?error.message:null};
 const publish=async():Promise<string|null>=>{
   try{
     const snap=makeSnapshot(dataRef.current);
     if(demo){write(LS.snap,snap);const d={...dataRef.current,published:true,publishedAt:snap.publishedAt};setDataState(d);write(LS.data,d);return null}
     const sb=browserClient()!;const u=userRef.current;if(!u)return "Sign in first.";
     const {data:existing}=await sb.from("published_portfolios").select("user_id").eq("slug",snap.slug).maybeSingle();
     if(existing&&existing.user_id!==u.id)return "That slug is already taken.";
     const {error}=await sb.from("published_portfolios").upsert({user_id:u.id,slug:snap.slug,snapshot:snap.data,published_at:snap.publishedAt},{onConflict:"user_id"});
     if(error)return error.message;
     const d={...dataRef.current,published:true,publishedAt:snap.publishedAt};setDataState(d);await persist(d);return null;
   }catch(e:any){return e.message}
 };
 const unpublish=async()=>{
   const d={...dataRef.current,published:false};setDataState(d);
   if(demo){localStorage.removeItem(LS.snap);write(LS.data,d);return}
   const sb=browserClient()!;const u=userRef.current;if(u)await sb.from("published_portfolios").delete().eq("user_id",u.id);await persist(d);
 };
 const getPublic=useCallback(async(slug:string):Promise<Snapshot|null>=>{
   if(slug.startsWith("demo-")){const t=slug.replace("demo-","") as any;if(["cyber","minimal","bento","executive"].includes(t))return{slug,data:{...structuredClone(SAMPLE),template:t,published:true},publishedAt:new Date().toISOString()}}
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
 return <C.Provider value={{ready,demo,user,plan,role,proExpires,data,setData,saveState,saveNow,signIn,signUp,signOut,reset,publish,unpublish,getPublic,submitUpgrade,myRequest,setDemoPlan,onboarded,setOnboarded}}>{children}</C.Provider>;
}
export const demoKeys=LS;export const demoRead=read;export const demoWrite=write;
