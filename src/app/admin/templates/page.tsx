"use client";
import React,{Suspense,useCallback,useEffect,useState} from "react";
import {useSearchParams} from "next/navigation";
import {Search,Star,ArrowUp,ArrowDown,X,Eye} from "lucide-react";
import {Card,useToast} from "@/components/ui/ui";
import {TEMPLATE_CATEGORIES,templateMeta,type TemplateMeta} from "@/types";
import {adminActions,fetchTemplates,type AdminTemplateRow} from "@/lib/admin/data";
import {conversionRate} from "@/lib/admin/logic";
import {Badge,EmptyState,ErrorState,LoadingRows,fmtDate,inputClsAdmin} from "@/components/admin/ui";
import {TemplateThumb,TemplatePreviewModal} from "@/components/templates/Gallery";

function TemplatesInner(){
 const params=useSearchParams();
 const toast=useToast();
 const [q,setQ]=useState(params.get("q")??"");
 const [rows,setRows]=useState<AdminTemplateRow[]|null>(null);
 const [error,setError]=useState<string|null>(null);
 const [edit,setEdit]=useState<AdminTemplateRow|null>(null);
 const [preview,setPreview]=useState<TemplateMeta|null>(null);
 const [busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
   setError(null);
   try{setRows(await fetchTemplates())}catch(e:any){setError(e.message)}
 },[]);
 useEffect(()=>{void load()},[load]);
 const save=async(t:AdminTemplateRow,ok:string)=>{
   setBusy(true);
   try{await adminActions.updateTemplate(t);toast(ok);setEdit(null);await load()}
   catch(e:any){toast(e.message,"err")}
   setBusy(false);
 };
 const move=async(t:AdminTemplateRow,dir:-1|1)=>{
   if(!rows)return;
   const sorted=[...rows].sort((a,b)=>a.sort_order-b.sort_order);
   const i=sorted.findIndex(x=>x.id===t.id);const j=i+dir;
   if(j<0||j>=sorted.length)return;
   const other=sorted[j];
   await save({...t,sort_order:other.sort_order},"Template order updated.");
   try{await adminActions.updateTemplate({...other,sort_order:t.sort_order});await load()}catch{}
 };
 if(error)return <ErrorState message={error} onRetry={()=>void load()}/>;
 const list=(rows??[]).filter(t=>(t.name+t.category+t.id).toLowerCase().includes(q.toLowerCase()));
 return <div className="space-y-4">
   <div className="flex flex-wrap items-center gap-3">
     <label className="relative flex-1 min-w-[220px]"><span className="sr-only">Search templates</span>
       <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"/>
       <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search templates…"
         className={`${inputClsAdmin} w-full pl-10`}/></label>
     <p className="text-sm text-muted-foreground">Disabling a template blocks new selections only — published portfolios keep rendering.</p>
   </div>
   {!rows?<LoadingRows/>:list.length===0
     ?<EmptyState title="No templates match"/>
     :<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
       {list.map(t=>{const meta=templateMeta(t.id);const conv=conversionRate(t.previews,t.selections);return (
         <Card key={t.id} className="overflow-hidden">
           <div className="relative">
             {t.thumbnail_url
               ?<img src={t.thumbnail_url} alt={`${t.name} thumbnail`} className="h-44 w-full object-cover"/>
               :<TemplateThumb t={meta} height={176}/>}
             <span className="absolute left-3 top-3"><Badge tone={t.plan==="pro"?"amber":"green"}>{t.plan==="pro"?"Premium":"Free"}</Badge></span>
             {t.featured&&<span className="absolute right-3 top-3"><Badge tone="violet"><Star size={11}/>Featured</Badge></span>}
           </div>
           <div className="p-5">
             <div className="flex items-start justify-between gap-2">
               <h3 className="font-display font-bold">{t.name}</h3>
               <Badge>{t.category}</Badge>
             </div>
             <p className="text-xs text-muted-foreground mt-1 font-mono2">{t.id}</p>
             <dl className="grid grid-cols-4 gap-2 text-center mt-4 text-sm">
               {[["Using",t.portfolios],["Published",t.published],["Previews",t.previews],["Chosen",t.selections]].map(([k,v])=>
                 <div key={k as string} className="rounded-xl bg-muted/60 py-2">
                   <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{k}</dt>
                   <dd className="font-display font-bold">{v}</dd></div>)}
             </dl>
             <p className="text-xs text-muted-foreground mt-2">
               {conv===null?"Preview → selection conversion needs 10+ previews.":`Preview → selection conversion: ${conv}%`}
             </p>
             <div className="flex flex-wrap gap-1.5 mt-4">
               <button type="button" onClick={()=>setPreview(meta)}
                 className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted">
                 <Eye size={13}/>Preview</button>
               <button type="button" onClick={()=>setEdit({...t})}
                 className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted">Edit</button>
               <button type="button" disabled={busy} onClick={()=>void save({...t,featured:!t.featured},t.featured?"Template unfeatured.":"Template featured.")}
                 className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-50">
                 {t.featured?"Unfeature":"Feature"}</button>
               <button type="button" disabled={busy} onClick={()=>void save({...t,active:!t.active},t.active?"Template disabled for new selections.":"Template enabled.")}
                 className={`rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50 ${t.active?"border-red-500/40 text-red-600 dark:text-red-300 hover:bg-red-500/10":"border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10"}`}>
                 {t.active?"Disable":"Enable"}</button>
               <span className="inline-flex gap-1 ml-auto">
                 <button type="button" aria-label={`Move ${t.name} up`} disabled={busy} onClick={()=>void move(t,-1)}
                   className="grid place-items-center w-8 h-8 rounded-lg border border-border hover:bg-muted disabled:opacity-50"><ArrowUp size={14}/></button>
                 <button type="button" aria-label={`Move ${t.name} down`} disabled={busy} onClick={()=>void move(t,1)}
                   className="grid place-items-center w-8 h-8 rounded-lg border border-border hover:bg-muted disabled:opacity-50"><ArrowDown size={14}/></button>
               </span>
             </div>
             {!t.active&&<p className="text-xs text-amber-700 dark:text-amber-300 mt-3">Disabled for new selections. Existing published portfolios are unaffected.</p>}
           </div>
         </Card>)})}
     </div>}
   {preview&&<TemplatePreviewModal t={preview} onClose={()=>setPreview(null)}/>}
   {edit&&<div className="ui-overlay fixed inset-0 z-[115] bg-black/60 p-4 grid place-items-center" role="dialog" aria-modal="true" aria-label={`Edit ${edit.name}`}>
     <Card className="w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
       <div className="flex items-start gap-3">
         <h3 className="font-display font-bold text-lg flex-1">Edit template</h3>
         <button type="button" onClick={()=>setEdit(null)} aria-label="Close" className="p-2 rounded-lg hover:bg-muted"><X size={18}/></button>
       </div>
       <div className="space-y-4 mt-4">
         <label className="block text-sm font-medium">Name
           <input value={edit.name} onChange={e=>setEdit({...edit,name:e.target.value})}
             className={`${inputClsAdmin} w-full mt-1.5`}/></label>
         <label className="block text-sm font-medium">Description
           <textarea value={edit.description} onChange={e=>setEdit({...edit,description:e.target.value})} rows={3}
             className={`${inputClsAdmin} w-full mt-1.5`}/></label>
         <div className="grid grid-cols-2 gap-3">
           <label className="block text-sm font-medium">Category
             <select value={edit.category} onChange={e=>setEdit({...edit,category:e.target.value})}
               className={`${inputClsAdmin} w-full mt-1.5`}>
               {TEMPLATE_CATEGORIES.filter(c=>c!=="All").map(c=><option key={c} value={c}>{c}</option>)}
             </select></label>
           <label className="block text-sm font-medium">Plan
             <select value={edit.plan} onChange={e=>setEdit({...edit,plan:e.target.value as any})}
               className={`${inputClsAdmin} w-full mt-1.5`}>
               <option value="free">Free</option><option value="pro">Premium</option>
             </select></label>
         </div>
         <label className="block text-sm font-medium">Thumbnail URL (optional, https)
           <input value={edit.thumbnail_url} onChange={e=>setEdit({...edit,thumbnail_url:e.target.value})}
             placeholder="Leave empty to use the live rendered preview"
             className={`${inputClsAdmin} w-full mt-1.5`}/></label>
         <label className="flex items-center gap-2 text-sm font-medium">
           <input type="checkbox" checked={edit.featured} onChange={e=>setEdit({...edit,featured:e.target.checked})}
             className="w-4 h-4 accent-[#7C3AED]"/>Featured template</label>
         <label className="flex items-center gap-2 text-sm font-medium">
           <input type="checkbox" checked={edit.active} onChange={e=>setEdit({...edit,active:e.target.checked})}
             className="w-4 h-4 accent-[#7C3AED]"/>Enabled for new selections</label>
       </div>
       <div className="flex gap-3 mt-6 justify-end">
         <button type="button" onClick={()=>setEdit(null)} className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted">Cancel</button>
         <button type="button" disabled={busy} onClick={()=>void save(edit,"Template saved.")}
           className="rounded-xl bg-gradient-to-r from-accent to-violet2 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
           {busy?"Saving…":"Save template"}</button>
       </div>
       <p className="text-xs text-muted-foreground mt-4">
         New layout components are registered in code (src/types/index.ts registry + a renderer in
         PortfolioView) and seeded with a migration — see README “Adding a template”.
       </p>
     </Card>
   </div>}
 </div>;
}
export default function TemplatesAdminPage(){return <Suspense fallback={<LoadingRows/>}><TemplatesInner/></Suspense>}
