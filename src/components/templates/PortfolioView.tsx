"use client";
import React,{useEffect,useMemo,useState} from "react";
import {Github,Linkedin,Globe,Mail,Twitter,ExternalLink,GraduationCap,Briefcase,MapPin,ShieldCheck,Code2,Sparkles,Download,X,Send,CalendarCheck,Camera,Terminal,Star} from "lucide-react";
import type {PortfolioData,Project} from "@/types";
import {DEFAULT_APPEARANCE,normalizeAppearance,resolveTemplateId,templateMeta} from "@/types";
import {uniqueProjectSlugs} from "@/lib/utilities/logic";
import {resolvePortfolioMode} from "@/lib/utilities/logic";
import Reveal from "@/components/Reveal";
import type {RevealType} from "@/lib/reveal";

/* Portfolio rendering is deliberately independent of the AstroPages app
   theme: colours come from the owner's appearance + the template palette,
   never from app CSS variables. Mode resolution: light / dark / system
   (visitor's OS) / template-default. */

interface Pal{bg:string;fg:string;muted:string;card:string;border:string;accent:string;secondary:string;chip:string;onAccent:string}
const TEMPLATE_LOOK:Record<string,{accent:string;secondary:string;lightBg?:string;darkBg?:string;font?:string}>={
 "astro-minimal":{accent:"#334155",secondary:"#94A3B8",lightBg:"#FAF8F4",darkBg:"#14161C",font:"font-serif2"},
 "developer-terminal":{accent:"#4ADE80",secondary:"#22D3EE",lightBg:"#F2F7F2",darkBg:"#0A0F0A",font:"font-mono2"},
 "bento-grid":{accent:"#8B5CF6",secondary:"#D946EF",lightBg:"#F5F3FF",darkBg:"#0D0A1F"},
 "creative-studio":{accent:"#E4572E",secondary:"#F2A007",lightBg:"#FFF9F2",darkBg:"#171210"},
 "cyber-neon":{accent:"#39D5FF",secondary:"#8B5CF6",lightBg:"#EFF6FF",darkBg:"#080D18"},
 "corporate-executive":{accent:"#1E3A5F",secondary:"#C9A227",lightBg:"#F4F6FA",darkBg:"#0B1220",font:"font-serif2"},
 "glass-studio":{accent:"#7C3AED",secondary:"#EC4899",lightBg:"#EEF2FF",darkBg:"#12101F"},
 "editorial-magazine":{accent:"#B91C1C",secondary:"#111827",lightBg:"#FDFBF7",darkBg:"#141311",font:"font-serif2"},
 "student-launch":{accent:"#0F766E",secondary:"#2563EB",lightBg:"#F6FBF9",darkBg:"#0C1514"},
 "photography-gallery":{accent:"#E7E5E4",secondary:"#A8A29E",lightBg:"#FAFAF9",darkBg:"#0A0A0A"},
 "freelancer-pro":{accent:"#4F46E5",secondary:"#F59E0B",lightBg:"#F8F8FF",darkBg:"#10101E"},
 "cosmic-motion":{accent:"#A78BFA",secondary:"#38BDF8",lightBg:"#EEF2FF",darkBg:"#070714"},
};
export const GRADIENT_PRESETS:Record<string,string>={
 "aurora":"linear-gradient(135deg,#0F2027,#203A43 55%,#2C5364)",
 "sunset":"linear-gradient(135deg,#2B1055,#7597DE)",
 "violet-dusk":"linear-gradient(160deg,#1E1B4B,#4C1D95 60%,#7C3AED)",
 "ocean":"linear-gradient(150deg,#082F49,#0369A1 60%,#38BDF8)",
 "peach":"linear-gradient(150deg,#FFF7ED,#FED7AA 55%,#FDBA74)",
 "mint":"linear-gradient(150deg,#ECFDF5,#A7F3D0 55%,#6EE7B7)",
};
function palette(d:PortfolioData,mode:"light"|"dark"):Pal{
 const a=normalizeAppearance(d.appearance);
 const look=TEMPLATE_LOOK[resolveTemplateId(d.template)]??TEMPLATE_LOOK["astro-minimal"];
 /* Default appearance values mean "not customised" -> template palette wins,
    so a light template is not forced dark by the legacy default background. */
 const accent=a.accent.toLowerCase()===DEFAULT_APPEARANCE.accent.toLowerCase()?look.accent:a.accent;
 const secondary=(a.secondary??"").toLowerCase()===DEFAULT_APPEARANCE.secondary!.toLowerCase()||!a.secondary?look.secondary:a.secondary;
 const customBg=a.background.toLowerCase()!==DEFAULT_APPEARANCE.background.toLowerCase();
 const bg=customBg?a.background:(mode==="light"?(look.lightBg??"#FAFAF8"):(look.darkBg??"#0D0F16"));
 if(mode==="light")return{bg,fg:"#1B1E28",muted:"#565D6E",card:"#FFFFFF",border:"rgba(20,24,40,.13)",accent,secondary,chip:"rgba(20,24,40,.06)",onAccent:"#FFFFFF"};
 return{bg,fg:"#F1F5F9",muted:"#9AA6BC",card:"rgba(255,255,255,.045)",border:"rgba(255,255,255,.13)",accent,secondary,chip:"rgba(255,255,255,.08)",onAccent:"#0B0E16"};
}
function fontCls(d:PortfolioData){
 const a=normalizeAppearance(d.appearance);
 if(a.font==="editorial"||a.font==="elegant")return"font-serif2";
 if(a.font==="technical")return"font-mono2";
 return TEMPLATE_LOOK[resolveTemplateId(d.template)]?.font??"font-sans";
}
function useSystemDark(){
 const [dark,setDark]=useState(false);
 useEffect(()=>{
   const mq=window.matchMedia("(prefers-color-scheme: dark)");
   const update=()=>setDark(mq.matches);update();
   mq.addEventListener("change",update);
   return()=>mq.removeEventListener("change",update);
 },[]);
 return dark;
}
function Socials({d,p}:{d:PortfolioData;p:Pal}){
 const showEmail=d.contact?.showEmail!==false;
 const items=[{u:d.socials.github,I:Github,l:"GitHub"},{u:d.socials.linkedin,I:Linkedin,l:"LinkedIn"},{u:d.socials.website,I:Globe,l:"Website"},{u:d.socials.twitter,I:Twitter,l:"Twitter"},{u:showEmail&&d.email?"mailto:"+d.email:"",I:Mail,l:"Email"}].filter(x=>x.u);
 if(!items.length)return null;
 return <div className="flex gap-2 flex-wrap">{items.map(({u,I,l})=><a key={l} href={u} target="_blank" rel="noreferrer" aria-label={l} className="grid place-items-center w-9 h-9 rounded-full" style={{border:`1px solid ${p.border}`,color:p.fg}}><I size={16}/></a>)}</div>;
}
function Avatar({d,p,cls}:{d:PortfolioData;p:Pal;cls:string}){
 const initials=d.name.split(" ").map(x=>x[0]).slice(0,2).join("")||"A";
 return d.photo?<img src={d.photo} alt={d.name} className={`${cls} object-cover`}/>
  :<div className={`${cls} grid place-items-center font-display font-bold shrink-0`} style={{background:`linear-gradient(135deg,${p.accent},${p.secondary})`,color:"#fff"}} aria-hidden="true">{initials}</div>;
}
const gradTile=(p:Pal,i:number)=>`linear-gradient(135deg,${i%2?p.secondary:p.accent},${i%2?p.accent:p.secondary})`;

interface SecProps{d:PortfolioData;p:Pal;variant:string;exclude?:string[];order?:string[];onLightbox?:(pr:Project)=>void;publicSlug?:string;contactSlot?:React.ReactNode;animate?:boolean}
function Sections({d,p,variant,exclude=[],order,onLightbox,publicSlug,contactSlot,animate=false}:SecProps){
 const a=normalizeAppearance(d.appearance);
 const seq=(order??a.sections).filter(s=>!a.hidden.includes(s)&&!exclude.includes(s));
 const radius=a.radius;
 const heading=(raw:string,sectionKey?:string)=>{
   const t=sectionKey&&d.sectionTitles?.[sectionKey]?d.sectionTitles[sectionKey]:raw;
   if(variant==="terminal")return <h2 className="font-mono2 font-bold text-lg" style={{color:p.accent}}>$ {t.toLowerCase().replace(/ /g,"-")}</h2>;
   if(variant==="editorial")return <h2 className="font-serif2 text-3xl border-b-2 pb-2" style={{borderColor:p.fg}}>{t}</h2>;
   if(variant==="corporate")return <h2 className="text-xs font-bold uppercase tracking-[.25em]" style={{color:p.accent}}>{t}</h2>;
   if(variant==="minimal")return <h2 className="font-serif2 text-3xl">{t}</h2>;
   if(variant==="creative")return <h2 className="font-display font-extrabold uppercase text-3xl tracking-tight">{t}<span style={{color:p.accent}}>.</span></h2>;
   return <h2 className="font-display font-bold text-2xl">{t}</h2>;
 };
 const cardStyle:React.CSSProperties=variant==="minimal"||variant==="editorial"
   ?{borderTop:`1px solid ${p.border}`,paddingTop:"1.5rem"}
   :a.cardStyle==="flat"?{padding:"1.5rem"}
   :a.cardStyle==="elevated"?{background:p.card,border:`1px solid ${p.border}`,borderRadius:radius,padding:"1.5rem",boxShadow:"0 18px 40px rgba(0,0,0,.18)"}
   :{background:p.card,border:`1px solid ${p.border}`,borderRadius:radius,padding:"1.5rem"};
 const chip=(t:string)=><span key={t} className="px-2.5 py-1 rounded-full text-xs font-medium" style={{background:p.chip,color:p.fg}}>{t}</span>;
 const slugs=uniqueProjectSlugs(d.projects);
 const links=(pr:Project)=><div className="flex flex-wrap gap-4 mt-4 text-sm font-medium">
   {publicSlug&&<a className="inline-flex items-center gap-1 font-semibold" style={{color:p.accent}} href={`/p/${publicSlug}/projects/${slugs.get(pr.id)}`}>View case study →</a>}
   {pr.url&&<a className="inline-flex items-center gap-1" style={{color:p.accent}} href={pr.url} target="_blank" rel="noreferrer" data-track="external">Live <ExternalLink size={13}/></a>}
   {pr.repo&&<a className="inline-flex items-center gap-1" style={{color:p.accent}} href={pr.repo} target="_blank" rel="noreferrer" data-track="external">Code <Github size={13}/></a>}</div>;
 const projectCard=(pr:Project,i:number,span=false)=>(
   <article key={pr.id} className={span?"sm:col-span-2":""} style={cardStyle}>
     {pr.image
       ?<img src={pr.image} alt={pr.title} loading="lazy" className="w-full h-44 object-cover mb-4" style={{borderRadius:Math.max(radius-4,0)}}/>
       :<div className="w-full h-28 mb-4 grid place-items-center font-display font-extrabold text-2xl text-white/90" style={{borderRadius:Math.max(radius-4,0),background:gradTile(p,i)}} aria-hidden="true">{pr.title.slice(0,1)}</div>}
     <h3 className="font-bold text-lg">{pr.title}{pr.featured&&<span className="ml-2 align-middle text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{background:p.chip,color:p.accent}}>Featured</span>}</h3>{pr.category&&<p className="text-xs font-semibold uppercase tracking-wider mt-1" style={{color:p.accent}}>{pr.category}</p>}
     <p className="text-sm mt-2 leading-relaxed" style={{color:p.muted}}>{pr.description}</p>
     {pr.technologies.length>0&&<div className="flex flex-wrap gap-1.5 mt-3">{pr.technologies.map(chip)}</div>}
     {links(pr)}
   </article>);
 const projects=()=>{
   if(!d.projects.length)return null;
   const layout=a.projectLayout??"grid";
   if(variant==="photography"||layout==="masonry"){
     return <section>{heading(variant==="photography"?"Gallery":"Projects")}
       <div className="columns-2 md:columns-3 gap-4 mt-5 [column-fill:_balance]">
       {d.projects.map((pr,i)=>(
         <button key={pr.id} type="button" onClick={()=>onLightbox?.(pr)} className="mb-4 block w-full break-inside-avoid overflow-hidden text-left group" style={{borderRadius:radius}} aria-label={`Open ${pr.title}`}>
           {pr.image?<img src={pr.image} alt={pr.title} loading="lazy" className="w-full object-cover group-hover:scale-[1.03] transition-transform" style={{height:170+((i*53)%150)}}/>
             :<div className="grid place-items-center text-white font-display font-bold text-xl px-4 text-center" style={{height:170+((i*53)%150),background:gradTile(p,i)}}>{pr.title}</div>}
           <span className="block py-2 text-sm font-semibold">{pr.title}</span>
         </button>))}
       </div></section>;
   }
   if(variant==="creative"&&layout==="grid"){
     return <section>{heading("Selected Work","projects")}<div className="space-y-10 mt-6">
       {d.projects.map((pr,i)=>(
         <article key={pr.id} className={`grid md:grid-cols-2 gap-6 items-center ${i%2?"md:[direction:rtl]":""}`}>
           <div className="[direction:ltr]">{pr.image?<img src={pr.image} alt={pr.title} loading="lazy" className="w-full h-72 object-cover" style={{borderRadius:radius}}/>
             :<div className="w-full h-72 grid place-items-center font-display font-extrabold text-5xl text-white/90" style={{borderRadius:radius,background:gradTile(p,i)}} aria-hidden="true">{pr.title.slice(0,1)}</div>}</div>
           <div className="[direction:ltr]"><p className="text-xs font-bold tracking-[.25em]" style={{color:p.accent}}>0{i+1}</p>
             <h3 className="font-display font-extrabold text-3xl mt-2">{pr.title}</h3>
             <p className="mt-3 leading-relaxed" style={{color:p.muted}}>{pr.description}</p>
             {pr.technologies.length>0&&<div className="flex flex-wrap gap-1.5 mt-4">{pr.technologies.map(chip)}</div>}{links(pr)}</div>
         </article>))}
     </div></section>;
   }
   if(variant==="editorial"&&layout==="grid"&&d.projects.length>1){
     const [first,...rest]=d.projects;
     return <section>{heading("Featured Work","projects")}
       <article className="mt-6">{first.image&&<img src={first.image} alt={first.title} loading="lazy" className="w-full h-80 object-cover"/>}
         <h3 className="font-serif2 text-4xl mt-5">{first.title}</h3>
         <p className="mt-3 leading-relaxed md:columns-2 gap-8" style={{color:p.muted}}>{first.description}</p>{links(first)}</article>
       <div className="grid sm:grid-cols-2 gap-6 mt-10">{rest.map((pr,i)=>projectCard(pr,i+1))}</div></section>;
   }
   if(layout==="list"||variant==="terminal"||variant==="corporate"){
     return <section>{heading(variant==="terminal"?"Projects":"Projects")}<div className="mt-4 divide-y" style={{borderColor:p.border}}>
       {d.projects.map((pr,i)=>(
         <article key={pr.id} className="py-5 flex gap-5" style={{borderColor:p.border}}>
           {pr.image&&<img src={pr.image} alt={pr.title} loading="lazy" className="hidden sm:block w-36 h-24 object-cover shrink-0" style={{borderRadius:Math.max(radius-4,0)}}/>}
           <div><h3 className="font-bold text-lg">{variant==="terminal"&&<span style={{color:p.accent}}>▸ </span>}{pr.title}</h3>
             <p className="text-sm mt-1 leading-relaxed" style={{color:p.muted}}>{pr.description}</p>
             {pr.technologies.length>0&&<div className="flex flex-wrap gap-1.5 mt-2.5">{pr.technologies.map(chip)}</div>}{links(pr)}</div>
         </article>))}
     </div></section>;
   }
   return <section>{heading("Projects","projects")}
     <div className="grid gap-4 mt-5 sm:grid-cols-2">
       {d.projects.map((pr,i)=>projectCard(pr,i,variant==="bento"&&i===0))}
     </div></section>;
 };
 const timeline=(items:{id:string;head:string;sub:string;desc:string}[],title:string,Icon:any)=>(
   <section style={cardStyle}>{heading(title)}
     <div className="mt-5 space-y-6 relative pl-6" style={{borderLeft:`2px solid ${p.border}`}}>
       {items.map(e=><div key={e.id} className="relative">
         <span className="absolute -left-[31px] top-1 w-3 h-3 rounded-full" style={{background:p.accent}} aria-hidden="true"/>
         <p className="font-bold inline-flex items-center gap-2"><Icon size={15} style={{color:p.accent}}/>{e.head}</p>
         <p className="text-sm" style={{color:p.muted}}>{e.sub}</p>
         {e.desc&&<p className="text-sm mt-1 leading-relaxed" style={{color:p.muted}}>{e.desc}</p>}
       </div>)}
     </div></section>);
 const render=(s:string)=>{
   if(s==="about"&&d.about)return <section key={s} style={cardStyle}>{heading("About","about")}
     <p className={`mt-3 leading-relaxed ${variant==="editorial"?"md:columns-2 gap-8 first-letter:font-serif2 first-letter:text-5xl first-letter:float-left first-letter:mr-2 first-letter:leading-none":""}`} style={{color:p.muted}}>{d.about}</p></section>;
   if(s==="skills"&&d.skills.length){
     if(variant==="cyber")return <section key={s} style={cardStyle}>{heading("Skills","skills")}
       <div className="mt-5 space-y-4">{d.skills.map((sk,i)=>{const pct=92-((i*11)%34);return <div key={sk}>
         <div className="flex justify-between text-sm font-medium"><span>{sk}</span><span style={{color:p.accent}}>{pct}%</span></div>
         <div className="h-2 rounded-full mt-1.5" style={{background:p.chip}} role="img" aria-label={`${sk} proficiency ${pct} percent`}>
           <div className="h-full rounded-full" style={{width:pct+"%",background:`linear-gradient(90deg,${p.accent},${p.secondary})`}}/></div>
       </div>})}</div></section>;
     if(variant==="terminal")return <section key={s} style={cardStyle}>{heading("Tech Stack","skills")}
       <ul className="mt-4 font-mono2 text-sm space-y-1.5">{d.skills.map(sk=><li key={sk}><span style={{color:p.accent}}>+</span> {sk}</li>)}</ul></section>;
     return <section key={s} style={cardStyle}>{heading("Skills","skills")}
       <div className="flex flex-wrap gap-2 mt-4">{d.skills.map(sk=><span key={sk} className="px-3 py-1.5 rounded-full text-sm font-medium" style={{background:p.chip,color:p.fg}}>{sk}</span>)}</div></section>;
   }
   if(s==="projects")return <React.Fragment key={s}>{projects()}</React.Fragment>;
   if(s==="education"&&d.education.length){
     if(variant==="corporate"||variant==="student")return <React.Fragment key={s}>{timeline(d.education.map(e=>({id:e.id,head:e.degree,sub:`${e.institution} · ${e.start}–${e.end}`,desc:e.description})),"Education",GraduationCap)}</React.Fragment>;
     return <section key={s} style={cardStyle}>{heading("Education","education")}
       {d.education.map(e=><div key={e.id} className="mt-4 flex gap-3"><GraduationCap style={{color:p.accent}} className="shrink-0 mt-0.5"/>
         <div><p className="font-bold">{e.degree}</p><p style={{color:p.muted}}>{e.institution} · {e.start}–{e.end}</p>
         {e.description&&<p className="text-sm mt-1" style={{color:p.muted}}>{e.description}</p>}</div></div>)}</section>;
   }
   if(s==="experience"&&d.experience.length){
     if(variant==="corporate"||variant==="student")return <React.Fragment key={s}>{timeline(d.experience.map(e=>({id:e.id,head:`${e.title} · ${e.company}`,sub:`${e.start}–${e.end}`,desc:e.description})),variant==="student"?"Achievements & Experience":"Experience",Briefcase)}</React.Fragment>;
     return <section key={s} style={cardStyle}>{heading("Experience","experience")}
       {d.experience.map(e=><div key={e.id} className="mt-4 flex gap-3"><Briefcase style={{color:p.accent}} className="shrink-0 mt-0.5"/>
         <div><p className="font-bold">{e.title} · {e.company}</p><p style={{color:p.muted}}>{e.start}–{e.end}</p>
         {e.description&&<p className="text-sm mt-1" style={{color:p.muted}}>{e.description}</p>}</div></div>)}</section>;
   }
   if(s==="certifications"&&d.certifications?.length)return <section key={s} style={cardStyle}>{heading("Certifications","certifications")}
     <div className="mt-4 space-y-3">{d.certifications.map(c=><div key={c.id} className="flex gap-3">
       <ShieldCheck style={{color:p.accent}} className="shrink-0 mt-0.5"/>
       <div><p className="font-bold">{c.url?<a href={c.url} target="_blank" rel="noreferrer" data-track="external" className="hover:underline">{c.name}</a>:c.name}</p>
       <p className="text-sm" style={{color:p.muted}}>{[c.issuer,c.year].filter(Boolean).join(" · ")}</p></div></div>)}</div></section>;
   if(s==="achievements"&&d.achievements?.length)return <section key={s} style={cardStyle}>{heading("Achievements","achievements")}
     <div className="mt-4 space-y-3">{d.achievements.map(x=><div key={x.id} className="flex gap-3">
       <Star style={{color:p.accent}} className="shrink-0 mt-0.5"/>
       <div><p className="font-bold">{x.title}{x.year&&<span className="font-medium" style={{color:p.muted}}> · {x.year}</span>}</p>
       {x.description&&<p className="text-sm mt-0.5" style={{color:p.muted}}>{x.description}</p>}</div></div>)}</div></section>;
   if(s.startsWith("custom:")){const cs=d.customSections?.find(c=>"custom:"+c.id===s);
     if(cs&&cs.body)return <section key={s} style={cardStyle}>{heading(cs.title||"More")}
       {cs.body.split(/\n{2,}/).map((para,i)=><p key={i} className="mt-3 leading-relaxed whitespace-pre-line" style={{color:p.muted}}>{para}</p>)}</section>;
     return null;}
   if(s==="contact")return <section key={s} style={cardStyle}>{heading("Contact","contact")}
     <p className="mt-3" style={{color:p.muted}}>{d.contact?.showEmail!==false&&d.email?`Reach me at ${d.email}`:"Send me a message or connect through the links below."}</p>
     {contactSlot&&<div className="mt-5">{contactSlot}</div>}
     <div className="mt-5"><Socials d={d} p={p}/></div></section>;
   return null;
 };
 const TYPE:Record<string,RevealType>={about:"left",skills:"pop",projects:"pop",education:"left",experience:"right",contact:"rise",certifications:"left",achievements:"right"};
 return <div className={a.sectionSpacing==="compact"?"space-y-3":a.sectionSpacing==="spacious"?"space-y-10":"space-y-6"}>
   {seq.map(s=>{const el=render(s);if(!el)return null;
     if(!animate||a.animations===false)return el;
     return <Reveal key={s} type={TYPE[s]??"rise"}>{el}</Reveal>})}
 </div>;
}

function useTyping(text:string,enabled:boolean){
 const [n,setN]=useState(enabled?0:text.length);
 useEffect(()=>{
   if(!enabled){setN(text.length);return}
   if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){setN(text.length);return}
   setN(0);let i=0;
   const t=setInterval(()=>{i++;setN(i);if(i>=text.length)clearInterval(t)},45);
   return()=>clearInterval(t);
 },[text,enabled]);
 return text.slice(0,n);
}
function Availability({d,p}:{d:PortfolioData;p:Pal}){
 if(!d.availability)return null;
 return <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold" style={{background:p.chip,color:p.fg}}>
   <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true"/>{d.availability}</span>;
}
function ContactForm({d,p}:{d:PortfolioData;p:Pal}){
 const [name,setName]=useState("");const [msg,setMsg]=useState("");
 const input:React.CSSProperties={background:p.card,border:`1px solid ${p.border}`,color:p.fg,borderRadius:12};
 const submit=(e:React.FormEvent)=>{e.preventDefault();
   const subject=encodeURIComponent(`Project enquiry from ${name||"your portfolio"}`);
   const body=encodeURIComponent(msg);
   window.location.href=`mailto:${d.email}?subject=${subject}&body=${body}`;};
 if(!d.email)return null;
 return <form onSubmit={submit} className="space-y-3 mt-5">
   <label className="block text-sm font-medium">Your name
     <input value={name} onChange={e=>setName(e.target.value)} required className="mt-1.5 w-full px-3.5 py-2.5 text-sm" style={input} placeholder="Jane Smith"/></label>
   <label className="block text-sm font-medium">Message
     <textarea value={msg} onChange={e=>setMsg(e.target.value)} required rows={4} className="mt-1.5 w-full px-3.5 py-2.5 text-sm" style={input} placeholder="Tell me about your project…"/></label>
   <button type="submit" className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-semibold" style={{background:p.accent,color:p.onAccent}}>
     <Send size={15}/>Send via email</button>
   <p className="text-xs" style={{color:p.muted}}>Opens your email app — nothing is stored on this site.</p>
 </form>;
}

export default function PortfolioView({d,branding=true,publicSlug,contactSlot,animate=false}:{d:PortfolioData;branding?:boolean;publicSlug?:string;contactSlot?:React.ReactNode;animate?:boolean}){
 const systemDark=useSystemDark();
 const a=normalizeAppearance(d.appearance);
 const tid=resolveTemplateId(d.template);
 const mode=resolvePortfolioMode(a.mode,tid,systemDark);
 const p=useMemo(()=>palette(d,mode),[d,mode]);
 const [lightbox,setLightbox]=useState<Project|null>(null);
 const typed=useTyping(d.title||"",tid==="developer-terminal"&&a.animations!==false);
 const name=d.name||"Your Name";
 const gradient=a.bgGradient?GRADIENT_PRESETS[a.bgGradient]:undefined;
 const rootStyle:React.CSSProperties={
   background:gradient??p.bg,color:p.fg,minHeight:"100%",
   ...(a.fontSize&&a.fontSize!==16?{zoom:a.fontSize/16}as React.CSSProperties:{}),
 };
 const foot=branding&&<footer className="text-center text-xs py-8" style={{color:p.muted}}>Built with AstroPages — Your portfolio. Your identity.</footer>;
 const centered=a.heroLayout==="centered";
 const heroAlign=centered?"text-center items-center":"";
 const loc=d.location&&<p className="mt-3 text-sm inline-flex items-center gap-1" style={{color:p.muted}}><MapPin size={14}/>{d.location}</p>;
 const lightboxEl=lightbox&&(
   <div className="ui-overlay fixed inset-0 z-[120] grid place-items-center bg-black/85 p-4 pf-no-print" role="dialog" aria-modal="true" aria-label={lightbox.title}
     onClick={()=>setLightbox(null)}>
     <div className="max-w-4xl w-full" onClick={e=>e.stopPropagation()}>
       {lightbox.image?<img src={lightbox.image} alt={lightbox.title} className="w-full max-h-[75vh] object-contain rounded-xl"/>
         :<div className="w-full h-[50vh] grid place-items-center rounded-xl font-display font-extrabold text-4xl text-white" style={{background:gradTile(p,0)}}>{lightbox.title}</div>}
       <div className="flex items-start justify-between gap-4 mt-4 text-white">
         <div><h3 className="font-display font-bold text-xl">{lightbox.title}</h3>
         <p className="text-sm text-white/70 mt-1">{lightbox.description}</p></div>
         <button type="button" onClick={()=>setLightbox(null)} aria-label="Close preview" className="grid place-items-center w-10 h-10 rounded-full bg-white/10 shrink-0"><X size={18}/></button>
       </div>
     </div>
   </div>);
 const wrap=(inner:React.ReactNode,extraStyle?:React.CSSProperties)=>(
   <div className={`pf-root min-h-full ${fontCls(d)}`} style={{...rootStyle,...extraStyle}} data-portfolio-mode={mode} data-template={tid}>
     {inner}{lightboxEl}
   </div>);

 if(tid==="astro-minimal")return wrap(<div className="max-w-3xl mx-auto px-6 py-14">
   <p className="text-xs tracking-[.3em] uppercase" style={{color:p.muted}}>Portfolio</p>
   <div className={`flex flex-col sm:flex-row items-start justify-between gap-6 mt-6 ${centered?"sm:flex-col items-center text-center":""}`}>
     <div className={centered?"flex flex-col items-center":""}><h1 className="font-serif2 text-5xl leading-tight">{name}</h1>
       <p className="text-lg mt-2" style={{color:p.muted}}>{d.title}</p>
       <p className="mt-5 leading-relaxed max-w-xl" style={{color:p.muted}}>{d.intro}</p>{loc}
       <div className="mt-5"><Socials d={d} p={p}/></div></div>
     {a.heroLayout!=="minimal"&&<Avatar d={d} p={p} cls="w-24 h-24 rounded-full text-2xl"/>}
   </div>
   <div className="mt-10"><Sections animate={animate} d={d} p={p} publicSlug={publicSlug} contactSlot={contactSlot} variant="minimal"/></div>{foot}</div>);

 if(tid==="developer-terminal")return wrap(<div className="max-w-4xl mx-auto px-5 py-12 font-mono2">
   <div className="rounded-2xl overflow-hidden" style={{border:`1px solid ${p.border}`,background:p.card}}>
     <div className="flex items-center gap-2 px-4 py-3" style={{borderBottom:`1px solid ${p.border}`}}>
       <span className="w-3 h-3 rounded-full bg-red-400/80"/><span className="w-3 h-3 rounded-full bg-amber-400/80"/><span className="w-3 h-3 rounded-full bg-emerald-400/80"/>
       <span className="ml-3 text-xs inline-flex items-center gap-1.5" style={{color:p.muted}}><Terminal size={13}/>{(d.slug||"portfolio")} — zsh</span>
     </div>
     <div className="p-6 sm:p-8 text-[15px] leading-relaxed">
       <p><span style={{color:p.accent}}>$</span> whoami</p>
       <h1 className="text-4xl sm:text-5xl font-bold mt-2">{name}</h1>
       <p className="mt-4"><span style={{color:p.accent}}>$</span> cat role.txt</p>
       <p className="text-lg mt-1" style={{color:p.secondary}}>{typed}{a.animations!==false&&<span className="pf-caret ml-1" aria-hidden="true"/>}</p>
       <p className="mt-5" style={{color:p.muted}}>{d.intro}</p>
       {d.availability&&<p className="mt-4"><span style={{color:p.accent}}>$</span> status --check<br/><span className="text-emerald-500">●</span> {d.availability}</p>}
       <div className="mt-6"><Socials d={d} p={p}/></div>
     </div>
   </div>
   <div className="mt-8"><Sections animate={animate} d={d} p={p} publicSlug={publicSlug} contactSlot={contactSlot} variant="terminal"/></div>{foot}</div>);

 if(tid==="bento-grid")return wrap(<div className="max-w-5xl mx-auto px-5 py-12"
   style={gradient?undefined:{background:`radial-gradient(700px 400px at 80% -10%,${p.accent}40,transparent)`}}>
   <div className="grid sm:grid-cols-3 gap-4">
     <div className={`sm:col-span-2 p-8 flex flex-col ${heroAlign}`} style={{background:p.card,border:`1px solid ${p.border}`,borderRadius:a.radius+6}}>
       <p className="text-sm inline-flex items-center gap-2" style={{color:p.accent}}><Sparkles size={15}/>{d.title}</p>
       <h1 className="font-display text-5xl font-extrabold mt-3">Hey, I’m {name}</h1>
       <p className="mt-4 leading-relaxed" style={{color:p.muted}}>{d.intro}</p>
       <div className="mt-6"><Socials d={d} p={p}/></div></div>
     <div className="p-6 grid place-items-center text-center" style={{background:`linear-gradient(140deg,${p.accent}55,${p.secondary}33)`,border:`1px solid ${p.border}`,borderRadius:a.radius+6}}>
       <Avatar d={d} p={p} cls="w-32 h-32 rounded-3xl text-4xl"/>
       {d.location&&<p className="text-sm mt-4 inline-flex items-center gap-1"><MapPin size={14}/>{d.location}</p>}
       <div className="mt-3"><Availability d={d} p={p}/></div></div>
     <div className="p-6" style={{background:p.card,border:`1px solid ${p.border}`,borderRadius:a.radius+6}}>
       <p className="font-display font-bold inline-flex gap-2 items-center"><Code2 size={17} style={{color:p.accent}}/>Toolbox</p>
       <div className="flex flex-wrap gap-1.5 mt-3">{d.skills.slice(0,10).map(s=><span key={s} className="px-2 py-1 rounded-lg text-xs font-medium" style={{background:p.chip}}>{s}</span>)}</div></div>
     <div className="sm:col-span-2 p-6" style={{background:p.card,border:`1px solid ${p.border}`,borderRadius:a.radius+6}}>
       <p className="font-display font-bold">A little about me</p>
       <p className="text-sm mt-2 leading-relaxed" style={{color:p.muted}}>{d.about||d.intro}</p></div>
   </div>
   <div className="mt-6"><Sections animate={animate} d={d} p={p} publicSlug={publicSlug} contactSlot={contactSlot} variant="bento" exclude={["about","skills"]}/></div>{foot}</div>);

 if(tid==="creative-studio")return wrap(<div className="max-w-6xl mx-auto px-5 py-12">
   <nav className="flex items-center justify-between text-sm font-semibold">
     <span className="uppercase tracking-widest">{name}</span><Socials d={d} p={p}/></nav>
   <div className={`py-16 flex flex-col ${heroAlign}`}>
     <p className="font-bold uppercase tracking-[.3em] text-sm" style={{color:p.accent}}>{d.title}</p>
     <h1 className="font-display font-extrabold uppercase leading-[.95] mt-4 text-6xl sm:text-8xl">{name}</h1>
     <p className="mt-6 text-lg max-w-2xl leading-relaxed" style={{color:p.muted}}>{d.intro}</p>
     <div className="mt-6"><Availability d={d} p={p}/></div>
   </div>
   {d.skills.length>0&&<div className="flex flex-wrap gap-x-6 gap-y-2 py-5 font-display font-bold uppercase text-sm" style={{borderTop:`2px solid ${p.fg}`,borderBottom:`2px solid ${p.fg}`}}>
     {d.skills.map(s=><span key={s}>{s}<span style={{color:p.accent}}> ✦</span></span>)}</div>}
   <div className="mt-12"><Sections animate={animate} d={d} p={p} publicSlug={publicSlug} contactSlot={contactSlot} variant="creative" exclude={["skills"]}/></div>{foot}</div>);

 if(tid==="cyber-neon")return wrap(<div className="max-w-5xl mx-auto px-5 py-12">
   <nav className="flex items-center justify-between">
     <span className="font-display font-bold inline-flex items-center gap-2"><ShieldCheck style={{color:p.accent}}/>{name}</span>
     <div className="hidden sm:flex gap-6 text-sm" style={{color:p.muted}}><span>About</span><span>Skills</span><span>Projects</span><span>Contact</span></div></nav>
   <div className={`grid sm:grid-cols-[1fr_auto] gap-10 items-center py-14 ${centered?"sm:grid-cols-1 text-center justify-items-center":""}`}>
     <div className={centered?"flex flex-col items-center":""}>
       <p className="text-xs tracking-[.3em] uppercase font-bold" style={{color:p.accent}}>{d.title}</p>
       <h1 className="font-display text-6xl font-extrabold leading-[1.02] mt-4">{name}</h1>
       <p className="text-lg mt-5 leading-relaxed max-w-xl" style={{color:p.muted}}>{d.intro}</p>
       <div className="mt-5"><Availability d={d} p={p}/></div>
       <div className="flex gap-3 mt-7 pf-no-print">
         <a href="#pf-projects" className="px-5 py-2.5 font-semibold" style={{background:p.accent,color:p.onAccent,borderRadius:a.buttonStyle==="pill"?999:a.buttonStyle==="outline"?12:12, ...(a.buttonStyle==="outline"?{background:"transparent",border:`2px solid ${p.accent}`,color:p.accent}:{})}}>View Projects</a>
         <a href="#pf-contact" className="rounded-xl px-5 py-2.5 font-semibold" style={{border:`1px solid ${p.border}`}}>Contact</a></div>
       <div className="mt-7"><Socials d={d} p={p}/></div></div>
     {a.heroLayout!=="minimal"&&<Avatar d={d} p={p} cls="w-48 h-48 rounded-[2rem] text-5xl"/>}
   </div>
   <div id="pf-projects"><Sections animate={animate} d={d} p={p} publicSlug={publicSlug} contactSlot={contactSlot} variant="cyber"/></div>{foot}</div>,
   gradient?undefined:{backgroundImage:`linear-gradient(${p.border} 1px,transparent 1px),linear-gradient(90deg,${p.border} 1px,transparent 1px),radial-gradient(800px 450px at 85% -10%,${p.accent}2e,transparent),radial-gradient(600px 400px at 0% 20%,${p.secondary}26,transparent)`,backgroundSize:"44px 44px,44px 44px,100% 100%,100% 100%"});

 if(tid==="corporate-executive")return wrap(<div className="max-w-4xl mx-auto px-6 py-14">
   <div className="flex items-center justify-between pb-6" style={{borderBottom:`2px solid ${p.accent}`}}>
     <span className="tracking-[.3em] text-xs font-bold uppercase" style={{color:p.accent}}>{name}</span>
     <div className="flex items-center gap-3 pf-no-print"><Socials d={d} p={p}/>
       <button type="button" onClick={()=>window.print()} className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold" style={{background:p.accent,color:"#fff"}}>
         <Download size={14}/>Download CV</button></div>
   </div>
   <div className="grid sm:grid-cols-[1fr_auto] gap-10 items-center py-12">
     <div><p className="tracking-[.25em] text-xs uppercase font-bold" style={{color:p.secondary}}>{d.title}</p>
       <h1 className="font-serif2 text-6xl leading-[1.05] mt-4">{name}</h1>
       <p className="mt-6 leading-relaxed max-w-xl" style={{color:p.muted}}>{d.intro}</p>{loc}
       <div className="mt-5"><Availability d={d} p={p}/></div></div>
     {a.heroLayout!=="minimal"&&<Avatar d={d} p={p} cls="w-44 h-56 text-4xl"/>}
   </div>
   <Sections animate={animate} d={d} p={p} publicSlug={publicSlug} contactSlot={contactSlot} variant="corporate"/>{foot}</div>);

 if(tid==="glass-studio")return wrap(<div className="max-w-5xl mx-auto px-5 py-14">
   <div className={`${mode==="dark"?"pf-glass-dark":"pf-glass"} p-8 sm:p-12 text-center`} style={{border:`1px solid ${p.border}`,borderRadius:a.radius+10}}>
     <div className="flex justify-center"><Avatar d={d} p={p} cls="w-28 h-28 rounded-full text-3xl"/></div>
     <p className="mt-6 text-xs font-bold tracking-[.3em] uppercase" style={{color:p.accent}}>{d.title}</p>
     <h1 className="font-display text-5xl sm:text-6xl font-extrabold mt-3">{name}</h1>
     <p className="mt-5 max-w-2xl mx-auto leading-relaxed" style={{color:p.muted}}>{d.intro}</p>
     <div className="mt-6 flex justify-center"><Socials d={d} p={p}/></div>
     <div className="mt-5"><Availability d={d} p={p}/></div>
   </div>
   <div className="mt-6 [&_section]:backdrop-blur-md"><Sections animate={animate} d={d} p={p} publicSlug={publicSlug} contactSlot={contactSlot} variant="glass"/></div>{foot}</div>,
   gradient?undefined:{background:`radial-gradient(700px 420px at 15% 0%,${p.accent}45,transparent),radial-gradient(700px 420px at 90% 25%,${p.secondary}40,transparent),${p.bg}`});

 if(tid==="editorial-magazine")return wrap(<div className="max-w-5xl mx-auto px-6 py-12">
   <header className="text-center pb-6" style={{borderBottom:`3px double ${p.fg}`}}>
     <p className="text-[11px] tracking-[.35em] uppercase" style={{color:p.muted}}>{d.location||"Portfolio"} · {d.title}</p>
     <h1 className="font-serif2 text-6xl sm:text-7xl leading-none mt-3">{name}</h1>
     <p className="mt-4 max-w-2xl mx-auto leading-relaxed italic" style={{color:p.muted}}>{d.intro}</p>
     <div className="mt-5 flex justify-center"><Socials d={d} p={p}/></div>
   </header>
   <div className="mt-10"><Sections animate={animate} d={d} p={p} publicSlug={publicSlug} contactSlot={contactSlot} variant="editorial"/></div>{foot}</div>);

 if(tid==="student-launch")return wrap(<div className="max-w-4xl mx-auto px-5 py-12">
   <div className="p-8" style={{background:p.card,border:`1px solid ${p.border}`,borderRadius:a.radius+6}}>
     <div className="flex flex-wrap items-start justify-between gap-5">
       <div className="flex items-center gap-5"><Avatar d={d} p={p} cls="w-20 h-20 rounded-2xl text-2xl"/>
         <div><h1 className="font-display text-4xl font-extrabold">{name}</h1>
           <p className="font-semibold mt-1" style={{color:p.accent}}>{d.title}</p>{loc}</div></div>
       <Availability d={d} p={p}/>
     </div>
     <p className="mt-6 leading-relaxed" style={{color:p.muted}}>{d.intro}</p>
     <div className="mt-5"><Socials d={d} p={p}/></div>
   </div>
   <div className="mt-6"><Sections animate={animate} d={d} p={p} publicSlug={publicSlug} contactSlot={contactSlot} variant="student"
     order={["education","projects","skills","experience","about","contact"]}/></div>{foot}</div>);

 if(tid==="photography-gallery"){
   const hero=d.projects.find(pr=>pr.image);
   return wrap(<div>
     <div className="relative">
       {hero?.image?<img src={hero.image} alt="" className="w-full h-[68vh] object-cover"/>
         :<div className="w-full h-[68vh]" style={{background:gradTile(p,0)}}/>}
       <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"/>
       <nav className="absolute top-0 inset-x-0 flex items-center justify-between px-6 py-5 text-white">
         <span className="inline-flex items-center gap-2 font-display font-bold"><Camera size={18}/>{name}</span>
         <span className="text-sm text-white/80 hidden sm:block">{d.title}</span></nav>
       <div className="absolute bottom-0 inset-x-0 px-6 pb-10 text-white max-w-6xl mx-auto w-full">
         <h1 className="font-display text-5xl sm:text-7xl font-extrabold">{name}</h1>
         <p className="mt-3 max-w-xl text-white/85 leading-relaxed">{d.intro}</p>
       </div>
     </div>
     <div className="max-w-6xl mx-auto px-5 py-12">
       <Sections animate={animate} d={d} p={p} publicSlug={publicSlug} contactSlot={contactSlot} variant="photography" onLightbox={setLightbox}/>{foot}
     </div></div>);
 }

 if(tid==="freelancer-pro")return wrap(<div className="max-w-5xl mx-auto px-5 py-12">
   <nav className="flex items-center justify-between">
     <span className="font-display font-extrabold text-lg">{name}<span style={{color:p.accent}}>.</span></span>
     <Socials d={d} p={p}/></nav>
   <div className={`py-16 flex flex-col ${heroAlign}`}>
     <Availability d={d} p={p}/>
     <h1 className="font-display text-5xl sm:text-6xl font-extrabold leading-[1.05] mt-5 max-w-3xl">{d.intro||d.title}</h1>
     <p className="mt-5 text-lg" style={{color:p.muted}}>{name} — {d.title}{d.location?` · ${d.location}`:""}</p>
     <div className="flex flex-wrap gap-3 mt-8 pf-no-print">
       <a href="#pf-contact-form" className="rounded-xl px-6 py-3 font-semibold" style={{background:p.accent,color:p.onAccent}}>Start a project</a>
       <a href="#pf-services" className="rounded-xl px-6 py-3 font-semibold" style={{border:`1px solid ${p.border}`}}>See services</a></div>
   </div>
   {d.projects.length>0&&<section id="pf-services">
     <h2 className="font-display font-extrabold text-3xl">Services & packages</h2>
     <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
       {d.projects.map((pr,i)=><article key={pr.id} className="p-6 flex flex-col" style={{background:p.card,border:`1px solid ${p.border}`,borderRadius:a.radius}}>
         <span className="grid place-items-center w-11 h-11 rounded-xl text-white font-display font-bold" style={{background:gradTile(p,i)}} aria-hidden="true">{i+1}</span>
         <h3 className="font-display font-bold text-lg mt-4">{pr.title}</h3>
         <p className="text-sm mt-2 leading-relaxed flex-1" style={{color:p.muted}}>{pr.description}</p>
         {pr.technologies.length>0&&<ul className="mt-4 space-y-1.5 text-sm">{pr.technologies.map(t=><li key={t} className="inline-flex items-center gap-2 mr-3"><CalendarCheck size={14} style={{color:p.accent}}/>{t}</li>)}</ul>}
         <a href="#pf-contact-form" className="mt-5 font-semibold text-sm" style={{color:p.accent}}>Enquire →</a>
       </article>)}
     </div></section>}
   <div className="mt-10"><Sections animate={animate} d={d} p={p} publicSlug={publicSlug} contactSlot={contactSlot} variant="freelancer" exclude={["projects","contact"]}/></div>
   <section id="pf-contact-form" className="mt-6 p-6 sm:p-8" style={{background:p.card,border:`1px solid ${p.border}`,borderRadius:a.radius}}>
     <h2 className="font-display font-extrabold text-3xl">Let’s work together</h2>
     <p className="mt-2" style={{color:p.muted}}>Tell me what you are building and I will reply with next steps{d.contact?.showEmail!==false&&d.email?` — or email ${d.email} directly`:""}.</p>
     {contactSlot??<ContactForm d={d} p={p}/>}
     <div className="mt-6"><Socials d={d} p={p}/></div>
   </section>{foot}</div>);

 /* cosmic-motion (default fallthrough) */
 const stars="radial-gradient(1.5px 1.5px at 12% 22%,rgba(255,255,255,.9),transparent),radial-gradient(1px 1px at 32% 68%,rgba(255,255,255,.7),transparent),radial-gradient(2px 2px at 54% 14%,rgba(255,255,255,.85),transparent),radial-gradient(1px 1px at 71% 44%,rgba(255,255,255,.65),transparent),radial-gradient(1.5px 1.5px at 86% 78%,rgba(255,255,255,.8),transparent),radial-gradient(1px 1px at 93% 30%,rgba(255,255,255,.6),transparent),radial-gradient(1px 1px at 44% 88%,rgba(255,255,255,.55),transparent),radial-gradient(1.5px 1.5px at 64% 58%,rgba(255,255,255,.75),transparent)";
 return wrap(<div className="max-w-5xl mx-auto px-5 py-14 relative">
   <div className={`text-center flex flex-col items-center ${a.animations!==false?"":""}`}>
     <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold" style={{background:p.chip,color:p.fg}}>
       <Star size={13} style={{color:p.accent}}/>{d.title}</span>
     <div className={a.animations!==false?"pf-float mt-8":"mt-8"}><Avatar d={d} p={p} cls="w-28 h-28 rounded-full text-3xl"/></div>
     <h1 className="font-display text-6xl font-extrabold mt-7 leading-[1.02]"
       style={{background:`linear-gradient(90deg,${p.fg},${p.accent},${p.secondary})`,WebkitBackgroundClip:"text",backgroundClip:"text",color:"transparent"}}>{name}</h1>
     <p className="mt-5 text-lg max-w-2xl leading-relaxed" style={{color:p.muted}}>{d.intro}</p>
     <div className="mt-6"><Availability d={d} p={p}/></div>
     <div className="mt-7"><Socials d={d} p={p}/></div>
   </div>
   <div className="mt-12 [&_article]:shadow-xl"><Sections animate={animate} d={d} p={p} publicSlug={publicSlug} contactSlot={contactSlot} variant="cosmic"/></div>{foot}</div>,
   gradient?undefined:{backgroundImage:`${stars},radial-gradient(900px 500px at 50% -10%,${p.accent}38,transparent),radial-gradient(700px 420px at 90% 30%,${p.secondary}2b,transparent)`,backgroundColor:p.bg});
}
