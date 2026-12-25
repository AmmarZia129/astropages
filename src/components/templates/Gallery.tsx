"use client";
import React,{useEffect,useMemo,useState} from "react";
import {Search,Eye,Crown,Check,Monitor,Smartphone,X,Lock} from "lucide-react";
import {TEMPLATES,TEMPLATE_CATEGORIES,resolveTemplateId,type PortfolioData,type TemplateCategory,type TemplateMeta} from "@/types";
import {demoForTemplate} from "@/lib/personas";
import {canUseTemplate,filterTemplates} from "@/lib/utilities/logic";
import {useApp} from "@/lib/store";
import PortfolioView from "./PortfolioView";
import {fetchPublicTemplateMeta,trackTemplateEvent} from "@/lib/admin/data";
import Reveal from "@/components/Reveal";
import {staggerDelay} from "@/lib/reveal";

/** Actual rendered miniature of a template (scaled live PortfolioView,
 *  not a placeholder image). Persona sample content by default, or the
 *  owner's own data in the dashboard. */
export function TemplateThumb({t,data,height=260}:{t:TemplateMeta;data?:PortfolioData;height?:number}){
 const d=useMemo(()=>data?{...structuredClone(data),template:t.id}:demoForTemplate(t.id),[t.id,data]);
 const W=1150,scale=0.34;
 return <div className="relative overflow-hidden bg-muted" style={{height}} aria-hidden="true">
   <div className="pointer-events-none absolute left-0 top-0 origin-top-left select-none" style={{width:W,transform:`scale(${scale})`}}>
     <PortfolioView d={d} branding={false}/>
   </div>
   <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-card to-transparent"/>
 </div>;
}

export function TemplatePreviewModal({t,data,onClose,onUse}:{t:TemplateMeta;data?:PortfolioData;onClose:()=>void;onUse?:(t:TemplateMeta)=>void}){
 const [device,setDevice]=useState<"desktop"|"mobile">("desktop");
 const d=useMemo(()=>data?{...structuredClone(data),template:t.id}:demoForTemplate(t.id),[t.id,data]);
 useEffect(()=>{
   const onKey=(e:KeyboardEvent)=>{if(e.key==="Escape")onClose()};
   window.addEventListener("keydown",onKey);
   document.body.style.overflow="hidden";
   return()=>{window.removeEventListener("keydown",onKey);document.body.style.overflow=""};
 },[onClose]);
 return <div className="ui-fade fixed inset-0 z-[110] flex flex-col bg-background" role="dialog" aria-modal="true" aria-label={`${t.name} live preview`}>
   <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 sm:px-6 py-3">
     <div className="min-w-0">
       <p className="font-display font-bold truncate">{t.name}
         <span className={`ml-2 align-middle rounded-full px-2 py-0.5 text-[11px] font-bold ${t.plan==="pro"?"bg-amber-400/15 text-amber-700 dark:text-amber-700 dark:text-amber-300":"bg-emerald-500/15 text-emerald-700 dark:text-emerald-700 dark:text-emerald-300"}`}>
           {t.plan==="pro"?"Premium":"Free"}</span></p>
       <p className="text-xs text-muted-foreground truncate">{t.category} · {data?"Previewing with your content":"Previewing with sample content"}</p>
     </div>
     <span className="flex-1"/>
     <div className="inline-flex rounded-full border border-border bg-muted/60 p-0.5" role="group" aria-label="Preview device">
       {([["desktop",Monitor],["mobile",Smartphone]] as const).map(([id,Icon])=>(
         <button key={id} type="button" onClick={()=>setDevice(id)} aria-pressed={device===id} aria-label={`${id} preview`}
           className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${device===id?"bg-card shadow-sm":"text-muted-foreground"}`}>
           <Icon size={14}/>{id}</button>))}
     </div>
     {onUse&&<button type="button" onClick={()=>onUse(t)}
       className="rounded-xl bg-gradient-to-r from-accent to-violet2 px-4 py-2 text-sm font-semibold text-white">Use Template</button>}
     <button type="button" onClick={onClose} aria-label="Close preview"
       className="grid place-items-center w-9 h-9 rounded-full border border-border hover:bg-muted"><X size={16}/></button>
   </div>
   <div className="flex-1 overflow-y-auto bg-muted/50">
     <div className={`mx-auto transition-all ${device==="mobile"?"max-w-[400px] my-6 rounded-[2rem] border border-border overflow-hidden shadow-card2":"max-w-none"}`}>
       <PortfolioView d={d} branding={false}/>
     </div>
   </div>
 </div>;
}

/** Premium template marketplace: search, category tabs, plan/tone filters,
 *  rendered miniature previews, hover elevation + preview reveal. */
export default function Gallery({onUse,ownData=false}:{onUse:(t:TemplateMeta)=>void;ownData?:boolean}){
 const {plan,data}=useApp();
 const [query,setQuery]=useState("");
 const [category,setCategory]=useState<"All"|TemplateCategory>("All");
 const [planFilter,setPlanFilter]=useState<"all"|"free"|"pro">("all");
 const [toneFilter,setToneFilter]=useState<"all"|"light"|"dark">("all");
 const [preview,setPreview]=useState<TemplateMeta|null>(null);
 const [meta,setMeta]=useState<Awaited<ReturnType<typeof fetchPublicTemplateMeta>>>(null);
 useEffect(()=>{let on=true;
   fetchPublicTemplateMeta().then(m=>{if(on)setMeta(m)}).catch(()=>{});
   return()=>{on=false}},[]);
 const current=resolveTemplateId(data.template);
 /* Merge admin-edited metadata over the code registry: renamed/recategorised
    templates reflect here, disabled ones disappear for new selections
    (the owner's current template stays visible), order follows sort_order. */
 const registry=useMemo(()=>{
   if(!meta)return TEMPLATES;
   const byId=new Map(meta.map(m=>[m.id,m]));
   return TEMPLATES
     .filter(t=>{const m=byId.get(t.id);return !m||m.active||(ownData&&current===t.id)})
     .map(t=>{const m=byId.get(t.id);return m?{...t,name:m.name||t.name,
       description:m.description||t.description,
       category:(m.category as TemplateCategory)||t.category,
       plan:(m.plan==="pro"?"pro":"free") as TemplateMeta["plan"]}:t})
     .sort((a,b)=>(byId.get(a.id)?.sort_order??999)-(byId.get(b.id)?.sort_order??999));
 },[meta,ownData,current]);
 const list=useMemo(()=>filterTemplates(registry,{query,category,plan:planFilter,tone:toneFilter}),
   [registry,query,category,planFilter,toneFilter]);
 const selectCls="rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground";
 return <div>
   <Reveal type="rise"><div className="flex flex-wrap items-center gap-3">
     <label className="relative flex-1 min-w-[220px]">
       <span className="sr-only">Search templates by name</span>
       <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"/>
       <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search templates…"
         className="w-full rounded-xl border border-border bg-card pl-10 pr-3.5 py-2.5 text-sm placeholder:text-muted-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"/>
     </label>
     <label className="sr-only" htmlFor="tpl-plan">Filter by plan</label>
     <select id="tpl-plan" className={selectCls} value={planFilter} onChange={e=>setPlanFilter(e.target.value as any)}>
       <option value="all">Free & Premium</option><option value="free">Free only</option><option value="pro">Premium only</option>
     </select>
     <label className="sr-only" htmlFor="tpl-tone">Filter by light or dark</label>
     <select id="tpl-tone" className={selectCls} value={toneFilter} onChange={e=>setToneFilter(e.target.value as any)}>
       <option value="all">Light & Dark</option><option value="light">Light</option><option value="dark">Dark</option>
     </select>
   </div></Reveal>
   <Reveal type="rise" delay={staggerDelay(1)}><div className="flex flex-wrap gap-2 mt-4" role="tablist" aria-label="Template categories">
     {TEMPLATE_CATEGORIES.map(c=>(
       <button key={c} type="button" role="tab" aria-selected={category===c} onClick={()=>setCategory(c)}
         className={`rounded-full px-4 py-2 text-sm font-semibold transition ${category===c?"bg-gradient-to-r from-accent to-violet2 text-white shadow-glow":"border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60"}`}>
         {c}</button>))}
   </div></Reveal>
   <p className="text-sm text-muted-foreground mt-4" aria-live="polite">
     {list.length} template{list.length===1?"":"s"}{category!=="All"?` in ${category}`:""}</p>
   {list.length===0
     ?<div className="rounded-2xl border border-dashed border-border p-12 text-center mt-4">
        <p className="font-display font-bold text-lg">No templates match</p>
        <p className="text-sm text-muted-foreground mt-1">Try a different search or clear the filters.</p>
        <button type="button" className="mt-4 rounded-xl border border-border px-4 py-2 text-sm font-semibold hover:bg-muted"
          onClick={()=>{setQuery("");setCategory("All");setPlanFilter("all");setToneFilter("all")}}>Clear filters</button>
      </div>
     :<div className="grid gap-5 mt-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
       {list.map((t,ti)=>{
         const usable=canUseTemplate(plan,t.id);
         const isCurrent=ownData&&current===t.id;
         return <Reveal key={t.id} type="pop" delay={staggerDelay(ti%4)} className="h-full [&>*]:h-full"><article
           className={`group h-full overflow-hidden rounded-2xl border bg-card shadow-card2 transition duration-300 hover:-translate-y-1.5 hover:shadow-glow ${isCurrent?"border-accent/60 ring-1 ring-accent/40":"border-border"}`}>
           <div className="relative">
             <TemplateThumb t={t} data={ownData?data:undefined}/>
             <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur ${t.plan==="pro"?"bg-amber-400/90 text-amber-950":"bg-emerald-500/90 text-white"}`}>
               {t.plan==="pro"?<span className="inline-flex items-center gap-1"><Crown size={11}/>Premium</span>:"Free"}</span>
             {isCurrent&&<span className="absolute right-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-white inline-flex items-center gap-1"><Check size={11}/>Current</span>}
             <button type="button" onClick={()=>{trackTemplateEvent(t.id,"preview");setPreview(t)}} aria-label={`Preview ${t.name}`}
               className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition group-hover:bg-black/35 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:bg-black/35">
               <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg"><Eye size={15}/>Live Preview</span>
             </button>
           </div>
           <div className="p-5">
             <div className="flex items-start justify-between gap-3">
               <h3 className="font-display font-bold">{t.name}</h3>
               <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">{t.category}</span>
             </div>
             <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed line-clamp-2">{t.description}</p>
             <p className="text-xs text-muted-foreground mt-2">{t.tone==="dark"?"Dark":"Light"} · {t.audience}</p>
             <div className="flex gap-2 mt-4">
               <button type="button" onClick={()=>{trackTemplateEvent(t.id,"preview");setPreview(t)}}
                 className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted inline-flex items-center justify-center gap-1.5">
                 <Eye size={15}/>Preview</button>
               <button type="button" onClick={()=>{trackTemplateEvent(t.id,"selection");onUse(t)}} disabled={isCurrent}
                 className="flex-1 rounded-xl bg-gradient-to-r from-accent to-violet2 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 inline-flex items-center justify-center gap-1.5">
                 {!usable&&<Lock size={13}/>}{isCurrent?"In use":"Use Template"}</button>
             </div>
           </div>
         </article></Reveal>;
       })}
     </div>}
   {preview&&<TemplatePreviewModal t={preview} data={ownData?data:undefined}
     onClose={()=>setPreview(null)}
     onUse={(t)=>{trackTemplateEvent(t.id,"selection");setPreview(null);onUse(t)}}/>}
 </div>;
}
