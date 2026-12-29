"use client";
import React,{createContext,useCallback,useContext,useState} from "react";
import Link from "next/link";
import {Orbit} from "lucide-react";
import {useApp} from "@/lib/store";
export const Logo=({light=false,compact=false}:{light?:boolean;compact?:boolean})=>{
 const {settings}=useApp();
 const name=settings.general.name||"AstroPages";
 const split=name.length>5?Math.ceil(name.length/2):name.length;
 return (<Link href="/" className="flex items-center gap-2 font-display font-bold text-lg tracking-tight" aria-label={name}>
  {settings.branding.logo_url
    ?<img src={settings.branding.logo_url} alt="" className="h-9 w-auto max-w-[140px] object-contain"/>
    :<><span className="grid place-items-center w-9 h-9 rounded-xl bg-accent text-white"><Orbit size={20}/></span>
      <span className={`text-foreground ${compact?"hidden min-[430px]:inline":""}`}>{name.slice(0,split)}<span className="text-accent">{name.slice(split)}</span></span></>}
 </Link>);};
export const Btn=({children,href,onClick,variant="primary",type,disabled,className="",state}:any)=>{
 const cls=`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5 disabled:opacity-50 disabled:translate-y-0 ${variant==="primary"?"bg-accent text-white btn-state":variant==="ghost"?"border border-border text-mist hover:bg-muted":"bg-muted text-mist hover:bg-muted"} ${className}`;
 const busy=state==="loading";return href?<Link href={href} className={cls} data-state={state} aria-busy={busy||undefined}>{children}</Link>:<button type={type||"button"} onClick={onClick} disabled={disabled||busy} className={cls} data-state={state} aria-busy={busy||undefined}>{children}</button>};
export const Field=({label,children,hint}:{label:string;children:React.ReactNode;hint?:string})=>(<label className="block"><span className="block text-xs font-semibold uppercase tracking-wider text-muted2 mb-1.5">{label}</span>{children}{hint&&<span className="block text-xs text-muted2 mt-1">{hint}</span>}</label>);
export const inputCls="w-full rounded-xl bg-ink/70 border border-border px-3.5 py-2.5 text-sm text-mist placeholder:text-muted-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20";
export const Card=({children,className=""}:any)=>(<div className={`ui-card-hover rounded-2xl border border-border bg-card/80 shadow-card2 ${className}`}>{children}</div>);
const ToastCtx=createContext<(m:string,k?:"ok"|"err")=>void>(()=>{});
export const useToast=()=>useContext(ToastCtx);
export function ToastProvider({children}:{children:React.ReactNode}){
 const [items,setItems]=useState<{id:number;m:string;k:string}[]>([]);
 const push=useCallback((m:string,k:"ok"|"err"="ok")=>{const id=Date.now()+Math.random();setItems(x=>[...x,{id,m,k}]);setTimeout(()=>setItems(x=>x.filter(i=>i.id!==id)),3800)},[]);
 return <ToastCtx.Provider value={push}>{children}<div className="fixed bottom-5 right-5 z-[100] space-y-2" aria-live="polite">{items.map(i=><div key={i.id} className={`ui-toast rounded-xl px-4 py-3 text-sm font-medium shadow-card2 border ${i.k==="err"?"bg-red-50 dark:bg-red-950 border-red-500/40 text-red-800 dark:text-red-100":"bg-surface border-accent/40 text-mist"}`}>{i.m}</div>)}</div></ToastCtx.Provider>;
}
export function Confirm({open,title,body,onCancel,onConfirm}:{open:boolean;title:string;body:string;onCancel:()=>void;onConfirm:()=>void}){
 if(!open)return null;
 return <div className="ui-overlay fixed inset-0 z-[90] grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true"><Card className="ui-modal max-w-sm w-full p-6"><h3 className="font-display font-bold text-lg">{title}</h3><p className="text-sm text-muted2 mt-2">{body}</p><div className="flex gap-3 mt-6 justify-end"><Btn variant="ghost" onClick={onCancel}>Cancel</Btn><button onClick={onConfirm} className="rounded-xl px-5 py-2.5 text-sm font-semibold bg-red-500 text-white">Confirm</button></div></Card></div>;
}
export const Skeleton=({className="h-24"}:{className?:string})=>(<div className={`animate-pulse rounded-2xl bg-muted/60 ${className}`}/>);
