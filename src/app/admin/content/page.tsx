"use client";
import React,{useCallback,useEffect,useState} from "react";
import Link from "next/link";
import {Star} from "lucide-react";
import {Card,useToast} from "@/components/ui/ui";
import {useApp} from "@/lib/store";
import {adminActions,fetchPortfolios,fetchTemplates,type AdminPortfolioRow,type AdminTemplateRow} from "@/lib/admin/data";
import {Badge,EmptyState,ErrorState,LoadingRows,inputClsAdmin} from "@/components/admin/ui";
import type {PlatformSettings} from "@/lib/platform";

export default function ContentPage(){
 const {settings,refreshPlatform}=useApp();
 const toast=useToast();
 const [draft,setDraft]=useState<PlatformSettings|null>(null);
 const [featured,setFeatured]=useState<AdminPortfolioRow[]>([]);
 const [templates,setTemplates]=useState<AdminTemplateRow[]>([]);
 const [error,setError]=useState<string|null>(null);
 const [busy,setBusy]=useState<string|null>(null);
 useEffect(()=>{setDraft(structuredClone(settings))},[settings]);
 const load=useCallback(async()=>{
   try{
     const [p,t]=await Promise.all([fetchPortfolios({featured:true,perPage:50}),fetchTemplates()]);
     setFeatured(p.rows);setTemplates(t);
   }catch(e:any){setError(e.message)}
 },[]);
 useEffect(()=>{void load()},[load]);
 const save=async(key:keyof PlatformSettings)=>{
   if(!draft)return;
   setBusy(key);
   try{await adminActions.setSetting(key,(draft as any)[key]);await refreshPlatform();toast("Content saved — live on the landing page.")}
   catch(e:any){toast(e.message,"err")}
   setBusy(null);
 };
 if(error)return <ErrorState message={error} onRetry={()=>void load()}/>;
 if(!draft)return <LoadingRows rows={5}/>;
 const saveBar=(key:keyof PlatformSettings)=>(
   <div className="flex gap-2 mt-4">
     <button type="button" disabled={busy!==null} onClick={()=>void save(key)}
       className="rounded-xl bg-gradient-to-r from-accent to-violet2 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
       {busy===key?"Saving…":"Save"}</button>
     <button type="button" disabled={busy!==null} onClick={()=>setDraft(structuredClone(settings))}
       className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted disabled:opacity-50">Cancel</button>
   </div>);
 return <div className="space-y-5 max-w-4xl">
   <Card className="p-5 space-y-4">
     <div><h2 className="font-display font-bold text-lg">Landing announcement</h2>
       <p className="text-sm text-muted-foreground mt-0.5">Shown as a banner at the top of the landing page. Plain text only — no HTML or code.</p></div>
     <label className="block text-sm font-medium">Announcement text
       <input value={draft.announcement.text} maxLength={300}
         onChange={e=>setDraft({...draft,announcement:{...draft.announcement,text:e.target.value}})}
         placeholder="e.g. New templates just launched — try Cosmic Motion free!"
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     <label className="flex items-center gap-2 text-sm font-medium">
       <input type="checkbox" checked={draft.announcement.visible}
         onChange={e=>setDraft({...draft,announcement:{...draft.announcement,visible:e.target.checked}})}
         className="w-4 h-4 accent-[#7C3AED]"/>Show announcement</label>
     {draft.announcement.visible&&draft.announcement.text&&
       <div className="rounded-xl bg-gradient-to-r from-accent to-violet2 px-4 py-2.5 text-center text-sm font-semibold text-white" aria-label="Announcement preview">
         {draft.announcement.text}</div>}
     {saveBar("announcement")}
   </Card>

   <Card className="p-5 space-y-4">
     <div><h2 className="font-display font-bold text-lg">Platform description & branding</h2>
       <p className="text-sm text-muted-foreground mt-0.5">Name and description appear on the landing page and footer.</p></div>
     <label className="block text-sm font-medium">Platform name
       <input value={draft.general.name}
         onChange={e=>setDraft({...draft,general:{...draft.general,name:e.target.value}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     <label className="block text-sm font-medium">Description
       <textarea value={draft.general.description} rows={3}
         onChange={e=>setDraft({...draft,general:{...draft.general,description:e.target.value}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     <label className="block text-sm font-medium">Contact email
       <input value={draft.general.contact_email} type="email"
         onChange={e=>setDraft({...draft,general:{...draft.general,contact_email:e.target.value}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     {saveBar("general")}
     <div className="border-t border-border pt-4 space-y-4">
       <label className="block text-sm font-medium">Logo URL (https, optional)
         <input value={draft.branding.logo_url}
           onChange={e=>setDraft({...draft,branding:{...draft.branding,logo_url:e.target.value}})}
           placeholder="https://…/logo.png" className={`${inputClsAdmin} w-full mt-1.5`}/></label>
       {draft.branding.logo_url&&<img src={draft.branding.logo_url} alt="Logo preview" className="h-10 object-contain"/>}
       <label className="block text-sm font-medium">Accent colour (hex, optional)
         <span className="flex items-center gap-2 mt-1.5">
           <input type="color" aria-label="Accent colour" value={/^#[0-9a-fA-F]{6}$/.test(draft.branding.accent)?draft.branding.accent:"#7C3AED"}
             onChange={e=>setDraft({...draft,branding:{...draft.branding,accent:e.target.value}})}
             className="w-12 h-10 rounded-lg bg-card border border-border cursor-pointer"/>
           <input value={draft.branding.accent} placeholder="#7C3AED"
             onChange={e=>setDraft({...draft,branding:{...draft.branding,accent:e.target.value}})}
             className={`${inputClsAdmin} flex-1`}/></span></label>
       {saveBar("branding")}
     </div>
   </Card>

   <Card className="p-5 space-y-4">
     <div><h2 className="font-display font-bold text-lg">Showcase</h2>
       <p className="text-sm text-muted-foreground mt-0.5">Featured content shown on the landing page.</p></div>
     <label className="flex items-center gap-2 text-sm font-medium">
       <input type="checkbox" checked={draft.showcase.featured_portfolios_enabled}
         onChange={e=>setDraft({...draft,showcase:{...draft.showcase,featured_portfolios_enabled:e.target.checked}})}
         className="w-4 h-4 accent-[#7C3AED]"/>Show featured portfolios</label>
     <label className="flex items-center gap-2 text-sm font-medium">
       <input type="checkbox" checked={draft.showcase.featured_templates_enabled}
         onChange={e=>setDraft({...draft,showcase:{...draft.showcase,featured_templates_enabled:e.target.checked}})}
         className="w-4 h-4 accent-[#7C3AED]"/>Show featured templates</label>
     {saveBar("showcase")}
     <div className="border-t border-border pt-4">
       <h3 className="font-display font-bold">Featured portfolios</h3>
       {featured.length===0
         ?<p className="text-sm text-muted-foreground mt-2">None yet — feature published portfolios from the
           {" "}<Link href="/admin/portfolios" className="text-accent font-semibold hover:underline">Portfolios</Link> page.</p>
         :<ul className="mt-3 space-y-2">{featured.map(p=>
           <li key={p.user_id} className="flex items-center gap-2 text-sm">
             <Star size={14} className="text-amber-500"/>
             <Link href={`/p/${p.slug}`} target="_blank" className="font-semibold hover:text-accent">{p.name}</Link>
             <span className="text-muted-foreground">/p/{p.slug} · {p.views} views</span>
             <span className="flex-1"/>
             <button type="button" disabled={busy!==null}
               className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted disabled:opacity-50"
               onClick={async()=>{setBusy("unfeature");
                 try{await adminActions.setFeatured(p.user_id,false);toast("Removed from showcase.");await load()}
                 catch(e:any){toast(e.message,"err")}setBusy(null)}}>Unfeature</button>
           </li>)}</ul>}
       <h3 className="font-display font-bold mt-6">Featured templates</h3>
       <div className="flex flex-wrap gap-2 mt-3">
         {templates.filter(t=>t.featured).map(t=><Badge key={t.id} tone="violet">{t.name}</Badge>)}
         {templates.every(t=>!t.featured)&&<p className="text-sm text-muted-foreground">None yet — feature templates from the
           {" "}<Link href="/admin/templates" className="text-accent font-semibold hover:underline">Templates</Link> page.</p>}
       </div>
     </div>
   </Card>
 </div>;
}
