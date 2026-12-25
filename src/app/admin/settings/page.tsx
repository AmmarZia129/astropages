"use client";
import React,{useCallback,useEffect,useState} from "react";
import {Card,useToast} from "@/components/ui/ui";
import {useApp} from "@/lib/store";
import ThemeToggle from "@/components/theme/ThemeToggle";
import {adminActions,fetchSettingsHistory,type HistoryRow} from "@/lib/admin/data";
import {FLAG_DESCRIPTIONS,type FeatureFlagKey,type PlatformSettings} from "@/lib/platform";
import {ConfirmAction,EmptyState,LoadingRows,fmtDateTime,inputClsAdmin} from "@/components/admin/ui";

export default function AdminSettingsPage(){
 const {settings,flags,refreshPlatform}=useApp();
 const toast=useToast();
 const [draft,setDraft]=useState<PlatformSettings|null>(null);
 const [history,setHistory]=useState<HistoryRow[]>([]);
 const [busy,setBusy]=useState<string|null>(null);
 const [confirm,setConfirm]=useState<any>(null);
 useEffect(()=>{setDraft(structuredClone(settings))},[settings]);
 const loadHistory=useCallback(async()=>{
   try{setHistory(await fetchSettingsHistory())}catch{setHistory([])}
 },[]);
 useEffect(()=>{void loadHistory()},[loadHistory]);
 const save=async(key:keyof PlatformSettings,reason="")=>{
   if(!draft)return;
   setBusy(key);
   try{await adminActions.setSetting(key,(draft as any)[key],reason);
     await refreshPlatform();await loadHistory();toast("Settings saved.");setConfirm(null)}
   catch(e:any){toast(e.message,"err")}
   setBusy(null);
 };
 if(!draft)return <LoadingRows rows={5}/>;
 const saveBar=(key:keyof PlatformSettings,disruptive?:{title:string;body:string})=>(
   <div className="flex gap-2 mt-4">
     <button type="button" disabled={busy!==null}
       onClick={()=>disruptive?setConfirm({title:disruptive.title,body:disruptive.body,label:"Confirm & save",
         run:()=>save(key)}):void save(key)}
       className="rounded-xl bg-gradient-to-r from-accent to-violet2 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
       {busy===key?"Saving…":"Save"}</button>
     <button type="button" disabled={busy!==null} onClick={()=>setDraft(structuredClone(settings))}
       className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted disabled:opacity-50">Cancel</button>
   </div>);
 const lines=(v:string[])=>v.join("\n");
 const parseLines=(v:string)=>v.split("\n").map(s=>s.trim()).filter(Boolean).slice(0,12);
 return <div className="space-y-5 max-w-4xl">
   <Card className="p-5 space-y-4">
     <div><h2 className="font-display font-bold text-lg">General</h2>
       <p className="text-sm text-muted-foreground mt-0.5">Platform name, description and contact email (also editable under Content).</p></div>
     <label className="block text-sm font-medium">Platform name
       <input value={draft.general.name} onChange={e=>setDraft({...draft,general:{...draft.general,name:e.target.value}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     <label className="block text-sm font-medium">Description
       <textarea value={draft.general.description} rows={2}
         onChange={e=>setDraft({...draft,general:{...draft.general,description:e.target.value}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     <label className="block text-sm font-medium">Contact email
       <input value={draft.general.contact_email} type="email"
         onChange={e=>setDraft({...draft,general:{...draft.general,contact_email:e.target.value}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     {saveBar("general")}
   </Card>

   <Card className="p-5 space-y-4">
     <div><h2 className="font-display font-bold text-lg">Branding</h2>
       <p className="text-sm text-muted-foreground mt-0.5">Logo, favicon and accent colour. Image URLs must be https and are validated before saving.</p></div>
     <label className="block text-sm font-medium">Logo URL
       <input value={draft.branding.logo_url} placeholder="https://…/logo.png"
         onChange={e=>setDraft({...draft,branding:{...draft.branding,logo_url:e.target.value}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     <label className="block text-sm font-medium">Favicon URL
       <input value={draft.branding.favicon_url} placeholder="https://…/favicon.png"
         onChange={e=>setDraft({...draft,branding:{...draft.branding,favicon_url:e.target.value}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     <label className="block text-sm font-medium">Accent colour (hex)
       <input value={draft.branding.accent} placeholder="#7C3AED"
         onChange={e=>setDraft({...draft,branding:{...draft.branding,accent:e.target.value}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     {saveBar("branding")}
   </Card>

   <Card className="p-5 space-y-4">
     <div><h2 className="font-display font-bold text-lg">Plans</h2>
       <p className="text-sm text-muted-foreground mt-0.5">Price and feature lists shown on the pricing page. Entitlements stay manual — no live billing.</p></div>
     <label className="block text-sm font-medium">Pro price (USD $ / month)
       <input type="number" min={0} max={10000} step="0.01" value={draft.plans.pro_price_usd}
         onChange={e=>setDraft({...draft,plans:{...draft.plans,pro_price_usd:Number(e.target.value)}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     <label className="block text-sm font-medium">Free features (one per line)
       <textarea value={lines(draft.plans.free_features)} rows={4}
         onChange={e=>setDraft({...draft,plans:{...draft.plans,free_features:parseLines(e.target.value)}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     <label className="block text-sm font-medium">Pro features (one per line)
       <textarea value={lines(draft.plans.pro_features)} rows={4}
         onChange={e=>setDraft({...draft,plans:{...draft.plans,pro_features:parseLines(e.target.value)}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     {saveBar("plans")}
   </Card>

   <Card className="p-5 space-y-4">
     <div><h2 className="font-display font-bold text-lg">Platform</h2>
       <p className="text-sm text-muted-foreground mt-0.5">Registration and maintenance are enforced server-side. Admins bypass maintenance mode.</p></div>
     <label className="flex items-center gap-2 text-sm font-medium">
       <input type="checkbox" checked={draft.platform.registration_enabled}
         onChange={e=>setDraft({...draft,platform:{...draft.platform,registration_enabled:e.target.checked}})}
         className="w-4 h-4 accent-[#7C3AED]"/>Allow new registrations</label>
     <label className="flex items-center gap-2 text-sm font-medium">
       <input type="checkbox" checked={draft.platform.maintenance_mode}
         onChange={e=>setDraft({...draft,platform:{...draft.platform,maintenance_mode:e.target.checked}})}
         className="w-4 h-4 accent-[#7C3AED]"/>Maintenance mode (visitors see the message below)</label>
     <label className="block text-sm font-medium">Maintenance message
       <textarea value={draft.platform.maintenance_message} rows={2}
         onChange={e=>setDraft({...draft,platform:{...draft.platform,maintenance_message:e.target.value}})}
         className={`${inputClsAdmin} w-full mt-1.5`}/></label>
     <label className="block text-sm font-medium">Default theme for new visitors
       <select value={draft.platform.default_theme}
         onChange={e=>setDraft({...draft,platform:{...draft.platform,default_theme:e.target.value as any}})}
         className={`${inputClsAdmin} w-full mt-1.5`}>
         <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
       </select></label>
     {saveBar("platform",
       draft.platform.maintenance_mode!==settings.platform.maintenance_mode
         ?{title:draft.platform.maintenance_mode?"Enable maintenance mode?":"Disable maintenance mode?",
           body:draft.platform.maintenance_mode
             ?"Visitors and regular users will see the maintenance message instead of the site. Admins keep full access."
             :"The site becomes fully available to everyone again."}
         :draft.platform.registration_enabled!==settings.platform.registration_enabled
           ?{title:draft.platform.registration_enabled?"Open registrations?":"Close registrations?",
             body:draft.platform.registration_enabled
               ?"Anyone will be able to create an account again."
               :"New account creation will be blocked server-side until you re-enable it. Existing users are unaffected."}
           :undefined)}
   </Card>

   <Card className="p-5 space-y-3">
     <div><h2 className="font-display font-bold text-lg">Feature flags</h2>
       <p className="text-sm text-muted-foreground mt-0.5">Disabling a feature hides its UI and blocks its actions. Existing content is preserved. Changes are audit-logged.</p></div>
     {(Object.keys(FLAG_DESCRIPTIONS) as FeatureFlagKey[]).map(key=>
       <div key={key} className="flex items-center gap-3 rounded-xl border border-border px-4 py-3">
         <div className="flex-1 min-w-0">
           <p className="text-sm font-semibold font-mono2">{key}</p>
           <p className="text-xs text-muted-foreground">{FLAG_DESCRIPTIONS[key]}</p>
         </div>
         <button type="button" disabled={busy!==null} aria-pressed={flags[key]}
           onClick={async()=>{setBusy(key);
             try{await adminActions.setFlag(key,!flags[key]);await refreshPlatform();
               toast(`${key} ${flags[key]?"disabled":"enabled"}.`)}
             catch(e:any){toast(e.message,"err")}setBusy(null)}}
           className={`rounded-full px-4 py-1.5 text-xs font-bold disabled:opacity-50 ${flags[key]
             ?"bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
             :"bg-muted text-muted-foreground"}`}>
           {flags[key]?"Enabled":"Disabled"}</button>
       </div>)}
   </Card>

   <Card className="p-5 space-y-4">
     <div><h2 className="font-display font-bold text-lg">Your appearance</h2>
       <p className="text-sm text-muted-foreground mt-0.5">Admin panel theme — light, dark or system.</p></div>
     <ThemeToggle/>
   </Card>

   <Card className="p-5">
     <h2 className="font-display font-bold text-lg">Settings history</h2>
     <p className="text-sm text-muted-foreground mt-0.5 mb-4">
       Previous values for reversible settings. Restoring is itself recorded, so it can be undone.
       Irreversible actions (unpublishing, suspensions) are in the Activity Log instead.
     </p>
     {history.length===0?<EmptyState title="No settings changes yet"/>
     :<ul className="divide-y divide-border">{history.map(h=>
       <li key={h.id} className="py-3.5 flex flex-wrap items-center gap-3 text-sm">
         <span className="font-mono2 font-semibold">{h.key}</span>
         <span className="text-muted-foreground truncate max-w-[320px]" title={JSON.stringify(h.new_value)}>
           → {JSON.stringify(h.new_value)?.slice(0,80)}</span>
         <span className="text-xs text-muted-foreground">{fmtDateTime(h.created_at)}{h.reason?` · ${h.reason}`:""}</span>
         <span className="flex-1"/>
         <button type="button" disabled={busy!==null||h.prev_value==null}
           className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted disabled:opacity-40"
           onClick={()=>setConfirm({title:"Restore previous value?",label:"Restore",
             body:`The "${h.key}" setting returns to the value it had before this change. The restore is recorded in history and the audit log.`,
             run:async()=>{setBusy("restore");
               try{await adminActions.restoreSetting(h);await refreshPlatform();await loadHistory();
                 toast("Previous value restored.");setConfirm(null)}
               catch(e:any){toast(e.message,"err")}setBusy(null)}})}>
           Restore previous</button>
       </li>)}</ul>}
   </Card>
   <ConfirmAction open={!!confirm} title={confirm?.title??""} body={confirm?.body??""}
     confirmLabel={confirm?.label} busy={busy!==null}
     onCancel={()=>setConfirm(null)} onConfirm={()=>confirm&&void confirm.run()}/>
 </div>;
}
