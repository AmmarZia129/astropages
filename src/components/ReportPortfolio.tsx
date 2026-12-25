"use client";
import React,{useState} from "react";
import {Flag,X} from "lucide-react";
import {useApp} from "@/lib/store";
import {useToast,Card} from "@/components/ui/ui";
import {submitReport} from "@/lib/admin/data";

const REASONS=[["spam","Spam or scam"],["impersonation","Impersonation"],
 ["inappropriate","Inappropriate content"],["copyright","Copyright"],
 ["other","Other"]] as const;
/** Report Portfolio action on public pages. Never auto-unpublishes:
    reports go to the admin moderation queue. Dedupe + rate limit are
    enforced in the submit_portfolio_report RPC. */
export default function ReportPortfolio({slug}:{slug:string}){
 const {flags,user}=useApp();
 const toast=useToast();
 const [open,setOpen]=useState(false);
 const [reason,setReason]=useState<string>("spam");
 const [details,setDetails]=useState("");
 const [email,setEmail]=useState("");
 const [busy,setBusy]=useState(false);
 if(!flags.portfolio_reporting)return null;
 const submit=async(e:React.FormEvent)=>{
   e.preventDefault();setBusy(true);
   try{
     await submitReport(slug,reason,details,user?.email??email);
     toast("Report received. Our team will review this portfolio.");
     setOpen(false);setDetails("");
   }catch(err:any){toast(err.message,"err")}
   setBusy(false);
 };
 return <>
   <div className="fixed bottom-4 right-4 z-[90] pf-no-print">
     <button type="button" onClick={()=>setOpen(true)}
       className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/90 backdrop-blur px-3.5 py-2 text-xs font-semibold text-muted-foreground shadow-card2 hover:text-foreground">
       <Flag size={13}/>Report Portfolio</button>
   </div>
   {open&&<div className="ui-overlay fixed inset-0 z-[120] grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Report this portfolio">
     <Card className="w-full max-w-md p-6">
       <div className="flex items-start gap-3">
         <div className="flex-1">
           <h3 className="font-display font-bold text-lg">Report this portfolio</h3>
           <p className="text-sm text-muted-foreground mt-1">Tell us what is wrong. Reports are reviewed by a person — nothing is removed automatically.</p>
         </div>
         <button type="button" onClick={()=>setOpen(false)} aria-label="Close" className="p-2 rounded-lg hover:bg-muted"><X size={18}/></button>
       </div>
       <form onSubmit={submit} className="space-y-4 mt-5">
         <label className="block text-sm font-medium">Reason
           <select value={reason} onChange={e=>setReason(e.target.value)} required
             className="mt-1.5 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm outline-none focus:border-accent/70">
             {REASONS.map(([v,l])=><option key={v} value={v}>{l}</option>)}
           </select></label>
         <label className="block text-sm font-medium">Details (optional)
           <textarea value={details} onChange={e=>setDetails(e.target.value)} rows={3} maxLength={1000}
             placeholder="Anything that helps the review…"
             className="mt-1.5 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm outline-none focus:border-accent/70"/></label>
         {!user&&<label className="block text-sm font-medium">Your email (optional, for follow-up)
           <input type="email" value={email} onChange={e=>setEmail(e.target.value)}
             className="mt-1.5 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm outline-none focus:border-accent/70"/></label>}
         <div className="flex gap-3 justify-end">
           <button type="button" onClick={()=>setOpen(false)}
             className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted">Cancel</button>
           <button type="submit" disabled={busy}
             className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
             {busy?"Sending…":"Submit report"}</button>
         </div>
       </form>
     </Card>
   </div>}
 </>;
}
