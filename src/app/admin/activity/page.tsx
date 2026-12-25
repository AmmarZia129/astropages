"use client";
import React,{useCallback,useEffect,useState} from "react";
import {Search} from "lucide-react";
import {fetchAudit,type AuditRow} from "@/lib/admin/data";
import {Badge,EmptyState,ErrorState,LoadingRows,Pagination,TableWrap,Td,Th,fmtDateTime,inputClsAdmin} from "@/components/admin/ui";

const ACTIONS=[["","All actions"],["user.","User changes"],["upgrade.","Upgrade decisions"],
 ["portfolio.","Portfolio moderation"],["template.","Template changes"],["settings.","Settings"],
 ["feature_flag.","Feature flags"],["report.","Reports"],["feedback.","Feedback"]];
export default function ActivityPage(){
 const [q,setQ]=useState("");const [action,setAction]=useState("");const [page,setPage]=useState(1);
 const [rows,setRows]=useState<AuditRow[]|null>(null);const [total,setTotal]=useState(0);
 const [error,setError]=useState<string|null>(null);
 const load=useCallback(async()=>{
   setError(null);
   try{const r=await fetchAudit({q,action,page});setRows(r.rows);setTotal(r.total)}
   catch(e:any){setError(e.message)}
 },[q,action,page]);
 useEffect(()=>{const t=setTimeout(()=>void load(),250);return()=>clearTimeout(t)},[load]);
 if(error)return <ErrorState message={error} onRetry={()=>void load()}/>;
 return <div className="space-y-4">
   <p className="text-sm text-muted-foreground">
     Immutable audit trail of admin actions — actor, action, target, reason and timestamp.
     Entries cannot be edited or deleted from this panel, and never contain secrets.
   </p>
   <div className="flex flex-wrap gap-3">
     <label className="relative flex-1 min-w-[220px]"><span className="sr-only">Search activity</span>
       <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"/>
       <input value={q} onChange={e=>{setQ(e.target.value);setPage(1)}} placeholder="Search action, actor or target…"
         className={`${inputClsAdmin} w-full pl-10`}/></label>
     <select aria-label="Action type" value={action} onChange={e=>{setAction(e.target.value);setPage(1)}} className={inputClsAdmin}>
       {ACTIONS.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
   </div>
   {!rows?<LoadingRows/>:rows.length===0
     ?<EmptyState title="No activity recorded" body="Admin actions will be logged here automatically."/>
     :<>
       <TableWrap><thead><tr><Th>When</Th><Th>Actor</Th><Th>Action</Th><Th>Target</Th><Th>Details</Th><Th>Reason</Th></tr></thead><tbody>
         {rows.map(a=><tr key={a.id} className="hover:bg-muted/40">
           <Td className="whitespace-nowrap">{fmtDateTime(a.created_at)}</Td>
           <Td>{a.actor_email||"—"}</Td>
           <Td><Badge tone={a.action.endsWith(".failed")?"red":"cyan"}>{a.action}</Badge></Td>
           <Td className="font-mono2 text-xs">{a.target_type}{a.target_id?` ${a.target_id.slice(0,18)}`:""}</Td>
           <Td className="text-muted-foreground max-w-[280px] truncate" title={JSON.stringify(a.details)}>
             {a.details&&Object.keys(a.details).length?JSON.stringify(a.details):"—"}</Td>
           <Td className="text-muted-foreground">{a.reason||"—"}</Td>
         </tr>)}
       </tbody></TableWrap>
       <Pagination page={page} pages={Math.max(1,Math.ceil(total/15))} total={total} onPage={setPage}/>
     </>}
 </div>;
}
