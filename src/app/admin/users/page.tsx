"use client";
import React,{Suspense,useCallback,useEffect,useState} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {Search,X} from "lucide-react";
import {Card,useToast} from "@/components/ui/ui";
import {useApp} from "@/lib/store";
import {adminActions,fetchUsers,type AdminUserRow} from "@/lib/admin/data";
import {canChangeRole,canSuspend,entitlement} from "@/lib/admin/logic";
import {Badge,ConfirmAction,EmptyState,ErrorState,LoadingRows,Pagination,TableWrap,Td,Th,fmtDate,inputClsAdmin,statusTone} from "@/components/admin/ui";

function UsersInner(){
 const params=useSearchParams();
 const {user:me}=useApp();
 const toast=useToast();
 const [q,setQ]=useState(params.get("q")??"");
 const [plan,setPlan]=useState("");const [status,setStatus]=useState("");const [role,setRole]=useState("");
 const [from,setFrom]=useState("");const [to,setTo]=useState("");
 const [page,setPage]=useState(1);
 const [rows,setRows]=useState<AdminUserRow[]|null>(null);const [total,setTotal]=useState(0);
 const [error,setError]=useState<string|null>(null);
 const [detail,setDetail]=useState<AdminUserRow|null>(null);
 const [confirm,setConfirm]=useState<{title:string;body:string;label:string;danger?:boolean;reason?:boolean;run:(r:string)=>Promise<void>}|null>(null);
 const [busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
   setError(null);
   try{const r=await fetchUsers({q,plan,status,role,from,to,page,perPage:10});setRows(r.rows);setTotal(r.total)}
   catch(e:any){setError(e.message)}
 },[q,plan,status,role,from,to,page]);
 useEffect(()=>{const t=setTimeout(()=>void load(),250);return()=>clearTimeout(t)},[load]);
 const run=async(fn:()=>Promise<void>,ok:string)=>{
   setBusy(true);
   try{await fn();toast(ok);setConfirm(null);setDetail(null);await load()}
   catch(e:any){toast(e.message,"err")}
   setBusy(false);
 };
 const ask=(c:NonNullable<typeof confirm>)=>setConfirm(c);
 if(error)return <ErrorState message={error} onRetry={()=>void load()}/>;
 return <div className="space-y-4">
   <div className="flex flex-wrap gap-3">
     <label className="relative flex-1 min-w-[220px]"><span className="sr-only">Search users</span>
       <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"/>
       <input value={q} onChange={e=>{setQ(e.target.value);setPage(1)}} placeholder="Search name, email or username…"
         className={`${inputClsAdmin} w-full pl-10`}/></label>
     {[["Plan",plan,setPlan,[["","All plans"],["free","Free"],["pro","Premium"]]],
       ["Status",status,setStatus,[["","All statuses"],["active","Active"],["suspended","Suspended"]]],
       ["Role",role,setRole,[["","All roles"],["user","User"],["admin","Admin"]]]].map(([label,val,set,opts]:any)=>
       <label key={label} className="text-sm"><span className="sr-only">{label}</span>
         <select aria-label={label} value={val} onChange={e=>{set(e.target.value);setPage(1)}} className={inputClsAdmin}>
           {opts.map(([v,l]:any)=><option key={v} value={v}>{l}</option>)}</select></label>)}
     <label className="text-sm text-muted-foreground">From <input type="date" aria-label="Registered from" value={from}
       onChange={e=>{setFrom(e.target.value);setPage(1)}} className={inputClsAdmin}/></label>
     <label className="text-sm text-muted-foreground">To <input type="date" aria-label="Registered to" value={to}
       onChange={e=>{setTo(e.target.value);setPage(1)}} className={inputClsAdmin}/></label>
   </div>
   {!rows?<LoadingRows/>:rows.length===0
     ?<EmptyState title="No users match" body="Try a different search or clear the filters."/>
     :<>
       <TableWrap><thead><tr>
         <Th>User</Th><Th>Username</Th><Th>Registered</Th><Th>Portfolios</Th><Th>Plan</Th><Th>Status</Th><Th>Role</Th><Th>Actions</Th>
       </tr></thead><tbody>
         {rows.map(u=>{const ent=entitlement(u.plan,u.pro_expires_at);return <tr key={u.id} className="hover:bg-muted/40">
           <Td><div className="flex items-center gap-3">
             <span className="grid place-items-center w-9 h-9 rounded-full bg-gradient-to-br from-accent to-violet2 text-white font-display font-bold text-xs shrink-0">
               {(u.name||u.email).slice(0,1).toUpperCase()}</span>
             <span className="min-w-0"><span className="block font-semibold truncate">{u.name||"—"}</span>
             <span className="block text-xs text-muted-foreground truncate">{u.email}</span></span></div></Td>
           <Td>{u.username?`@${u.username}`:"—"}</Td>
           <Td>{fmtDate(u.created_at)}</Td>
           <Td>{u.portfolio_count}</Td>
           <Td><Badge tone={ent.active?"violet":"muted"}>{ent.label}</Badge></Td>
           <Td><Badge tone={statusTone(u.status)}>{u.status}</Badge></Td>
           <Td><Badge tone={u.role==="admin"?"amber":"muted"}>{u.role}</Badge></Td>
           <Td><button type="button" onClick={()=>setDetail(u)}
             className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted">Manage</button></Td>
         </tr>})}
       </tbody></TableWrap>
       <Pagination page={page} pages={Math.max(1,Math.ceil(total/10))} total={total} onPage={setPage}/>
     </>}
   {detail&&<div className="ui-overlay fixed inset-0 z-[115] bg-black/60 p-4 grid place-items-center" role="dialog" aria-modal="true" aria-label={`Manage ${detail.email}`}>
     <Card className="w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
       <div className="flex items-start gap-3">
         <div className="min-w-0 flex-1">
           <h3 className="font-display font-bold text-lg truncate">{detail.name||detail.email}</h3>
           <p className="text-sm text-muted-foreground truncate">{detail.email}{detail.username?` · @${detail.username}`:""}</p>
         </div>
         <button type="button" onClick={()=>setDetail(null)} aria-label="Close" className="p-2 rounded-lg hover:bg-muted"><X size={18}/></button>
       </div>
       <dl className="grid grid-cols-2 gap-3 text-sm mt-5">
         {[["Plan",entitlement(detail.plan,detail.pro_expires_at).label],["Role",detail.role],
           ["Status",detail.status],["Registered",fmtDate(detail.created_at)],
           ["Last active",fmtDate(detail.last_active_at)],["Portfolios",String(detail.portfolio_count)]].map(([k,v])=>
           <div key={k}><dt className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{k}</dt>
           <dd className="mt-0.5 capitalize">{v}</dd></div>)}
       </dl>
       <div className="flex flex-wrap gap-2 mt-6">
         <Link href={`/admin/portfolios?owner=${encodeURIComponent(detail.email)}`}
           className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted">View portfolios</Link>
         {detail.username&&<Link href={`/p/${detail.username}`} target="_blank"
           className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted">Open public page</Link>}
         {detail.plan==="pro"
           ?<button type="button" className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted"
               onClick={()=>ask({title:"Revoke Premium?",label:"Revoke Premium",reason:true,
                 body:`${detail.email} returns to the Free plan immediately. Their portfolio content is preserved; premium templates stop being publishable.`,
                 run:r=>run(()=>adminActions.setPlan(detail.id,"free",null,r),"Premium revoked.")})}>Revoke Premium</button>
           :<button type="button" className="rounded-xl bg-gradient-to-r from-accent to-violet2 px-4 py-2.5 text-sm font-semibold text-white"
               onClick={()=>ask({title:"Grant Premium?",label:"Grant 30 days",reason:true,
                 body:`Grant ${detail.email} Premium for 30 days (manual entitlement — no payment is taken).`,
                 run:r=>run(()=>adminActions.setPlan(detail.id,"pro",new Date(Date.now()+30*864e5).toISOString(),r),"Premium granted for 30 days.")})}>Grant Premium</button>}
         {detail.status==="active"
           ?<button type="button" disabled={me?.id===detail.id}
               className="rounded-xl border border-red-500/40 px-4 py-2.5 text-sm font-semibold text-red-600 dark:text-red-300 hover:bg-red-500/10 disabled:opacity-40"
               onClick={()=>{const g=canSuspend({actorId:me?.id??"",targetId:detail.id,actorRole:"admin"});
                 if(!g.ok){toast(g.error,"err");return}
                 ask({title:"Suspend account?",label:"Suspend",danger:true,reason:true,
                   body:`${detail.email} will be blocked from the dashboard, publishing and upgrades until reactivated. Their content is preserved.`,
                   run:()=>run(()=>adminActions.setStatus(detail.id,"suspended"),"Account suspended.")})}}>Suspend</button>
           :<button type="button" className="rounded-xl border border-emerald-500/40 px-4 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10"
               onClick={()=>ask({title:"Reactivate account?",label:"Reactivate",
                 body:`${detail.email} regains full access immediately.`,
                 run:()=>run(()=>adminActions.setStatus(detail.id,"active"),"Account reactivated.")})}>Reactivate</button>}
         {detail.role==="admin"
           ?<button type="button" className="rounded-xl border border-amber-500/40 px-4 py-2.5 text-sm font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-400/10"
               onClick={()=>ask({title:"Revoke admin role?",label:"Revoke admin",danger:true,reason:true,
                 body:`${detail.email} loses admin access. The last remaining admin cannot be removed.`,
                 run:r=>run(()=>adminActions.setRole(detail.id,"user",r),"Admin role revoked.")})}>Revoke admin</button>
           :<button type="button" className="rounded-xl border border-amber-500/40 px-4 py-2.5 text-sm font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-400/10"
               onClick={()=>ask({title:"Assign admin role?",label:"Make admin",reason:true,
                 body:`${detail.email} gains full admin access, including user, template and settings management.`,
                 run:r=>run(()=>adminActions.setRole(detail.id,"admin",r),"Admin role assigned.")})}>Make admin</button>}
       </div>
       <p className="text-xs text-muted-foreground mt-5">Passwords and tokens are never shown here. Every action is audit-logged.</p>
     </Card>
   </div>}
   <ConfirmAction open={!!confirm} title={confirm?.title??""} body={confirm?.body??""}
     confirmLabel={confirm?.label} danger={confirm?.danger} withReason={confirm?.reason} busy={busy}
     onCancel={()=>setConfirm(null)} onConfirm={r=>confirm&&void confirm.run(r)}/>
 </div>;
}
export default function UsersPage(){return <Suspense fallback={<LoadingRows/>}><UsersInner/></Suspense>}
