"use client";
import React,{useCallback,useEffect,useState} from "react";
import {Card,useToast} from "@/components/ui/ui";
import {adminActions,fetchSubscriptions,type AdminUserRow,type EntitlementRow,type UpgradeRow} from "@/lib/admin/data";
import {entitlement} from "@/lib/admin/logic";
import {Badge,ConfirmAction,EmptyState,ErrorState,LoadingRows,StatCard,TableWrap,Td,Th,fmtDate,inputClsAdmin,statusTone} from "@/components/admin/ui";

export default function SubscriptionsPage(){
 const toast=useToast();
 const [users,setUsers]=useState<AdminUserRow[]|null>(null);
 const [requests,setRequests]=useState<UpgradeRow[]>([]);
 const [history,setHistory]=useState<EntitlementRow[]>([]);
 const [error,setError]=useState<string|null>(null);
 const [confirm,setConfirm]=useState<any>(null);const [busy,setBusy]=useState(false);
 const [expiryDraft,setExpiryDraft]=useState<Record<string,string>>({});
 const load=useCallback(async()=>{
   setError(null);
   try{const r=await fetchSubscriptions();setUsers(r.users);setRequests(r.requests);setHistory(r.entitlements)}
   catch(e:any){setError(e.message)}
 },[]);
 useEffect(()=>{void load()},[load]);
 const run=async(fn:()=>Promise<void>,ok:string)=>{
   setBusy(true);
   try{await fn();toast(ok);setConfirm(null);await load()}
   catch(e:any){toast(e.message,"err")}
   setBusy(false);
 };
 if(error)return <ErrorState message={error} onRetry={()=>void load()}/>;
 if(!users)return <LoadingRows rows={6}/>;
 const premium=users.filter(u=>entitlement(u.plan,u.pro_expires_at).active);
 const pending=requests.filter(r=>r.status==="pending");
 return <div className="space-y-6">
   <Card className="p-5 border-dashed">
     <p className="text-sm text-muted-foreground">
       <strong className="text-foreground">Manual entitlements.</strong> No live payments are connected and no card
       details are collected — confirm payment outside AstroPages (bank / Easypaisa / JazzCash), then grant Premium here.
       Every grant, revoke and expiry change is audit-logged. A payment provider can be attached later at the
       upgrade-request approval step (see README).
     </p>
   </Card>
   <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
     <StatCard label="Free users" value={users.length-premium.length}/>
     <StatCard label="Premium users" value={premium.length}/>
     <StatCard label="Pending requests" value={pending.length}/>
     <StatCard label="Revenue" value="—" hint="Billing not connected"/>
   </section>
   <section>
     <h2 className="font-display font-bold text-xl mb-3">Upgrade requests</h2>
     {requests.length===0?<EmptyState title="No upgrade requests yet"/>
     :<div className="space-y-3">{requests.map(r=>
       <Card key={r.id} className="p-5">
         <div className="flex flex-wrap items-center gap-2">
           <p className="font-semibold">{r.email??r.user_id}</p>
           <Badge>{r.method}</Badge>
           <Badge tone={statusTone(r.status)}>{r.status}</Badge>
           <span className="text-xs text-muted-foreground">{fmtDate(r.created_at)}</span>
         </div>
         {r.note&&<p className="text-sm text-muted-foreground mt-2">{r.note}</p>}
         {r.status==="approved"&&<p className="text-xs text-muted-foreground mt-1">Premium until {fmtDate(r.pro_expires_at)}</p>}
         {r.status==="pending"&&<div className="flex gap-2 mt-4">
           <button type="button" disabled={busy}
             className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
             onClick={()=>setConfirm({title:"Approve upgrade?",label:"Approve — 30 days",
               body:`Confirm payment was received outside AstroPages, then grant ${r.email??"this user"} Premium for 30 days.`,
               run:()=>run(()=>adminActions.approveUpgrade(r,30),"Upgrade approved — Premium granted for 30 days.")})}>
             Approve — Premium 30 days</button>
           <button type="button" disabled={busy}
             className="rounded-xl border border-red-500/40 px-4 py-2.5 text-sm font-semibold text-red-600 dark:text-red-300 hover:bg-red-500/10 disabled:opacity-50"
             onClick={()=>setConfirm({title:"Reject upgrade request?",label:"Reject",danger:true,
               body:"The user stays on the Free plan and can submit a new request.",
               run:()=>run(()=>adminActions.rejectUpgrade(r),"Upgrade request rejected.")})}>
             Reject</button>
         </div>}
       </Card>)}
     </div>}
   </section>
   <section>
     <h2 className="font-display font-bold text-xl mb-3">Users by plan</h2>
     <TableWrap><thead><tr><Th>User</Th><Th>Plan</Th><Th>Expiry</Th><Th>Actions</Th></tr></thead><tbody>
       {users.map(u=>{const ent=entitlement(u.plan,u.pro_expires_at);return <tr key={u.id} className="hover:bg-muted/40">
         <Td><span className="block font-semibold">{u.name||u.email}</span>
           <span className="block text-xs text-muted-foreground">{u.email}</span></Td>
         <Td><Badge tone={ent.active?"violet":"muted"}>{ent.label}</Badge></Td>
         <Td><span className="flex items-center gap-2">
           <input type="date" aria-label={`Premium expiry for ${u.email}`}
             value={expiryDraft[u.id]??""} onChange={e=>setExpiryDraft(d=>({...d,[u.id]:e.target.value}))}
             className={inputClsAdmin}/>
           <button type="button" disabled={busy||!expiryDraft[u.id]}
             className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-40"
             onClick={()=>void run(()=>adminActions.setExpiry(u.id,new Date(expiryDraft[u.id]+"T23:59:59").toISOString()),"Expiry updated.")}>
             Set</button></span></Td>
         <Td>{ent.active
           ?<button type="button" disabled={busy}
               className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-50"
               onClick={()=>setConfirm({title:"Revoke Premium?",label:"Revoke",reason:true,
                 body:`${u.email} returns to Free immediately. Content is preserved.`,
                 run:(r:string)=>run(()=>adminActions.setPlan(u.id,"free",null,r),"Premium revoked.")})}>Revoke</button>
           :<button type="button" disabled={busy}
               className="rounded-lg bg-gradient-to-r from-accent to-violet2 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
               onClick={()=>setConfirm({title:"Grant Premium?",label:"Grant 30 days",reason:true,
                 body:`Grant ${u.email} Premium for 30 days (manual entitlement).`,
                 run:(r:string)=>run(()=>adminActions.setPlan(u.id,"pro",new Date(Date.now()+30*864e5).toISOString(),r),"Premium granted.")})}>Grant 30 days</button>}
         </Td></tr>})}
     </tbody></TableWrap>
   </section>
   <section>
     <h2 className="font-display font-bold text-xl mb-3">Entitlement history</h2>
     {history.length===0?<EmptyState title="No entitlement changes yet"/>
     :<TableWrap><thead><tr><Th>When</Th><Th>User</Th><Th>Action</Th><Th>Plan</Th><Th>Expires</Th><Th>Reason</Th></tr></thead><tbody>
       {history.map(h=><tr key={h.id} className="hover:bg-muted/40">
         <Td>{fmtDate(h.created_at)}</Td><Td>{h.email??h.user_id.slice(0,8)}</Td>
         <Td className="capitalize">{h.action}</Td><Td className="capitalize">{h.plan}</Td>
         <Td>{fmtDate(h.expires_at)}</Td><Td className="text-muted-foreground">{h.reason||"—"}</Td></tr>)}
     </tbody></TableWrap>}
   </section>
   <ConfirmAction open={!!confirm} title={confirm?.title??""} body={confirm?.body??""}
     confirmLabel={confirm?.label} danger={confirm?.danger} withReason={confirm?.reason} busy={busy}
     onCancel={()=>setConfirm(null)} onConfirm={r=>confirm&&void confirm.run(r)}/>
 </div>;
}
