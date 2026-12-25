"use client";
import React,{useCallback,useEffect,useState} from "react";
import Link from "next/link";
import {Search} from "lucide-react";
import {Card,useToast} from "@/components/ui/ui";
import {adminActions,fetchReports,type ReportRow} from "@/lib/admin/data";
import {Badge,ConfirmAction,EmptyState,ErrorState,LoadingRows,Pagination,fmtDateTime,inputClsAdmin,statusTone} from "@/components/admin/ui";

const STATUSES=[["","All statuses"],["new","New"],["reviewing","Reviewing"],["resolved","Resolved"],["dismissed","Dismissed"]];
export default function ReportsPage(){
 const toast=useToast();
 const [status,setStatus]=useState("");const [q,setQ]=useState("");const [page,setPage]=useState(1);
 const [rows,setRows]=useState<ReportRow[]|null>(null);const [total,setTotal]=useState(0);
 const [error,setError]=useState<string|null>(null);
 const [confirm,setConfirm]=useState<any>(null);const [busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
   setError(null);
   try{const r=await fetchReports({status,q,page});setRows(r.rows);setTotal(r.total)}
   catch(e:any){setError(e.message)}
 },[status,q,page]);
 useEffect(()=>{const t=setTimeout(()=>void load(),250);return()=>clearTimeout(t)},[load]);
 const run=async(fn:()=>Promise<void>,ok:string)=>{
   setBusy(true);
   try{await fn();toast(ok);setConfirm(null);await load()}
   catch(e:any){toast(e.message,"err")}
   setBusy(false);
 };
 if(error)return <ErrorState message={error} onRetry={()=>void load()}/>;
 return <div className="space-y-4">
   <p className="text-sm text-muted-foreground">
     Moderation queue. Reports never unpublish anything automatically — review first, then act.
     Unpublishing preserves the owner’s content.
   </p>
   <div className="flex flex-wrap gap-3">
     <label className="relative flex-1 min-w-[220px]"><span className="sr-only">Search reports</span>
       <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"/>
       <input value={q} onChange={e=>{setQ(e.target.value);setPage(1)}} placeholder="Search slug, reporter or details…"
         className={`${inputClsAdmin} w-full pl-10`}/></label>
     <select aria-label="Report status" value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}} className={inputClsAdmin}>
       {STATUSES.map(([v,l])=><option key={v} value={v}>{l}</option>)}
     </select>
   </div>
   {!rows?<LoadingRows/>:rows.length===0
     ?<EmptyState title="No reports" body="Portfolio reports from public pages will appear here."/>
     :<div className="space-y-3">{rows.map(r=>
       <Card key={r.id} className="p-5">
         <div className="flex flex-wrap items-center gap-2">
           <Link href={`/p/${r.slug}`} target="_blank" className="font-display font-bold hover:text-accent">/p/{r.slug}</Link>
           <Badge tone="amber">{r.reason}</Badge>
           <Badge tone={statusTone(r.status)}>{r.status}</Badge>
           <span className="text-xs text-muted-foreground">{fmtDateTime(r.created_at)} · reported by {r.reporter_email||"anonymous"}</span>
         </div>
         {r.details&&<p className="text-sm text-muted-foreground mt-2 leading-relaxed">{r.details}</p>}
         {r.resolution&&<p className="text-xs text-muted-foreground mt-2">Resolution: {r.resolution}</p>}
         <div className="flex flex-wrap gap-2 mt-4">
           {STATUSES.slice(1).map(([v,l])=>
             <button key={v} type="button" disabled={busy||r.status===v}
               className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-40"
               onClick={()=>void run(()=>adminActions.updateReport(r.id,v,r.resolution),`Report marked ${l}.`)}>
               Mark {l}</button>)}
           {r.portfolio_user&&<button type="button" disabled={busy}
             className="rounded-lg border border-red-500/40 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-300 hover:bg-red-500/10 disabled:opacity-50"
             onClick={()=>setConfirm({title:"Unpublish this portfolio?",label:"Unpublish",danger:true,reason:true,
               body:`/p/${r.slug} goes offline. The owner's content is preserved and the reason is audit-logged. This report is then marked Resolved.`,
               run:async(reason:string)=>run(async()=>{
                 await adminActions.unpublish(r.portfolio_user!,reason||`Report: ${r.reason}`);
                 await adminActions.updateReport(r.id,"resolved",reason||"Unpublished after report review");
               },"Portfolio unpublished and report resolved.")})}>
             Unpublish portfolio</button>}
         </div>
       </Card>)}
       <Pagination page={page} pages={Math.max(1,Math.ceil(total/10))} total={total} onPage={setPage}/>
     </div>}
   <ConfirmAction open={!!confirm} title={confirm?.title??""} body={confirm?.body??""}
     confirmLabel={confirm?.label} danger={confirm?.danger} withReason={confirm?.reason} busy={busy}
     onCancel={()=>setConfirm(null)} onConfirm={r=>confirm&&void confirm.run(r)}/>
 </div>;
}
