"use client";
import React,{useCallback,useEffect,useState} from "react";
import Reveal from "@/components/Reveal";
import {staggerDelay} from "@/lib/reveal";
import Link from "next/link";
import {Flag,MessageSquareWarning,CreditCard,AlertTriangle,ArrowRight} from "lucide-react";
import {Card,useToast} from "@/components/ui/ui";
import {fetchStats,type AdminStats,type Attention,type AuditRow} from "@/lib/admin/data";
import {BarChart,DonutChart,EmptyState,ErrorState,LineChart,LoadingRows,RangeFilter,StatCard,fmtDateTime} from "@/components/admin/ui";
import type {DayPoint} from "@/lib/admin/logic";

export default function AdminDashboard(){
 const toast=useToast();
 const [days,setDays]=useState<number|null>(30);
 const [stats,setStats]=useState<AdminStats|null>(null);
 const [attention,setAttention]=useState<Attention|null>(null);
 const [series,setSeries]=useState<{registrations:DayPoint[];portfolios_created:DayPoint[];published:DayPoint[]}|null>(null);
 const [audit,setAudit]=useState<AuditRow[]>([]);
 const [error,setError]=useState<string|null>(null);
 const load=useCallback(async()=>{
   setError(null);
   try{
     const r=await fetchStats(days);
     setStats(r.stats);setAttention(r.attention);setSeries(r.series);setAudit(r.recentAudit);
   }catch(e:any){setError(e.message)}
 },[days]);
 useEffect(()=>{void load()},[load]);
 if(error)return <ErrorState message={error} onRetry={()=>void load()}/>;
 if(!stats||!series)return <LoadingRows rows={6}/>;
 const attentionItems=[
   {count:attention?.pending_reports??0,label:"portfolio reports awaiting review",href:"/admin/reports",Icon:Flag},
   {count:attention?.new_feedback??0,label:"unread feedback messages",href:"/admin/feedback",Icon:MessageSquareWarning},
   {count:attention?.pending_upgrades??0,label:"pending upgrade requests",href:"/admin/subscriptions",Icon:CreditCard},
   {count:attention?.failed_ops_7d??0,label:"failed admin operations (7 days)",href:"/admin/activity",Icon:AlertTriangle},
 ].filter(i=>i.count>0);
 return <div className="space-y-6">
   <section aria-label="Needs attention">
     <Reveal type="rise"><h2 className="font-display font-bold text-xl mb-3">Needs Attention</h2></Reveal>
     {attentionItems.length===0
       ?<Card className="p-5"><p className="text-sm text-muted-foreground">All clear — no pending reports, unread feedback, upgrade requests or failed operations.</p></Card>
       :<div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
         {attentionItems.map(({count,label,href,Icon},ai)=>
           <Reveal key={href+label} type="pop" delay={staggerDelay(ai)} className="h-full [&>*]:block [&>*]:h-full"><Link href={href}>
             <Card className="p-5 h-full transition hover:-translate-y-0.5 hover:border-amber-400/50">
               <Icon size={20} className="text-amber-500"/>
               <p className="font-display text-3xl font-extrabold mt-2">{count}</p>
               <p className="text-sm text-muted-foreground mt-1">{label}</p>
               <p className="text-sm font-semibold text-accent mt-3 inline-flex items-center gap-1">Review <ArrowRight size={14}/></p>
             </Card></Link></Reveal>)}
       </div>}
   </section>

   <section className="grid grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Platform statistics">
     <StatCard delay={staggerDelay(0)} label="Total users" value={stats.total_users} hint={`${stats.new_users_7d} new in the last 7 days`}/>
     <StatCard delay={staggerDelay(1)} label="Active users" value={stats.active_users_30d} hint="Signed in or edited a portfolio in 30 days"/>
     <StatCard delay={staggerDelay(2)} label="Portfolios" value={stats.total_portfolios} hint={`${stats.published} published · ${stats.total_portfolios-stats.published} drafts`}/>
     <StatCard delay={staggerDelay(3)} label="Portfolio page views" value={stats.total_views} hint="Aggregate views, no visitor tracking"/>
     <StatCard delay={staggerDelay(0)} label="Free users" value={stats.free_users}/>
     <StatCard delay={staggerDelay(1)} label="Premium users" value={stats.premium_users} hint="Active, unexpired Pro"/>
     <StatCard delay={staggerDelay(2)} label="Active templates" value={stats.active_templates}/>
     <StatCard delay={staggerDelay(3)} label="Revenue" value="—" hint="Billing not connected — manual entitlements only"/>
   </section>

   <div className="flex flex-wrap items-center gap-3">
     <h2 className="font-display font-bold text-xl flex-1">Growth</h2>
     <RangeFilter value={days} onChange={setDays}/>
   </div>
   <Reveal type="rise"><section className="grid lg:grid-cols-2 gap-4">
     <Card className="p-5"><h3 className="font-display font-bold mb-4">New registrations</h3>
       <LineChart points={series.registrations} label="New registrations"/></Card>
     <Card className="p-5"><h3 className="font-display font-bold mb-4">Portfolios created</h3>
       <LineChart points={series.portfolios_created} color="rgb(var(--violet))" label="Portfolios created"/></Card>
     <Card className="p-5"><h3 className="font-display font-bold mb-4">Published vs draft</h3>
       <DonutChart label="Published versus draft portfolios" parts={[
         {label:"Published",count:stats.published,color:"rgb(var(--accent))"},
         {label:"Draft",count:Math.max(0,stats.total_portfolios-stats.published),color:"rgb(var(--muted-foreground))"}]}/></Card>
     <Card className="p-5"><h3 className="font-display font-bold mb-4">Free vs Premium</h3>
       <DonutChart label="Free versus premium users" parts={[
         {label:"Free",count:stats.free_users,color:"rgb(var(--muted-foreground))"},
         {label:"Premium",count:stats.premium_users,color:"rgb(var(--violet))"}]}/></Card>
   </section></Reveal>

   <section>
     <div className="flex items-center gap-3 mb-3">
       <h2 className="font-display font-bold text-xl flex-1">Recent activity</h2>
       <Link href="/admin/activity" className="text-sm font-semibold text-accent hover:underline">Full activity log →</Link>
     </div>
     {audit.length===0
       ?<EmptyState title="No admin activity yet" body="Role, plan, moderation and settings changes will be recorded here."/>
       :<Card className="divide-y divide-border">
         {audit.map(a=><div key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3.5 text-sm">
           <span className="font-mono2 text-xs font-semibold">{a.action}</span>
           <span className="text-muted-foreground truncate">{a.actor_email}{a.target_id?` → ${a.target_type} ${a.target_id.slice(0,18)}`:""}</span>
           <span className="flex-1"/>
           <time className="text-xs text-muted-foreground">{fmtDateTime(a.created_at)}</time>
         </div>)}
       </Card>}
   </section>
 </div>;
}
