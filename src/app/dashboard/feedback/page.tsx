"use client";
import React,{useCallback,useEffect,useState} from "react";
import Shell from "@/components/dashboard/Shell";
import {Card,useToast} from "@/components/ui/ui";
import {useApp} from "@/lib/store";
import {fetchMyFeedback,submitFeedback,type FeedbackRow} from "@/lib/admin/data";

const CATS=[["bug","Bug report"],["feature","Feature request"],
 ["template","Template feedback"],["general","General"]] as const;
export default function FeedbackPage(){
 const {flags,settings,user}=useApp();
 const toast=useToast();
 const [category,setCategory]=useState<string>("general");
 const [subject,setSubject]=useState("");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [mine,setMine]=useState<FeedbackRow[]>([]);
 const load=useCallback(async()=>{
   try{setMine(user?await fetchMyFeedback(user.id):[])}catch{setMine([])}
 },[user]);
 useEffect(()=>{void load()},[load]);
 const submit=async(e:React.FormEvent)=>{
   e.preventDefault();
   if(subject.trim().length<3){toast("Add a short subject (3+ characters).","err");return}
   if(message.trim().length<3){toast("Tell us a little more.","err");return}
   setBusy(true);
   try{
     if(!user)throw new Error("Sign in to send feedback.");
     await submitFeedback(user.id,category,subject.trim(),message.trim());
     toast("Feedback sent — thank you.");
     setSubject("");setMessage("");await load();
   }catch(err:any){toast(err.message,"err")}
   setBusy(false);
 };
 const input="mt-1.5 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm outline-none focus:border-accent/70";
 return <Shell title="Feedback">
   <div className="max-w-2xl space-y-5">
     {!flags.user_feedback
       ?<Card className="p-8 text-center">
          <h2 className="font-display font-bold text-lg">Feedback is paused</h2>
          <p className="text-sm text-muted-foreground mt-2">
            The feedback form is temporarily disabled by the platform team.
            {settings.general.contact_email&&<> You can reach us at {settings.general.contact_email}.</>}
          </p></Card>
       :<Card className="p-6">
          <h2 className="font-display font-bold text-lg">Tell us what you think</h2>
          <p className="text-sm text-muted-foreground mt-1">Bugs, ideas, template wishes — feedback is private between you and the AstroPages team.</p>
          <form onSubmit={submit} className="space-y-4 mt-5">
            <label className="block text-sm font-medium">Category
              <select value={category} onChange={e=>setCategory(e.target.value)} className={input}>
                {CATS.map(([v,l])=><option key={v} value={v}>{l}</option>)}
              </select></label>
            <label className="block text-sm font-medium">Subject
              <input value={subject} onChange={e=>setSubject(e.target.value)} maxLength={160}
                placeholder="Short summary" className={input}/></label>
            <label className="block text-sm font-medium">Message
              <textarea value={message} onChange={e=>setMessage(e.target.value)} rows={5} maxLength={4000}
                placeholder="What happened, or what would you love to see?" className={input}/></label>
            <button type="submit" disabled={busy}
              className="rounded-xl bg-gradient-to-r from-accent to-violet2 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {busy?"Sending…":"Send feedback"}</button>
          </form>
        </Card>}
     {mine.length>0&&<Card className="p-6">
       <h3 className="font-display font-bold">Your feedback</h3>
       <ul className="mt-4 divide-y divide-border">{mine.map(f=>
         <li key={f.id} className="py-3.5">
           <div className="flex flex-wrap items-center gap-2">
             <p className="font-semibold text-sm">{f.subject}</p>
             <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-bold text-muted-foreground">{f.category}</span>
             <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-bold text-accent capitalize">{f.status}</span>
             <span className="text-xs text-muted-foreground">{new Date(f.created_at).toLocaleDateString()}</span>
           </div>
           <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{f.message}</p>
         </li>)}</ul>
     </Card>}
   </div>
 </Shell>;
}
