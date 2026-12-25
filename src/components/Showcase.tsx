"use client";
import React,{useEffect,useState} from "react";
import Link from "next/link";
import {Star,ArrowRight} from "lucide-react";
import {useApp} from "@/lib/store";
import {browserClient} from "@/lib/supabase/client";
import {demoMode,fetchPortfolios,fetchTemplates} from "@/lib/admin/data";
import {templateMeta} from "@/types";
import {Card} from "@/components/ui/ui";
import Reveal from "@/components/Reveal";
import {staggerDelay} from "@/lib/reveal";

/** Landing announcement bar (Admin > Content). Plain text only. */
export function AnnouncementBar(){
 const {settings}=useApp();
 if(!settings.announcement.visible||!settings.announcement.text.trim())return null;
 return <div className="bg-gradient-to-r from-accent to-violet2 px-4 py-2.5 text-center text-sm font-semibold text-white" role="status">
   {settings.announcement.text}</div>;
}

/** Featured portfolios + templates showcase (Admin > Content / Portfolios /
 *  Templates). Hidden when the feature flag or showcase toggles are off,
 *  or when nothing is featured yet. */
export default function Showcase(){
 const {settings,flags}=useApp();
 const [portfolios,setPortfolios]=useState<{slug:string;name:string;title:string;template:string}[]>([]);
 const [templates,setTemplates]=useState<{id:string;name:string}[]>([]);
 useEffect(()=>{
   if(!flags.featured_showcase)return;
   (async()=>{
     try{
       if(settings.showcase.featured_portfolios_enabled){
         if(demoMode){
           const r=await fetchPortfolios({featured:true,perPage:6});
           setPortfolios(r.rows.map(p=>({slug:p.slug,name:p.name,title:"",template:p.template})));
         }else{
           const sb=browserClient();
           if(sb){
             const {data}=await sb.from("published_portfolios")
               .select("slug,snapshot").eq("featured",true)
               .order("published_at",{ascending:false}).limit(6);
             setPortfolios((data??[]).map((r:any)=>({slug:r.slug,
               name:r.snapshot?.name??r.slug,title:r.snapshot?.title??"",
               template:r.snapshot?.template??""})));
           }
         }
       }
       if(settings.showcase.featured_templates_enabled){
         const t=await fetchTemplates();
         setTemplates(t.filter(x=>x.featured&&x.active).slice(0,6).map(x=>({id:x.id,name:x.name})));
       }
     }catch{/* showcase is optional decoration; never break the landing */}
   })();
 },[flags.featured_showcase,settings.showcase]);
 if(!flags.featured_showcase)return null;
 if(portfolios.length===0&&templates.length===0)return null;
 return <section className="mx-auto max-w-7xl overflow-x-clip px-5 py-20" aria-label="Featured showcase">
   <Reveal type="rise"><div className="mx-auto mb-12 max-w-2xl text-center">
     <p className="text-xs font-bold uppercase tracking-[.3em] text-accent">Showcase</p>
     <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Featured on AstroPages</h2>
   </div></Reveal>
   {portfolios.length>0&&<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
     {portfolios.map((p,i)=>
       <Reveal key={p.slug} type="pop" delay={staggerDelay(i)} className="h-full [&>*]:block [&>*]:h-full"><Link href={`/p/${p.slug}`}>
         <Card className="p-6 h-full transition hover:-translate-y-1 hover:border-accent/40">
           <Star size={18} className="text-amber-500"/>
           <h3 className="font-display font-bold text-lg mt-3">{p.name}</h3>
           {p.title&&<p className="text-sm text-muted2 mt-1">{p.title}</p>}
           <p className="text-sm font-semibold text-accent mt-4 inline-flex items-center gap-1">
             View portfolio <ArrowRight size={14}/></p>
           <p className="text-xs text-muted2 mt-1">{templateMeta(p.template).name} template</p>
         </Card></Link></Reveal>)}
   </div>}
   {templates.length>0&&<div className="flex flex-wrap justify-center gap-2.5 mt-8">
     {templates.map(t=>
       <Link key={t.id} href={`/p/demo-${t.id}`}
         className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:border-accent/50">
         ★ {t.name}</Link>)}
   </div>}
 </section>;
}
