"use client";
import React,{useCallback,useEffect,useState} from "react";
import Reveal from "@/components/Reveal";
import {staggerDelay} from "@/lib/reveal";
import {Card} from "@/components/ui/ui";
import {fetchStats,fetchTemplates,type AdminStats,type AdminTemplateRow} from "@/lib/admin/data";
import {conversionRate,type DayPoint} from "@/lib/admin/logic";
import {BarChart,DonutChart,ErrorState,LineChart,LoadingRows,RangeFilter,StatCard} from "@/components/admin/ui";

export default function AnalyticsPage(){
 const [days,setDays]=useState<number|null>(30);
 const [stats,setStats]=useState<AdminStats|null>(null);
 const [series,setSeries]=useState<{registrations:DayPoint[];portfolios_created:DayPoint[];published:DayPoint[]}|null>(null);
 const [templates,setTemplates]=useState<AdminTemplateRow[]>([]);
 const [error,setError]=useState<string|null>(null);
 const load=useCallback(async()=>{
   setError(null);
   try{
     const [r,t]=await Promise.all([fetchStats(days),fetchTemplates()]);
     setStats(r.stats);setSeries(r.series);setTemplates(t);
   }catch(e:any){setError(e.message)}
 },[days]);
 useEffect(()=>{void load()},[load]);
 if(error)return <ErrorState message={error} onRetry={()=>void load()}/>;
 if(!stats||!series)return <LoadingRows rows={6}/>;
 const byUsage=[...templates].sort((a,b)=>b.portfolios-a.portfolios);
 const freeAdoption=templates.filter(t=>t.plan==="free").reduce((a,t)=>a+t.portfolios,0);
 const proAdoption=templates.filter(t=>t.plan==="pro").reduce((a,t)=>a+t.portfolios,0);
 return <div className="space-y-6">
   <div className="flex flex-wrap items-center gap-3">
     <p className="text-sm text-muted-foreground flex-1">
       Real platform data only. Page views are aggregate counts — no visitor tracking or personal data.
     </p>
     <RangeFilter value={days} onChange={setDays}/>
   </div>
   <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
     <StatCard delay={staggerDelay(0)} label="Total users" value={stats.total_users}/>
     <StatCard delay={staggerDelay(1)} label="Portfolios" value={stats.total_portfolios} hint={`${stats.published} published`}/>
     <StatCard delay={staggerDelay(2)} label="Page views" value={stats.total_views} hint="All published portfolios"/>
     <StatCard delay={staggerDelay(3)} label="Active users" value={stats.active_users_30d} hint="Last 30 days"/>
   </section>
   <Reveal type="rise"><section className="grid lg:grid-cols-2 gap-4">
     <Card className="p-5"><h3 className="font-display font-bold mb-4">Registrations over time</h3>
       <LineChart points={series.registrations} label="Registrations"/></Card>
     <Card className="p-5"><h3 className="font-display font-bold mb-4">Portfolio creation over time</h3>
       <LineChart points={series.portfolios_created} color="rgb(var(--violet))" label="Portfolios created"/></Card>
     <Card className="p-5"><h3 className="font-display font-bold mb-4">Published over time</h3>
       <LineChart points={series.published} color="#10B981" label="Published portfolios"/></Card>
     <Card className="p-5"><h3 className="font-display font-bold mb-4">Free vs Premium users</h3>
       <DonutChart label="Free versus premium users" parts={[
         {label:"Free",count:stats.free_users,color:"rgb(var(--muted-foreground))"},
         {label:"Premium",count:stats.premium_users,color:"rgb(var(--violet))"}]}/></Card>
     <Card className="p-5"><h3 className="font-display font-bold mb-4">Top templates by portfolios</h3>
       <BarChart label="Portfolios per template"
         items={byUsage.slice(0,8).map(t=>({label:t.name,count:t.portfolios}))}/></Card>
     <Card className="p-5"><h3 className="font-display font-bold mb-4">Template performance</h3>
       <div className="space-y-2.5 text-sm">
         {byUsage.slice(0,8).map(t=>{const conv=conversionRate(t.previews,t.selections);return (
           <div key={t.id} className="flex items-center gap-3">
             <span className="flex-1 truncate">{t.name}
               <span className="text-muted-foreground"> · {t.plan==="pro"?"Premium":"Free"}</span></span>
             <span className="text-muted-foreground">{t.previews} previews</span>
             <span className="text-muted-foreground">{t.selections} chosen</span>
             <span className="font-semibold w-16 text-right">{conv===null?"—":`${conv}%`}</span>
           </div>)})}
         <p className="text-xs text-muted-foreground pt-2">
           Conversion = selections ÷ previews (shown from 10 previews). Free-template portfolios: {freeAdoption} ·
           Premium-template portfolios: {proAdoption}.
         </p>
       </div></Card>
   </section></Reveal>
 </div>;
}
