"use client";
import React,{useState} from "react";
import {Loader2} from "lucide-react";
import {Card,Skeleton} from "@/components/ui/ui";
import type {DayPoint} from "@/lib/admin/logic";
import Reveal from "@/components/Reveal";

export const fmtDate=(iso?:string|null)=>iso?new Date(iso).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"}):"—";
export const fmtDateTime=(iso?:string|null)=>iso?new Date(iso).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"—";

export function StatCard({label,value,hint,delay=0}:{label:string;value:React.ReactNode;hint?:string;delay?:number}){
 return <Reveal type="pop" delay={delay} className="h-full [&>*]:h-full"><Card className="p-5 h-full">
   <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
   <p className="mt-1.5 font-display text-3xl font-extrabold">{value}</p>
   {hint&&<p className="text-xs text-muted-foreground mt-1">{hint}</p>}
 </Card></Reveal>;
}
export function Badge({children,tone="muted"}:{children:React.ReactNode;tone?:string}){
 const tones:Record<string,string>={
   muted:"bg-muted text-muted-foreground",
   green:"bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
   amber:"bg-amber-400/15 text-amber-700 dark:text-amber-300",
   red:"bg-red-500/15 text-red-600 dark:text-red-300",
   violet:"bg-violet-500/15 text-violet-700 dark:text-violet-300",
   cyan:"bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
 };
 return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${tones[tone]??tones.muted}`}>{children}</span>;
}
export const statusTone=(s:string)=>({active:"green",published:"green",approved:"green",resolved:"green",completed:"green",
 suspended:"red",rejected:"red",new:"amber",pending:"amber",reviewing:"cyan",planned:"violet",dismissed:"muted",draft:"muted"} as Record<string,string>)[s]??"muted";

export function LoadingRows({rows=4}:{rows?:number}){
 return <div className="space-y-3" aria-busy="true" aria-label="Loading">
   {Array.from({length:rows}).map((_,i)=><Skeleton key={i} className="h-16"/>)}</div>;
}
export function EmptyState({title,body}:{title:string;body?:string}){
 return <div className="rounded-2xl border border-dashed border-border p-10 text-center">
   <p className="font-display font-bold">{title}</p>
   {body&&<p className="text-sm text-muted-foreground mt-1">{body}</p>}</div>;
}
export function ErrorState({message,onRetry}:{message:string;onRetry?:()=>void}){
 return <div role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 text-center">
   <p className="font-display font-bold text-red-600 dark:text-red-300">Could not load</p>
   <p className="text-sm text-muted-foreground mt-1">{message}</p>
   {onRetry&&<button type="button" onClick={onRetry}
     className="mt-4 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted">Retry</button>}
 </div>;
}
export function Pagination({page,pages,total,onPage}:{page:number;pages:number;total:number;onPage:(p:number)=>void}){
 if(pages<=1)return <p className="text-xs text-muted-foreground mt-3">{total} result{total===1?"":"s"}</p>;
 return <div className="flex items-center gap-3 mt-4">
   <button type="button" disabled={page<=1} onClick={()=>onPage(page-1)}
     className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium disabled:opacity-40 hover:bg-muted">Previous</button>
   <span className="text-sm text-muted-foreground">Page {page} of {pages} · {total} results</span>
   <button type="button" disabled={page>=pages} onClick={()=>onPage(page+1)}
     className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium disabled:opacity-40 hover:bg-muted">Next</button>
 </div>;
}
export function ConfirmAction({open,title,body,confirmLabel="Confirm",danger=false,withReason=false,busy=false,onCancel,onConfirm}:{
 open:boolean;title:string;body:string;confirmLabel?:string;danger?:boolean;withReason?:boolean;busy?:boolean;
 onCancel:()=>void;onConfirm:(reason:string)=>void}){
 const [reason,setReason]=useState("");
 if(!open)return null;
 return <div className="ui-overlay fixed inset-0 z-[120] grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label={title}>
   <Card className="ui-modal max-w-md w-full p-6">
     <h3 className="font-display font-bold text-lg">{title}</h3>
     <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{body}</p>
     {withReason&&<label className="block mt-4 text-sm font-medium">Reason (recorded in the audit log)
       <textarea value={reason} onChange={e=>setReason(e.target.value)} rows={3}
         className="mt-1.5 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm outline-none focus:border-accent/70"
         placeholder="Why is this action being taken?"/></label>}
     <div className="flex gap-3 mt-6 justify-end">
       <button type="button" onClick={onCancel} disabled={busy}
         className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted disabled:opacity-50">Cancel</button>
       <button type="button" disabled={busy} onClick={()=>onConfirm(reason)}
         className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${danger?"bg-red-600":"bg-gradient-to-r from-accent to-violet2"}`}>
         {busy&&<Loader2 size={15} className="animate-spin"/>}{confirmLabel}</button>
     </div>
   </Card>
 </div>;
}
export function RangeFilter({value,onChange}:{value:number|null;onChange:(d:number|null)=>void}){
 const opts:{label:string;days:number|null}[]=[{label:"7 days",days:7},{label:"30 days",days:30},{label:"90 days",days:90},{label:"All time",days:null}];
 return <div className="inline-flex rounded-full border border-border bg-muted/60 p-0.5" role="group" aria-label="Date range">
   {opts.map(o=><button key={o.label} type="button" aria-pressed={value===o.days} onClick={()=>onChange(o.days)}
     className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${value===o.days?"bg-card shadow-sm":"text-muted-foreground hover:text-foreground"}`}>{o.label}</button>)}
 </div>;
}
/* Downsample long series so charts stay readable (all-time view). */
function downsample(points:DayPoint[],max=60):DayPoint[]{
 if(points.length<=max)return points;
 const size=Math.ceil(points.length/max);const out:DayPoint[]=[];
 for(let i=0;i<points.length;i+=size)
   out.push({day:points[i].day,count:points.slice(i,i+size).reduce((a,p)=>a+p.count,0)});
 return out;
}
export function LineChart({points,color="rgb(var(--accent))",label}:{points:DayPoint[];color?:string;label:string}){
 const pts=downsample(points);
 const max=Math.max(1,...pts.map(p=>p.count));
 const W=640,H=180,P=28;
 const x=(i:number)=>P+(i/Math.max(1,pts.length-1))*(W-2*P);
 const y=(v:number)=>H-P-(v/max)*(H-2*P);
 const path=pts.map((p,i)=>`${i===0?"M":"L"}${x(i).toFixed(1)},${y(p.count).toFixed(1)}`).join(" ");
 const total=points.reduce((a,p)=>a+p.count,0);
 if(total===0)return <EmptyState title="No data in this range" body={`${label} will appear here as activity happens.`}/>;
 return <figure>
   <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${label}: ${total} total`}>
     <line x1={P} y1={H-P} x2={W-P} y2={H-P} stroke="rgb(var(--border))"/>
     <path d={`${path} L${x(pts.length-1)},${H-P} L${x(0)},${H-P} Z`} fill={color} opacity={0.14}/>
     <path d={path} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round"/>
     {pts.map((p,i)=><circle key={p.day} cx={x(i)} cy={y(p.count)} r={3} fill={color}>
       <title>{p.day}: {p.count}</title></circle>)}
     <text x={P} y={16} fontSize={12} fill="rgb(var(--muted-foreground))">peak {max}</text>
   </svg>
   <figcaption className="flex justify-between text-xs text-muted-foreground">
     <span>{pts[0]?.day}</span><span>{total} total</span><span>{pts[pts.length-1]?.day}</span></figcaption>
 </figure>;
}
export function BarChart({items,label}:{items:{label:string;count:number}[];label:string}){
 const max=Math.max(1,...items.map(i=>i.count));
 if(items.every(i=>i.count===0))return <EmptyState title="No data yet" body={`${label} will appear here as activity happens.`}/>;
 return <div className="space-y-2.5" role="img" aria-label={label}>
   {items.map(i=><div key={i.label} className="grid grid-cols-[130px_1fr_44px] items-center gap-3 text-sm">
     <span className="truncate text-muted-foreground">{i.label}</span>
     <span className="h-4 rounded-full bg-muted overflow-hidden">
       <span className="block h-full rounded-full bg-gradient-to-r from-accent to-violet2" style={{width:`${(i.count/max)*100}%`}}/></span>
     <span className="font-semibold text-right">{i.count}</span>
   </div>)}
 </div>;
}
export function DonutChart({parts,label}:{parts:{label:string;count:number;color:string}[];label:string}){
 const total=parts.reduce((a,p)=>a+p.count,0);
 if(total===0)return <EmptyState title="No data yet" body={label}/>;
 let acc=0;const R=70,C=2*Math.PI*R;
 return <div className="flex items-center gap-6">
   <svg viewBox="0 0 180 180" className="w-36 h-36 shrink-0" role="img" aria-label={label}>
     {parts.map(p=>{
       const frac=p.count/total;const el=<circle key={p.label} cx={90} cy={90} r={R} fill="none"
         stroke={p.color} strokeWidth={26} strokeDasharray={`${frac*C} ${C}`}
         strokeDashoffset={-acc*C} transform="rotate(-90 90 90)"><title>{p.label}: {p.count}</title></circle>;
       acc+=frac;return el;
     })}
     <text x={90} y={96} textAnchor="middle" fontSize={22} fontWeight={800} fill="rgb(var(--foreground))">{total}</text>
   </svg>
   <ul className="space-y-2 text-sm">
     {parts.map(p=><li key={p.label} className="flex items-center gap-2">
       <span className="w-3 h-3 rounded" style={{background:p.color}} aria-hidden="true"/>
       {p.label} <strong>{p.count}</strong>
       <span className="text-muted-foreground">({Math.round(p.count/total*100)}%)</span></li>)}
   </ul>
 </div>;
}
export const inputClsAdmin="rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20";
export function TableWrap({children}:{children:React.ReactNode}){
 return <Reveal type="fade"><div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card2">
   <table className="w-full min-w-[760px] text-sm">{children}</table></div></Reveal>;
}
export const Th=({children}:{children?:React.ReactNode})=>
 <th className="text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground px-4 py-3 border-b border-border">{children}</th>;
export const Td=({children,className="",title}:{children?:React.ReactNode;className?:string;title?:string})=>
 <td title={title} className={`px-4 py-3 border-b border-border/60 align-middle ${className}`}>{children}</td>;
