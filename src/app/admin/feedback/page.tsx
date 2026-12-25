"use client";
import React,{useCallback,useEffect,useState} from "react";
import {Search} from "lucide-react";
import {Card,useToast} from "@/components/ui/ui";
import {adminActions,fetchFeedback,type FeedbackRow} from "@/lib/admin/data";
import {Badge,EmptyState,ErrorState,LoadingRows,Pagination,fmtDateTime,inputClsAdmin,statusTone} from "@/components/admin/ui";

const STATUSES=[["","All statuses"],["new","New"],["reviewing","Reviewing"],["planned","Planned"],["completed","Completed"]];
const CATEGORIES=[["","All categories"],["bug","Bug"],["feature","Feature"],["template","Template"],["general","General"]];
export default function FeedbackAdminPage(){
 const toast=useToast();
 const [status,setStatus]=useState("");const [category,setCategory]=useState("");
 const [q,setQ]=useState("");const [page,setPage]=useState(1);
 const [rows,setRows]=useState<FeedbackRow[]|null>(null);const [total,setTotal]=useState(0);
 const [error,setError]=useState<string|null>(null);const [busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
   setError(null);
   try{const r=await fetchFeedback({status,category,q,page});setRows(r.rows);setTotal(r.total)}
   catch(e:any){setError(e.message)}
 },[status,category,q,page]);
 useEffect(()=>{const t=setTimeout(()=>void load(),250);return()=>clearTimeout(t)},[load]);
 const setStatusFor=async(f:FeedbackRow,s:string)=>{
   setBusy(true);
   try{await adminActions.updateFeedback(f.id,s);toast(`Feedback marked ${s}.`);await load()}
   catch(e:any){toast(e.message,"err")}
   setBusy(false);
 };
 if(error)return <ErrorState message={error} onRetry={()=>void load()}/>;
 return <div className="space-y-4">
   <p className="text-sm text-muted-foreground">Feedback is private — visible only to the sender and admins.</p>
   <div className="flex flex-wrap gap-3">
     <label className="relative flex-1 min-w-[220px]"><span className="sr-only">Search feedback</span>
       <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"/>
       <input value={q} onChange={e=>{setQ(e.target.value);setPage(1)}} placeholder="Search subject or message…"
         className={`${inputClsAdmin} w-full pl-10`}/></label>
     <select aria-label="Feedback status" value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}} className={inputClsAdmin}>
       {STATUSES.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
     <select aria-label="Feedback category" value={category} onChange={e=>{setCategory(e.target.value);setPage(1)}} className={inputClsAdmin}>
       {CATEGORIES.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
   </div>
   {!rows?<LoadingRows/>:rows.length===0
     ?<EmptyState title="No feedback" body="Messages from the dashboard feedback form will appear here."/>
     :<div className="space-y-3">{rows.map(f=>
       <Card key={f.id} className="p-5">
         <div className="flex flex-wrap items-center gap-2">
           <p className="font-display font-bold">{f.subject||"(no subject)"}</p>
           <Badge tone="cyan">{f.category}</Badge>
           <Badge tone={statusTone(f.status)}>{f.status}</Badge>
           <span className="text-xs text-muted-foreground">{fmtDateTime(f.created_at)} · {f.user_email??f.user_id.slice(0,8)}</span>
         </div>
         <p className="text-sm text-muted-foreground mt-2 leading-relaxed whitespace-pre-wrap">{f.message}</p>
         <div className="flex flex-wrap gap-2 mt-4">
           {STATUSES.slice(1).map(([v,l])=>
             <button key={v} type="button" disabled={busy||f.status===v}
               className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-40"
               onClick={()=>void setStatusFor(f,v)}>Mark {l}</button>)}
         </div>
       </Card>)}
       <Pagination page={page} pages={Math.max(1,Math.ceil(total/10))} total={total} onPage={setPage}/>
     </div>}
 </div>;
}
