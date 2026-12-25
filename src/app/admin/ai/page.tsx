"use client";
import React,{useCallback,useEffect,useState} from "react";
import {Sparkles,RotateCcw} from "lucide-react";
import {Card,useToast} from "@/components/ui/ui";
import {browserClient,supabaseConfigured} from "@/lib/supabase/client";
import {fetchAiStatus} from "@/lib/ai/client";
import {Badge,BarChart,ConfirmAction,EmptyState,ErrorState,LoadingRows,StatCard,inputClsAdmin} from "@/components/admin/ui";

interface Overview{settings:{enabled:boolean;model_id:string;daily_user_limit:number;
  global_daily_limit:number;updated_at:string};
  today:{total:number;success:number;failed:number;rate_limited:number;active_users:number};
  total_requests:number;by_feature:Record<string,number>;
  last_14_days:{date:string;requests:number}[]}

export default function AdminAiPage(){
  const toast=useToast();
  const [data,setData]=useState<Overview|null>(null);
  const [configured,setConfigured]=useState<boolean|null>(null);
  const [error,setError]=useState("");
  const [form,setForm]=useState({enabled:true,model_id:"gemini-3.5-flash-lite",
    daily_user_limit:5,global_daily_limit:200});
  const [busy,setBusy]=useState(false);
  const [confirmReset,setConfirmReset]=useState(false);
  const load=useCallback(async()=>{
    setError("");
    void fetchAiStatus().then(s=>setConfigured(s?.configured??false));
    if(!supabaseConfigured){setError("demo");return}
    const sb=browserClient();if(!sb){setError("demo");return}
    const {data:d,error:e}=await sb.rpc("admin_ai_overview");
    if(e){setError(e.message);return}
    setData(d as Overview);setForm((d as Overview).settings);
  },[]);
  useEffect(()=>{void load()},[load]);
  const save=async()=>{
    const sb=browserClient();if(!sb)return;
    setBusy(true);
    const {error:e}=await sb.rpc("admin_ai_update_settings",{
      p_enabled:form.enabled,p_model_id:form.model_id.trim(),
      p_daily_user_limit:Number(form.daily_user_limit),
      p_global_daily_limit:Number(form.global_daily_limit)});
    setBusy(false);
    if(e)toast(e.message,"err");else{toast("AI settings saved (audit-logged).");void load()}
  };
  const reset=async()=>{
    const sb=browserClient();if(!sb)return;
    setBusy(true);
    const {data:n,error:e}=await sb.rpc("admin_ai_reset_today");
    setBusy(false);setConfirmReset(false);
    if(e)toast(e.message,"err");else{toast(`Today's AI counters reset (${n} rows cleared).`);void load()}
  };
  if(error==="demo")return <EmptyState title="Astro AI Management needs Supabase"
    body="Demo mode has no real AI usage to manage, and no fake numbers are shown. Configure Supabase + GEMINI_API_KEY and run migration 0006 to enable this page."/>;
  if(error)return <ErrorState message={`Could not load AI usage: ${error}. Has migration 0006_gemini_ai.sql run?`} onRetry={()=>void load()}/>;
  if(!data)return <LoadingRows rows={5}/>;
  const s=data.settings;
  return <div className="space-y-5 max-w-5xl">
    <Card className="p-5">
      <h2 className="font-display font-bold text-lg inline-flex items-center gap-2">
        <Sparkles size={19} className="text-accent"/>Astro AI Management</h2>
      <p className="text-sm text-muted-foreground mt-1">Google Gemini on the free tier. The API key stays in the
        server environment (<code>GEMINI_API_KEY</code>) — it is never stored here or shown.</p>
      <div className="flex flex-wrap gap-2 mt-4">
        <Badge tone={s.enabled?"green":"red"}>{s.enabled?"AI enabled":"AI disabled"}</Badge>
        <Badge tone={configured?"green":"red"}>{configured?"API key configured":"API key missing"}</Badge>
        <Badge>Model: {s.model_id}</Badge>
        <Badge>Google quota: not exposed by API</Badge>
      </div>
      {!configured&&<p className="text-sm text-red-600 dark:text-red-300 mt-3">
        Add <code>GEMINI_API_KEY</code> (and optionally <code>GEMINI_MODEL</code>) in Vercel → Settings →
        Environment Variables, then redeploy. Until then users see a setup message and manual editing works.</p>}
    </Card>

    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <StatCard label="Requests today" value={data.today.total}
        hint={`of ${s.global_daily_limit} global daily cap`}/>
      <StatCard label="Active AI users today" value={data.today.active_users}/>
      <StatCard label="Failed today" value={data.today.failed}/>
      <StatCard label="Rate-limit errors today" value={data.today.rate_limited}/>
      <StatCard label="Total requests (all time)" value={data.total_requests}/>
      <StatCard label="Successful today" value={data.today.success}/>
    </div>

    <div className="grid lg:grid-cols-2 gap-5">
      <Card className="p-5">
        <h3 className="font-display font-bold mb-3">Requests by feature</h3>
        {Object.keys(data.by_feature).length
          ?<BarChart label="AI requests by feature"
             items={Object.entries(data.by_feature).map(([label,count])=>({label,count}))}/>
          :<p className="text-sm text-muted-foreground">No AI requests yet.</p>}
      </Card>
      <Card className="p-5">
        <h3 className="font-display font-bold mb-3">Daily requests (last 14 days)</h3>
        {data.last_14_days.length
          ?<BarChart label="Daily AI requests"
             items={data.last_14_days.map(d=>({label:d.date.slice(5),count:d.requests}))}/>
          :<p className="text-sm text-muted-foreground">No AI requests in the last 14 days.</p>}
      </Card>
    </div>

    <Card className="p-5 space-y-4">
      <h3 className="font-display font-bold">Controls</h3>
      <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
        <input type="checkbox" checked={form.enabled} className="w-4 h-4 accent-violet-600"
          onChange={e=>setForm({...form,enabled:e.target.checked})}/>
        Enable AI features globally</label>
      <div className="grid sm:grid-cols-3 gap-4">
        <label className="block text-sm font-medium">Model ID
          <input value={form.model_id} onChange={e=>setForm({...form,model_id:e.target.value})}
            className={`${inputClsAdmin} w-full mt-1.5`} placeholder="gemini-3.5-flash-lite"/>
          <span className="block text-xs text-muted-foreground mt-1">Free-tier model. Overrides GEMINI_MODEL.</span></label>
        <label className="block text-sm font-medium">Daily limit per user
          <input type="number" min={0} max={10000} value={form.daily_user_limit}
            onChange={e=>setForm({...form,daily_user_limit:Number(e.target.value)})}
            className={`${inputClsAdmin} w-full mt-1.5`}/></label>
        <label className="block text-sm font-medium">Global daily limit
          <input type="number" min={0} max={1000000} value={form.global_daily_limit}
            onChange={e=>setForm({...form,global_daily_limit:Number(e.target.value)})}
            className={`${inputClsAdmin} w-full mt-1.5`}/>
          <span className="block text-xs text-muted-foreground mt-1">0 = no app-level cap (Google quota still applies).</span></label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={()=>void save()}
          className="rounded-xl bg-gradient-to-r from-accent to-violet2 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          {busy?"Saving…":"Save AI settings"}</button>
        <button type="button" disabled={busy} onClick={()=>setConfirmReset(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted disabled:opacity-50">
          <RotateCcw size={15}/>Reset today's counters</button>
      </div>
      <p className="text-xs text-muted-foreground">Changes are authorized server-side and recorded in the Activity Log.
        When a limit is reached, users see a friendly message and manual editing keeps working — there is no paid fallback.</p>
    </Card>
    <ConfirmAction open={confirmReset} title="Reset today's AI counters?"
      body="This deletes today's AI usage rows so users can make requests again. It does not reset Google's own quota."
      confirmLabel="Reset counters" busy={busy}
      onCancel={()=>setConfirmReset(false)} onConfirm={()=>void reset()}/>
  </div>;
}
