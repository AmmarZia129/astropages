"use client";
import React,{Suspense,useCallback,useEffect,useState} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {Search,Star,Eye} from "lucide-react";
import {useToast} from "@/components/ui/ui";
import {TEMPLATES,templateMeta} from "@/types";
import {adminActions,fetchPortfolios,type AdminPortfolioRow} from "@/lib/admin/data";
import {Badge,ConfirmAction,EmptyState,ErrorState,LoadingRows,Pagination,TableWrap,Td,Th,fmtDate,inputClsAdmin,statusTone} from "@/components/admin/ui";

function PortfoliosInner(){
 const params=useSearchParams();
 const toast=useToast();
 const [q,setQ]=useState(params.get("q")??"");
 const [owner,setOwner]=useState(params.get("owner")??"");
 const [status,setStatus]=useState("");const [template,setTemplate]=useState("");
 const [featuredOnly,setFeaturedOnly]=useState(false);
 const [page,setPage]=useState(1);
 const [rows,setRows]=useState<AdminPortfolioRow[]|null>(null);const [total,setTotal]=useState(0);
 const [error,setError]=useState<string|null>(null);
 const [confirm,setConfirm]=useState<any>(null);const [busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
   setError(null);
   try{const r=await fetchPortfolios({q,owner,status,template,featured:featuredOnly,page,perPage:10});
     setRows(r.rows);setTotal(r.total)}
   catch(e:any){setError(e.message)}
 },[q,owner,status,template,featuredOnly,page]);
 useEffect(()=>{const t=setTimeout(()=>void load(),250);return()=>clearTimeout(t)},[load]);
 const run=async(fn:()=>Promise<void>,ok:string)=>{
   setBusy(true);
   try{await fn();toast(ok);setConfirm(null);await load()}
   catch(e:any){toast(e.message,"err")}
   setBusy(false);
 };
 if(error)return <ErrorState message={error} onRetry={()=>void load()}/>;
 return <div className="space-y-4">
   <div className="flex flex-wrap gap-3">
     <label className="relative flex-1 min-w-[200px]"><span className="sr-only">Search portfolios</span>
       <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"/>
       <input value={q} onChange={e=>{setQ(e.target.value);setPage(1)}} placeholder="Search name or slug…"
         className={`${inputClsAdmin} w-full pl-10`}/></label>
     <input value={owner} onChange={e=>{setOwner(e.target.value);setPage(1)}} placeholder="Owner name or email"
       aria-label="Filter by owner" className={inputClsAdmin}/>
     <select aria-label="Status" value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}} className={inputClsAdmin}>
       <option value="">Published & drafts</option><option value="published">Published</option><option value="draft">Drafts</option>
     </select>
     <select aria-label="Template" value={template} onChange={e=>{setTemplate(e.target.value);setPage(1)}} className={inputClsAdmin}>
       <option value="">All templates</option>
       {TEMPLATES.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
     </select>
     <label className="inline-flex items-center gap-2 text-sm font-medium">
       <input type="checkbox" checked={featuredOnly} onChange={e=>{setFeaturedOnly(e.target.checked);setPage(1)}}
         className="w-4 h-4 accent-[#7C3AED]"/>Featured only</label>
   </div>
   {!rows?<LoadingRows/>:rows.length===0
     ?<EmptyState title="No portfolios match" body="Drafts are private and never shown publicly; they appear here for moderation only."/>
     :<>
       <TableWrap><thead><tr>
         <Th>Portfolio</Th><Th>Owner</Th><Th>Slug</Th><Th>Template</Th><Th>Status</Th><Th>Views</Th><Th>Created</Th><Th>Updated</Th><Th>Actions</Th>
       </tr></thead><tbody>
         {rows.map(p=><tr key={p.user_id} className="hover:bg-muted/40">
           <Td className="font-semibold">{p.name||"—"}{p.featured&&<Star size={14} className="inline ml-1.5 text-amber-500" aria-label="Featured"/>}</Td>
           <Td><span className="block">{p.owner_name||"—"}</span>
             <span className="block text-xs text-muted-foreground">{p.owner_email}</span></Td>
           <Td>{p.slug?`/p/${p.slug}`:"—"}</Td>
           <Td>{templateMeta(p.template).name}</Td>
           <Td><Badge tone={statusTone(p.published?"published":"draft")}>{p.published?"Published":"Draft"}</Badge></Td>
           <Td>{p.published?p.views:"—"}</Td>
           <Td>{fmtDate(p.created_at)}</Td>
           <Td>{fmtDate(p.updated_at)}</Td>
           <Td><div className="flex flex-wrap gap-1.5">
             {p.published&&p.slug&&<Link href={`/p/${p.slug}`} target="_blank"
               className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-muted">
               <Eye size={13}/>Preview</Link>}
             {p.published&&<button type="button"
               className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-muted"
               onClick={()=>void run(()=>adminActions.setFeatured(p.user_id,!p.featured),
                 p.featured?"Removed from featured showcase.":"Featured on the landing showcase.")}>
               {p.featured?"Unfeature":"Feature"}</button>}
             {p.published&&<button type="button"
               className="rounded-lg border border-red-500/40 px-2.5 py-1.5 text-xs font-semibold text-red-600 dark:text-red-300 hover:bg-red-500/10"
               onClick={()=>setConfirm({title:"Unpublish portfolio?",label:"Unpublish",danger:true,reason:true,
                 body:`/p/${p.slug} goes offline immediately. The owner's draft and content are preserved untouched and can be re-published later (unless the account is suspended). The reason is recorded in the audit log.`,
                 run:(r:string)=>run(()=>adminActions.unpublish(p.user_id,r),"Portfolio unpublished. Content preserved.")})}>
               Unpublish</button>}
           </div></Td>
         </tr>)}
       </tbody></TableWrap>
       <Pagination page={page} pages={Math.max(1,Math.ceil(total/10))} total={total} onPage={setPage}/>
     </>}
   <ConfirmAction open={!!confirm} title={confirm?.title??""} body={confirm?.body??""}
     confirmLabel={confirm?.label} danger={confirm?.danger} withReason={confirm?.reason} busy={busy}
     onCancel={()=>setConfirm(null)} onConfirm={r=>confirm&&void confirm.run(r)}/>
 </div>;
}
export default function PortfoliosPage(){return <Suspense fallback={<LoadingRows/>}><PortfoliosInner/></Suspense>}
