"use client";
import {browserClient,supabaseConfigured} from "@/lib/supabase/client";
import {TEMPLATES,resolveTemplateId,type Plan,type TemplateId} from "@/types";
import {bucketByDay,entitlement,type DayPoint} from "./logic";
import {DEFAULT_FLAGS,DEFAULT_SETTINGS,mergeSettings,validateSettings,type FeatureFlagKey,type PlatformSettings} from "@/lib/platform";

/* Admin data layer. Production: Supabase queries + SECURITY DEFINER RPCs
   (RLS/RPCs re-check is_admin server-side). Demo mode (no Supabase keys):
   a clearly-labelled fictional dataset in localStorage so the panel can be
   explored; it never touches real data. */

export const demoMode=!supabaseConfigured;
export interface AdminUserRow{id:string;name:string;email:string;username:string;plan:Plan;role:"user"|"admin";
 status:"active"|"suspended";pro_expires_at:string|null;created_at:string;last_active_at:string|null;portfolio_count:number}
export interface AdminPortfolioRow{user_id:string;owner_name:string;owner_email:string;name:string;slug:string;
 template:string;published:boolean;featured:boolean;views:number;created_at:string;updated_at:string}
export interface AdminTemplateRow{id:string;name:string;description:string;category:string;plan:Plan;
 active:boolean;featured:boolean;sort_order:number;thumbnail_url:string;portfolios:number;published:number;
 previews:number;selections:number}
export interface AuditRow{id:string;actor_email:string;action:string;target_type:string;target_id:string;
 details:any;reason:string;created_at:string}
export interface ReportRow{id:string;slug:string;portfolio_user:string|null;reporter_email:string;reason:string;
 details:string;status:string;resolution:string;created_at:string}
export interface FeedbackRow{id:string;user_id:string;user_email?:string;category:string;subject:string;
 message:string;status:string;created_at:string}
export interface UpgradeRow{id:string;user_id:string;email?:string;method:string;note:string;status:string;
 created_at:string;decided_at?:string|null;pro_expires_at?:string|null}
export interface EntitlementRow{id:string;user_id:string;email?:string;action:string;plan:string;
 expires_at:string|null;reason:string;created_at:string}
export interface HistoryRow{id:string;key:string;prev_value:any;new_value:any;reason:string;created_at:string;restored_from?:string|null}
export interface AdminStats{total_users:number;active_users_30d:number;total_portfolios:number;published:number;
 free_users:number;premium_users:number;active_templates:number;pending_upgrades:number;total_views:number;new_users_7d:number}
export interface Attention{pending_reports:number;new_feedback:number;pending_upgrades:number;failed_ops_7d:number}

const sb=()=>{const c=browserClient();if(!c)throw new Error("Supabase is not configured.");return c};
async function rpc<T=any>(fn:string,args?:Record<string,any>):Promise<T>{
  const {data,error}=await sb().rpc(fn,args);
  if(error)throw new Error(error.message);
  return data as T;
}
const esc=(q:string)=>q.replace(/[%_,()]/g," ").trim();

/* ---------------- Demo dataset (fictional, labelled in UI) ---------------- */
const DEMO_KEY="astropages:admin-demo-v1";
interface DemoDB{users:AdminUserRow[];portfolios:AdminPortfolioRow[];templates:AdminTemplateRow[];
 requests:UpgradeRow[];reports:ReportRow[];feedback:FeedbackRow[];audit:AuditRow[];
 entitlements:EntitlementRow[];history:HistoryRow[]}
const daysAgo=(n:number)=>new Date(Date.now()-n*864e5).toISOString();
function seedDemo():DemoDB{
  const people:[string,string,Plan,string,number][]=[
    ["Alex Carter","demo@astropages.example","pro","alex-carter",40],
    ["Maya Rahman","maya@example.com","free","maya-rahman",2],
    ["Daniel Osei","daniel@example.com","pro","daniel-osei",18],
    ["Sofia Marino","sofia@example.com","free","sofia-marino",9],
    ["Jonas Lindqvist","jonas@example.com","free","jonas-lindqvist",25],
    ["Priya Nair","priya@example.com","pro","priya-nair",5],
    ["Ethan Wright","ethan@example.com","free","ethan-wright",1],
    ["Lena Fischer","lena@example.com","free","lena-fischer",60],
  ];
  const users:AdminUserRow[]=people.map(([name,email,plan,username,age],i)=>({
    id:i===0?"demo-user":`demo-u${i}`,name,email,username,plan,
    role:i===0?"admin":"user",status:i===7?"suspended":"active",
    pro_expires_at:plan==="pro"?daysAgo(-20):null,created_at:daysAgo(age),
    last_active_at:daysAgo(i%5),portfolio_count:1}));
  const tplIds=["cyber-neon","student-launch","developer-terminal","creative-studio","photography-gallery","freelancer-pro","corporate-executive","astro-minimal"];
  const portfolios:AdminPortfolioRow[]=users.map((u,i)=>({
    user_id:u.id,owner_name:u.name,owner_email:u.email,name:u.name,slug:u.username,
    template:tplIds[i],published:i<6,featured:i===1||i===5,views:i<6?40+i*37:0,
    created_at:daysAgo(30-i*3),updated_at:daysAgo(i)}));
  const templates:AdminTemplateRow[]=TEMPLATES.map((t,i)=>({id:t.id,name:t.name,description:t.description,
    category:t.category,plan:t.plan,active:true,featured:i<3,sort_order:i+1,thumbnail_url:"",
    portfolios:portfolios.filter(p=>resolveTemplateId(p.template)===t.id).length,
    published:portfolios.filter(p=>p.published&&resolveTemplateId(p.template)===t.id).length,
    previews:60+i*23,selections:9+i*4}));
  return{users,portfolios,templates,
    requests:[
      {id:"demo-r1",user_id:"demo-u1",email:"maya@example.com",method:"easypaisa",note:"Paid PKR 1,000 — screenshot shared on WhatsApp.",status:"pending",created_at:daysAgo(1)},
      {id:"demo-r2",user_id:"demo-u3",email:"sofia@example.com",method:"bank",note:"",status:"pending",created_at:daysAgo(3)},
      {id:"demo-r3",user_id:"demo-u2",email:"daniel@example.com",method:"jazzcash",note:"",status:"approved",created_at:daysAgo(18),decided_at:daysAgo(18),pro_expires_at:daysAgo(-12)},
    ],
    reports:[
      {id:"demo-rep1",slug:"jonas-lindqvist",portfolio_user:"demo-u4",reporter_email:"visitor@example.com",reason:"copyright",details:"Photos look copied from a stock site.",status:"new",resolution:"",created_at:daysAgo(1)},
      {id:"demo-rep2",slug:"maya-rahman",portfolio_user:"demo-u1",reporter_email:"student@example.com",reason:"impersonation",details:"",status:"reviewing",resolution:"",created_at:daysAgo(4)},
    ],
    feedback:[
      {id:"demo-f1",user_id:"demo-u1",user_email:"maya@example.com",category:"feature",subject:"Custom fonts",message:"Please add Google Fonts picker in Appearance.",status:"new",created_at:daysAgo(1)},
      {id:"demo-f2",user_id:"demo-u5",user_email:"priya@example.com",category:"bug",subject:"Preview scroll",message:"Editor preview jumps to top after saving on mobile.",status:"reviewing",created_at:daysAgo(6)},
      {id:"demo-f3",user_id:"demo-u3",user_email:"sofia@example.com",category:"template",subject:"More creative templates",message:"A brutalist template would be great.",status:"planned",created_at:daysAgo(12)},
    ],
    audit:[
      {id:"demo-a1",actor_email:"demo@astropages.example",action:"upgrade.approve",target_type:"user",target_id:"demo-u2",details:{},reason:"",created_at:daysAgo(18)},
      {id:"demo-a2",actor_email:"demo@astropages.example",action:"portfolio.featured",target_type:"portfolio",target_id:"demo-u1",details:{featured:true},reason:"",created_at:daysAgo(3)},
    ],
    entitlements:[
      {id:"demo-e1",user_id:"demo-u2",email:"daniel@example.com",action:"approve",plan:"pro",expires_at:daysAgo(-12),reason:"Upgrade request approved",created_at:daysAgo(18)},
    ],
    history:[]};
}
function demoDB():DemoDB{
  try{const raw=localStorage.getItem(DEMO_KEY);if(raw)return JSON.parse(raw)}catch{}
  const db=seedDemo();demoSave(db);return db;
}
function demoSave(db:DemoDB){try{localStorage.setItem(DEMO_KEY,JSON.stringify(db))}catch{}}
function demoAudit(db:DemoDB,action:string,target_type:string,target_id:string,details:any={},reason=""){
  db.audit.unshift({id:"demo-a"+Date.now(),actor_email:"demo@astropages.example",action,target_type,target_id,details,reason,created_at:new Date().toISOString()});
}
export function demoSettings():PlatformSettings{
  try{const raw=localStorage.getItem("astropages:platform-settings");
    if(raw)return mergeSettings(Object.entries(JSON.parse(raw)).map(([key,value])=>({key,value})))}catch{}
  return structuredClone(DEFAULT_SETTINGS);
}
function demoSaveSettings(s:PlatformSettings){
  try{localStorage.setItem("astropages:platform-settings",JSON.stringify(s))}catch{}
}
export function demoFlags():Record<FeatureFlagKey,boolean>{
  try{const raw=localStorage.getItem("astropages:feature-flags");
    if(raw)return{...DEFAULT_FLAGS,...JSON.parse(raw)}}catch{}
  return{...DEFAULT_FLAGS};
}

/* ---------------- Reads ---------------- */
export async function fetchStats(days:number|null):Promise<{
  stats:AdminStats;attention:Attention;
  series:{registrations:DayPoint[];portfolios_created:DayPoint[];published:DayPoint[]};
  recentAudit:AuditRow[]}>{
  if(demoMode){
    const db=demoDB();const now=new Date();
    const stats:AdminStats={
      total_users:db.users.length,
      active_users_30d:db.users.filter(u=>u.last_active_at&&new Date(u.last_active_at)>new Date(now.getTime()-30*864e5)).length,
      total_portfolios:db.portfolios.length,published:db.portfolios.filter(p=>p.published).length,
      free_users:db.users.filter(u=>u.plan==="free").length,
      premium_users:db.users.filter(u=>entitlement(u.plan,u.pro_expires_at).active).length,
      active_templates:db.templates.filter(t=>t.active).length,
      pending_upgrades:db.requests.filter(r=>r.status==="pending").length,
      total_views:db.portfolios.reduce((a,p)=>a+p.views,0),
      new_users_7d:db.users.filter(u=>new Date(u.created_at)>new Date(now.getTime()-7*864e5)).length};
    return{stats,
      attention:{pending_reports:db.reports.filter(r=>["new","reviewing"].includes(r.status)).length,
        new_feedback:db.feedback.filter(f=>f.status==="new").length,
        pending_upgrades:stats.pending_upgrades,
        failed_ops_7d:db.audit.filter(a=>a.action.endsWith(".failed")).length},
      series:{registrations:bucketByDay(db.users.map(u=>u.created_at),days),
        portfolios_created:bucketByDay(db.portfolios.map(p=>p.created_at),days),
        published:bucketByDay(db.portfolios.filter(p=>p.published).map(p=>p.updated_at),days)},
      recentAudit:db.audit.slice(0,8)};
  }
  const [stats,attention,series,audit]=await Promise.all([
    rpc<AdminStats>("admin_stats"),
    rpc<Attention>("admin_attention").catch(()=>({pending_reports:0,new_feedback:0,pending_upgrades:0,failed_ops_7d:0})),
    rpc<any>("admin_timeseries",{days:days??3650}),
    sb().from("admin_audit_logs").select("*").order("created_at",{ascending:false}).limit(8),
  ]);
  return{stats,attention,series,recentAudit:(audit.data??[]) as AuditRow[]};
}

export interface UserFilter{q?:string;plan?:string;status?:string;role?:string;from?:string;to?:string;page?:number;perPage?:number}
export async function fetchUsers(f:UserFilter):Promise<{rows:AdminUserRow[];total:number}>{
  const perPage=f.perPage??10,page=f.page??1;
  if(demoMode){
    const db=demoDB();let rows=[...db.users];
    const q=(f.q??"").toLowerCase();
    if(q)rows=rows.filter(u=>(u.name+u.email+u.username).toLowerCase().includes(q));
    if(f.plan)rows=rows.filter(u=>u.plan===f.plan);
    if(f.status)rows=rows.filter(u=>u.status===f.status);
    if(f.role)rows=rows.filter(u=>u.role===f.role);
    if(f.from)rows=rows.filter(u=>u.created_at>=f.from!);
    if(f.to)rows=rows.filter(u=>u.created_at<=f.to!+"T23:59:59");
    rows.sort((a,b)=>b.created_at.localeCompare(a.created_at));
    return{rows:rows.slice((page-1)*perPage,page*perPage),total:rows.length};
  }
  let query=sb().from("profiles").select("*",{count:"exact"});
  const q=esc(f.q??"");
  if(q)query=query.or(`name.ilike.%${q}%,email.ilike.%${q}%,username.ilike.%${q}%`);
  if(f.plan)query=query.eq("plan",f.plan);
  if(f.status)query=query.eq("status",f.status);
  if(f.role)query=query.eq("role",f.role);
  if(f.from)query=query.gte("created_at",f.from);
  if(f.to)query=query.lte("created_at",f.to+"T23:59:59");
  const {data,count,error}=await query.order("created_at",{ascending:false})
    .range((page-1)*perPage,page*perPage-1);
  if(error)throw new Error(error.message);
  const rows=(data??[]) as any[];
  const counts=new Map<string,number>();const slugs=new Map<string,string>();
  if(rows.length){
    const {data:pfs}=await sb().from("portfolios").select("user_id,slug").in("user_id",rows.map(r=>r.id));
    for(const pf of pfs??[]){counts.set(pf.user_id,(counts.get(pf.user_id)??0)+1);if(pf.slug)slugs.set(pf.user_id,pf.slug)}
  }
  return{total:count??0,rows:rows.map(r=>({...r,username:r.username||slugs.get(r.id)||"",
    portfolio_count:counts.get(r.id)??0}))};
}

export interface PortfolioFilter{q?:string;status?:string;featured?:boolean;template?:string;owner?:string;page?:number;perPage?:number}
export async function fetchPortfolios(f:PortfolioFilter):Promise<{rows:AdminPortfolioRow[];total:number}>{
  const perPage=f.perPage??10,page=f.page??1;
  if(demoMode){
    const db=demoDB();let rows=[...db.portfolios];
    const q=(f.q??"").toLowerCase();
    if(q)rows=rows.filter(p=>(p.name+p.slug+p.owner_email).toLowerCase().includes(q));
    if(f.status==="published")rows=rows.filter(p=>p.published);
    if(f.status==="draft")rows=rows.filter(p=>!p.published);
    if(f.featured)rows=rows.filter(p=>p.featured);
    if(f.template)rows=rows.filter(p=>resolveTemplateId(p.template)===f.template);
    if(f.owner)rows=rows.filter(p=>(p.owner_name+p.owner_email).toLowerCase().includes(f.owner!.toLowerCase()));
    rows.sort((a,b)=>b.updated_at.localeCompare(a.updated_at));
    return{rows:rows.slice((page-1)*perPage,page*perPage),total:rows.length};
  }
  let query=sb().from("portfolios")
    .select("*,profiles!portfolios_user_id_fkey(name,email)",{count:"exact"});
  const q=esc(f.q??"");
  if(q)query=query.or(`slug.ilike.%${q}%,content->>name.ilike.%${q}%`);
  if(f.status==="published")query=query.eq("published",true);
  if(f.status==="draft")query=query.eq("published",false);
  if(f.template)query=query.eq("template",f.template);
  if(f.owner){
    const {data:owners}=await sb().from("profiles").select("id")
      .or(`name.ilike.%${esc(f.owner)}%,email.ilike.%${esc(f.owner)}%`).limit(50);
    query=query.in("user_id",(owners??[]).map(o=>o.id));
  }
  if(f.featured){
    const {data:feat}=await sb().from("published_portfolios").select("user_id").eq("featured",true);
    query=query.in("user_id",(feat??[]).map(o=>o.user_id));
  }
  const {data,count,error}=await query.order("updated_at",{ascending:false})
    .range((page-1)*perPage,page*perPage-1);
  if(error)throw new Error(error.message);
  const rows=(data??[]) as any[];
  const pub=new Map<string,any>();
  if(rows.length){
    const {data:pubs}=await sb().from("published_portfolios")
      .select("user_id,slug,featured,view_count").in("user_id",rows.map(r=>r.user_id));
    for(const p of pubs??[])pub.set(p.user_id,p);
  }
  return{total:count??0,rows:rows.map(r=>({
    user_id:r.user_id,owner_name:r.profiles?.name??"",owner_email:r.profiles?.email??"",
    name:r.content?.name??r.profiles?.name??"",slug:r.slug??pub.get(r.user_id)?.slug??"",
    template:r.template,published:!!pub.get(r.user_id)||r.published,
    featured:!!pub.get(r.user_id)?.featured,views:pub.get(r.user_id)?.view_count??0,
    created_at:r.created_at,updated_at:r.updated_at}))};
}

export async function fetchTemplates():Promise<AdminTemplateRow[]>{
  if(demoMode)return[...demoDB().templates].sort((a,b)=>a.sort_order-b.sort_order);
  const [{data,error},usage,events]=await Promise.all([
    sb().from("templates").select("*").order("sort_order"),
    rpc<any[]>("admin_template_usage").catch(()=>[]),
    sb().from("template_event_daily").select("template_id,event,count"),
  ]);
  if(error)throw new Error(error.message);
  const usageMap=new Map((usage??[]).map((u:any)=>[u.template_id,u]));
  const evMap=new Map<string,{previews:number;selections:number}>();
  for(const e of events.data??[]){
    const cur=evMap.get(e.template_id)??{previews:0,selections:0};
    if(e.event==="preview")cur.previews+=Number(e.count);else cur.selections+=Number(e.count);
    evMap.set(e.template_id,cur);
  }
  const rows=(data??[]) as any[];
  const known=new Set(rows.map(r=>r.id));
  const merged:AdminTemplateRow[]=rows.map(r=>({
    id:r.id,name:r.name,description:r.description??"",category:r.category??"Professional",
    plan:r.plan,active:r.active,featured:!!r.featured,sort_order:r.sort_order??0,
    thumbnail_url:r.thumbnail_url??"",
    portfolios:Number(usageMap.get(r.id)?.portfolios??0),
    published:Number(usageMap.get(r.id)?.published??0),
    previews:evMap.get(r.id)?.previews??0,selections:evMap.get(r.id)?.selections??0}));
  /* Registry templates missing from DB (migration 0002 not run yet) still
     show, marked inactive, so the admin sees what to seed. */
  for(const t of TEMPLATES)if(!known.has(t.id))merged.push({
    id:t.id,name:t.name,description:t.description,category:t.category,plan:t.plan,
    active:false,featured:false,sort_order:999,thumbnail_url:"",portfolios:0,published:0,previews:0,selections:0});
  return merged.sort((a,b)=>a.sort_order-b.sort_order);
}

export async function fetchSubscriptions(){
  if(demoMode){const db=demoDB();return{users:db.users,requests:db.requests,entitlements:db.entitlements}}
  const [{data:users,error:e1},{data:requests,error:e2},{data:ents,error:e3}]=await Promise.all([
    sb().from("profiles").select("*").order("created_at",{ascending:false}).limit(200),
    sb().from("upgrade_requests").select("*").order("created_at",{ascending:false}).limit(100),
    sb().from("entitlement_history").select("*").order("created_at",{ascending:false}).limit(100),
  ]);
  const err=e1??e2??e3;if(err)throw new Error(err.message);
  const emailById=new Map((users??[]).map((u:any)=>[u.id,u.email]));
  return{users:(users??[]).map((u:any)=>({...u,username:u.username??"",portfolio_count:0})) as AdminUserRow[],
    requests:(requests??[]).map((r:any)=>({...r,email:emailById.get(r.user_id)})) as UpgradeRow[],
    entitlements:(ents??[]).map((r:any)=>({...r,email:emailById.get(r.user_id)})) as EntitlementRow[]};
}

export async function fetchAudit(f:{q?:string;action?:string;page?:number;perPage?:number}){
  const perPage=f.perPage??15,page=f.page??1;
  if(demoMode){
    let rows=[...demoDB().audit];
    if(f.action)rows=rows.filter(r=>r.action.startsWith(f.action!));
    const q=(f.q??"").toLowerCase();
    if(q)rows=rows.filter(r=>(r.action+r.actor_email+r.target_id+r.reason).toLowerCase().includes(q));
    return{rows:rows.slice((page-1)*perPage,page*perPage),total:rows.length};
  }
  let query=sb().from("admin_audit_logs").select("*",{count:"exact"});
  if(f.action)query=query.like("action",f.action+"%");
  const q=esc(f.q??"");
  if(q)query=query.or(`action.ilike.%${q}%,actor_email.ilike.%${q}%,target_id.ilike.%${q}%`);
  const {data,count,error}=await query.order("created_at",{ascending:false})
    .range((page-1)*perPage,page*perPage-1);
  if(error)throw new Error(error.message);
  return{rows:(data??[]) as AuditRow[],total:count??0};
}

export async function fetchReports(f:{status?:string;q?:string;page?:number;perPage?:number}){
  const perPage=f.perPage??10,page=f.page??1;
  if(demoMode){
    let rows=[...demoDB().reports];
    if(f.status)rows=rows.filter(r=>r.status===f.status);
    const q=(f.q??"").toLowerCase();
    if(q)rows=rows.filter(r=>(r.slug+r.reason+r.reporter_email+r.details).toLowerCase().includes(q));
    return{rows:rows.slice((page-1)*perPage,page*perPage),total:rows.length};
  }
  let query=sb().from("portfolio_reports").select("*",{count:"exact"});
  if(f.status)query=query.eq("status",f.status);
  const q=esc(f.q??"");
  if(q)query=query.or(`slug.ilike.%${q}%,reporter_email.ilike.%${q}%,details.ilike.%${q}%`);
  const {data,count,error}=await query.order("created_at",{ascending:false})
    .range((page-1)*perPage,page*perPage-1);
  if(error)throw new Error(error.message);
  return{rows:(data??[]) as ReportRow[],total:count??0};
}

export async function fetchFeedback(f:{status?:string;category?:string;q?:string;page?:number;perPage?:number}){
  const perPage=f.perPage??10,page=f.page??1;
  if(demoMode){
    let rows=[...demoDB().feedback];
    if(f.status)rows=rows.filter(r=>r.status===f.status);
    if(f.category)rows=rows.filter(r=>r.category===f.category);
    const q=(f.q??"").toLowerCase();
    if(q)rows=rows.filter(r=>(r.subject+r.message+(r.user_email??"")).toLowerCase().includes(q));
    return{rows:rows.slice((page-1)*perPage,page*perPage),total:rows.length};
  }
  let query=sb().from("user_feedback").select("*",{count:"exact"});
  if(f.status)query=query.eq("status",f.status);
  if(f.category)query=query.eq("category",f.category);
  const q=esc(f.q??"");
  if(q)query=query.or(`subject.ilike.%${q}%,message.ilike.%${q}%`);
  const {data,count,error}=await query.order("created_at",{ascending:false})
    .range((page-1)*perPage,page*perPage-1);
  if(error)throw new Error(error.message);
  const rows=(data??[]) as any[];
  if(rows.length){
    const {data:profs}=await sb().from("profiles").select("id,email").in("id",rows.map(r=>r.user_id));
    const m=new Map((profs??[]).map((p:any)=>[p.id,p.email]));
    rows.forEach(r=>r.user_email=m.get(r.user_id));
  }
  return{rows:rows as FeedbackRow[],total:count??0};
}

export async function fetchSettingsHistory():Promise<HistoryRow[]>{
  if(demoMode)return demoDB().history;
  const {data,error}=await sb().from("settings_history").select("*")
    .order("created_at",{ascending:false}).limit(50);
  if(error)throw new Error(error.message);
  return(data??[]) as HistoryRow[];
}

export async function adminSearch(q:string){
  if(demoMode){
    const db=demoDB();const needle=q.toLowerCase();
    return{
      users:db.users.filter(u=>(u.name+u.email).toLowerCase().includes(needle)).slice(0,8),
      portfolios:db.portfolios.filter(p=>(p.name+p.slug).toLowerCase().includes(needle)).slice(0,8),
      templates:db.templates.filter(t=>(t.name+t.id).toLowerCase().includes(needle)).slice(0,8)};
  }
  return rpc<any>("admin_search",{q});
}

/* ---------------- Actions ---------------- */
async function act(demoFn:(db:DemoDB)=>void,prodFn:()=>Promise<any>,action:string){
  try{
    if(demoMode){const db=demoDB();demoFn(db);demoSave(db);return}
    await prodFn();
  }catch(e:any){
    /* Record failed operations for Needs Attention (best effort). */
    try{
      if(demoMode){const db=demoDB();demoAudit(db,action+".failed","operation","",{error:e.message});demoSave(db)}
      else await rpc("admin_log_failure",{p_action:action,p_details:{error:String(e.message??e).slice(0,300)}});
    }catch{}
    throw e;
  }
}
export const adminActions={
  setRole:(id:string,role:"user"|"admin",reason="")=>act(db=>{
      const admins=db.users.filter(u=>u.role==="admin").length;
      const u=db.users.find(x=>x.id===id);if(!u)throw new Error("User not found");
      if(u.role==="admin"&&role==="user"&&admins<=1)throw new Error("Cannot remove the last admin");
      demoAudit(db,"user.role","user",id,{from:u.role,to:role},reason);u.role=role;
    },()=>rpc("admin_set_role",{target_user:id,new_role:role,reason}),"user.role"),
  setPlan:(id:string,plan:Plan,expiry:string|null,reason="")=>act(db=>{
      const u=db.users.find(x=>x.id===id);if(!u)throw new Error("User not found");
      demoAudit(db,"user.plan","user",id,{from:u.plan,to:plan},reason);
      u.plan=plan;u.pro_expires_at=plan==="pro"?expiry:null;
      db.entitlements.unshift({id:"demo-e"+Date.now(),user_id:id,email:u.email,
        action:plan==="pro"?"grant":"revoke",plan,expires_at:u.pro_expires_at,reason,created_at:new Date().toISOString()});
    },()=>rpc("admin_set_plan",{target_user:id,new_plan:plan,expiry,reason}),"user.plan"),
  setStatus:(id:string,status:"active"|"suspended")=>act(db=>{
      const u=db.users.find(x=>x.id===id);if(!u)throw new Error("User not found");
      demoAudit(db,"user.status","user",id,{from:u.status,to:status});u.status=status;
    },()=>rpc("admin_set_user_status",{target_user:id,new_status:status}),"user.status"),
  approveUpgrade:(req:UpgradeRow,days=30)=>act(db=>{
      const expiry=new Date(Date.now()+days*864e5).toISOString();
      const r=db.requests.find(x=>x.id===req.id);if(r){r.status="approved";r.decided_at=new Date().toISOString();r.pro_expires_at=expiry}
      const u=db.users.find(x=>x.id===req.user_id);if(u){u.plan="pro";u.pro_expires_at=expiry}
      db.entitlements.unshift({id:"demo-e"+Date.now(),user_id:req.user_id,email:req.email,action:"approve",plan:"pro",expires_at:expiry,reason:"Upgrade request approved",created_at:new Date().toISOString()});
      demoAudit(db,"upgrade.approve","user",req.user_id,{request_id:req.id});
    },()=>rpc("admin_approve_upgrade",{request_id:req.id,days}),"upgrade.approve"),
  rejectUpgrade:(req:UpgradeRow)=>act(db=>{
      const r=db.requests.find(x=>x.id===req.id);if(r){r.status="rejected";r.decided_at=new Date().toISOString()}
      demoAudit(db,"upgrade.reject","user",req.user_id,{request_id:req.id});
    },()=>rpc("admin_reject_upgrade",{request_id:req.id}),"upgrade.reject"),
  setExpiry:(id:string,expiry:string)=>act(db=>{
      const u=db.users.find(x=>x.id===id);if(!u)throw new Error("User not found");
      u.pro_expires_at=expiry;u.plan=new Date(expiry)>new Date()?"pro":"free";
      demoAudit(db,"user.expiry","user",id,{expires_at:expiry});
    },()=>rpc("admin_set_pro_expiry",{target_user:id,expiry}),"user.expiry"),
  unpublish:(userId:string,reason="")=>act(db=>{
      const p=db.portfolios.find(x=>x.user_id===userId);
      if(!p||!p.published)throw new Error("Portfolio is not published");
      p.published=false;p.featured=false;
      demoAudit(db,"portfolio.unpublish","portfolio",userId,{slug:p.slug},reason);
    },()=>rpc("admin_unpublish_portfolio",{target_user:userId,reason}),"portfolio.unpublish"),
  setFeatured:(userId:string,featured:boolean)=>act(db=>{
      const p=db.portfolios.find(x=>x.user_id===userId);
      if(!p||!p.published)throw new Error("Only published portfolios can be featured");
      p.featured=featured;demoAudit(db,"portfolio.featured","portfolio",userId,{featured});
    },()=>rpc("admin_set_featured_portfolio",{target_user:userId,is_featured:featured}),"portfolio.featured"),
  updateTemplate:(t:AdminTemplateRow)=>act(db=>{
      const i=db.templates.findIndex(x=>x.id===t.id);
      if(i<0)throw new Error("Template not found");
      db.templates[i]={...db.templates[i],...t};
      demoAudit(db,"template.update","template",t.id,{name:t.name,plan:t.plan,active:t.active,featured:t.featured});
    },()=>rpc("admin_update_template",{p_id:t.id,p_name:t.name,p_description:t.description,
      p_category:t.category,p_plan:t.plan,p_active:t.active,p_featured:t.featured,
      p_sort_order:t.sort_order,p_thumbnail_url:t.thumbnail_url}),"template.update"),
  setSetting:async(key:keyof PlatformSettings,value:any,reason="")=>{
    const invalid=validateSettings(key,value);
    if(invalid)throw new Error(invalid);
    await act(db=>{
      const prev=(demoSettings() as any)[key];
      const next={...demoSettings(),[key]:value};demoSaveSettings(next);
      db.history.unshift({id:"demo-h"+Date.now(),key,prev_value:prev,new_value:value,reason,created_at:new Date().toISOString()});
      demoAudit(db,"settings.update","settings",key,{prev,new:value},reason);
    },()=>rpc("admin_set_setting",{p_key:key,p_value:value,reason}),"settings.update");
  },
  restoreSetting:(h:HistoryRow)=>act(db=>{
      if(h.prev_value==null)throw new Error("No previous value to restore");
      const current=(demoSettings() as any)[h.key];
      demoSaveSettings({...demoSettings(),[h.key]:h.prev_value});
      db.history.unshift({id:"demo-h"+Date.now(),key:h.key,prev_value:current,new_value:h.prev_value,
        reason:"Restored previous value",created_at:new Date().toISOString(),restored_from:h.id});
      demoAudit(db,"settings.restore","settings",h.key,{history_id:h.id});
    },()=>rpc("admin_restore_setting",{p_history_id:h.id}),"settings.restore"),
  setFlag:(key:FeatureFlagKey,enabled:boolean)=>act(db=>{
      try{localStorage.setItem("astropages:feature-flags",JSON.stringify({...demoFlags(),[key]:enabled}))}catch{}
      demoAudit(db,"feature_flag.update","feature_flag",key,{enabled});
    },()=>rpc("admin_set_feature_flag",{p_key:key,p_enabled:enabled}),"feature_flag.update"),
  updateReport:(id:string,status:string,resolution="")=>act(db=>{
      const r=db.reports.find(x=>x.id===id);if(!r)throw new Error("Report not found");
      r.status=status;r.resolution=resolution;
      demoAudit(db,"report.update","report",id,{status},resolution);
    },()=>rpc("admin_update_report",{p_id:id,p_status:status,p_resolution:resolution}),"report.update"),
  updateFeedback:(id:string,status:string)=>act(db=>{
      const r=db.feedback.find(x=>x.id===id);if(!r)throw new Error("Feedback not found");
      r.status=status;demoAudit(db,"feedback.update","feedback",id,{status});
    },()=>rpc("admin_update_feedback",{p_id:id,p_status:status}),"feedback.update"),
};

/* Public/user-side helpers (reporting, feedback, view + template tracking) */
export async function submitReport(slug:string,reason:string,details:string,email:string){
  if(demoMode){
    const db=demoDB();
    const existing=db.reports.find(r=>r.slug===slug&&["new","reviewing"].includes(r.status)
      &&r.reporter_email===email.toLowerCase());
    if(existing)return existing.id;
    const id="demo-rep"+Date.now();
    db.reports.unshift({id,slug,portfolio_user:null,reporter_email:email.toLowerCase(),
      reason,details,status:"new",resolution:"",created_at:new Date().toISOString()});
    demoSave(db);return id;
  }
  return rpc<string>("submit_portfolio_report",{p_slug:slug,p_reason:reason,p_details:details,p_email:email});
}
export async function submitFeedback(userId:string,category:string,subject:string,message:string){
  if(demoMode){
    const db=demoDB();
    db.feedback.unshift({id:"demo-f"+Date.now(),user_id:userId,category,subject,message,
      status:"new",created_at:new Date().toISOString()});
    demoSave(db);return;
  }
  const {error}=await sb().from("user_feedback").insert({user_id:userId,category,subject,message});
  if(error)throw new Error(error.message);
}
export async function fetchMyFeedback(userId:string):Promise<FeedbackRow[]>{
  if(demoMode)return demoDB().feedback.filter(f=>f.user_id===userId);
  const {data,error}=await sb().from("user_feedback").select("*")
    .eq("user_id",userId).order("created_at",{ascending:false}).limit(20);
  if(error)throw new Error(error.message);
  return(data??[]) as FeedbackRow[];
}
export function trackView(slug:string){
  try{
    const key=`astropages:viewed:${slug}:${new Date().toISOString().slice(0,10)}`;
    if(sessionStorage.getItem(key))return;
    sessionStorage.setItem(key,"1");
  }catch{}
  if(demoMode){
    const db=demoDB();const p=db.portfolios.find(x=>x.slug===slug);
    if(p){p.views++;demoSave(db)}return;
  }
  void rpc("increment_portfolio_view",{p_slug:slug}).catch(()=>{});
}
export function trackTemplateEvent(templateId:string,event:"preview"|"selection"){
  if(demoMode){
    const db=demoDB();const t=db.templates.find(x=>x.id===resolveTemplateId(templateId));
    if(t){if(event==="preview")t.previews++;else t.selections++;demoSave(db)}return;
  }
  void rpc("track_template_event",{p_template:resolveTemplateId(templateId),p_event:event}).catch(()=>{});
}
export type {TemplateId,DayPoint};

/** Public template metadata (admin-edited name/category/plan/active/order).
 *  Returns null when unavailable (e.g. migration 0003 not run yet) so the
 *  gallery falls back to the code registry. */
export async function fetchPublicTemplateMeta():Promise<
  {id:string;name:string;description:string;category:string;plan:string;
   active:boolean;featured:boolean;sort_order:number}[]|null>{
  try{
    if(demoMode)return demoDB().templates.map(t=>({id:t.id,name:t.name,
      description:t.description,category:t.category,plan:t.plan,active:t.active,
      featured:t.featured,sort_order:t.sort_order}));
    const {data,error}=await sb().from("templates")
      .select("id,name,description,category,plan,active,featured,sort_order")
      .order("sort_order");
    if(error||!data?.length)return null;
    return data as any[];
  }catch{return null}
}
