"use client";
import React,{useEffect,useRef,useState} from "react";
import {Sparkles,X,Loader2,Wand2,Briefcase,FolderGit2,ClipboardCheck,Palette,RefreshCw,Check} from "lucide-react";
import {Btn,Field,inputCls,useToast} from "@/components/ui/ui";
import {callAi,fetchAiStatus,AI_PRIVACY_NOTICE,ASTRO_AI_NAME,ASTRO_AI_TAGLINE,type AiStatus} from "@/lib/ai/client";
import AstroAiIcon from "@/components/ai/AstroAiIcon";
import {CAREER_FIELDS,IMPROVE_ACTIONS,type GenerateOutput,type ProjectOutput,type ReviewOutput,type DesignOutput} from "@/lib/ai/validation";
import {templateMeta,uid,type PortfolioData} from "@/types";

type Tool="home"|"generate"|"improve"|"project"|"review"|"design";
const TOOLS:{id:Tool;label:string;desc:string;Icon:any;prompt:string}[]=[
 {id:"generate",label:"Generate with Astro AI",desc:"Draft headline, about, skills and descriptions from your facts.",Icon:Wand2,prompt:"Generate a portfolio introduction"},
 {id:"improve",label:"Improve with Astro AI",desc:"Improve, shorten, professionalize or fix grammar.",Icon:Sparkles,prompt:"Write a professional About Me section"},
 {id:"project",label:"Astro AI Project Description",desc:"Turn project facts into a polished case-study draft.",Icon:Briefcase,prompt:"Improve my project description"},
 {id:"review",label:"Astro AI Review",desc:"Practical feedback on content, structure and completeness.",Icon:ClipboardCheck,prompt:"Review my portfolio"},
 {id:"design",label:"Astro AI Design Advisor",desc:"Template, colours and layout for your career field.",Icon:Palette,prompt:"Suggest a better layout"},
];
const ACTION_LABELS:Record<string,string>={improve:"Improve Writing",grammar:"Fix Grammar",
 professional:"Make Professional",concise:"Make Concise",expand:"Expand Description",
 simplify:"Simplify Language","first-person":"First Person","third-person":"Third Person"};

const AiTag=()=><span className="inline-flex items-center gap-1 rounded-full bg-violet2/15 border border-violet2/40 text-violet2 dark:text-violet-300 px-2 py-0.5 text-[11px] font-bold"><AstroAiIcon size={11}/>Created with Astro AI</span>;
const Privacy=({sent}:{sent:string})=>(<details className="rounded-xl border border-border p-3 text-xs text-muted2">
  <summary className="font-semibold cursor-pointer text-mist">What will be sent to Astro AI?</summary>
  <pre className="whitespace-pre-wrap mt-2 max-h-36 overflow-y-auto">{sent||"(nothing yet)"}</pre>
  <p className="mt-2">{AI_PRIVACY_NOTICE}</p></details>);

export default function AiAssistant({open,onClose,data,patch,initialTool="home",improveSeed=""}:{
  open:boolean;onClose:()=>void;data:PortfolioData;
  patch:(p:Partial<PortfolioData>)=>void;initialTool?:Tool;improveSeed?:string;
}){
  const toast=useToast();
  const [tool,setTool]=useState<Tool>(initialTool);
  const [status,setStatus]=useState<AiStatus|null>(null);
  const [busy,setBusy]=useState(false);
  const busyRef=useRef(false);
  useEffect(()=>{if(open){setTool(initialTool);void fetchAiStatus().then(setStatus)}},[open,initialTool]);
  useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==="Escape")onClose()};
    if(open)window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k)},[open,onClose]);
  if(!open)return null;
  const unavailable=status&&(!status.configured||status.demo||!status.enabled);
  const run=async<T,>(fn:()=>Promise<T>):Promise<T|null>=>{
    if(busyRef.current)return null; /* duplicate-submit prevention */
    busyRef.current=true;setBusy(true);
    try{const r=await fn();void fetchAiStatus().then(setStatus);return r}
    catch(e:any){toast(e?.message||"Astro AI request failed.","err");return null}
    finally{busyRef.current=false;setBusy(false)}
  };
  const applied=(msg:string)=>{toast(msg);onClose()};

  return <div className="ui-overlay fixed inset-0 z-[120] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
    role="dialog" aria-modal="true" aria-label="Astro AI" onClick={onClose}>
   <div className="ui-modal w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-border bg-card shadow-card2"
     onClick={e=>e.stopPropagation()}>
    <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-card/95 backdrop-blur px-5 py-4">
      <span className="grid place-items-center w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-violet2 text-white"><AstroAiIcon size={19}/></span>
      <div className="flex-1 min-w-0">
        <h2 className="font-display font-bold leading-tight">{ASTRO_AI_NAME}</h2>
        <p className="text-xs text-muted2 truncate">
          {status?status.demo?"Demo mode — Astro AI unavailable":!status.configured?"Astro AI is not set up yet":
            !status.enabled?"Astro AI is disabled by the admin":
            `${ASTRO_AI_TAGLINE} · ${status.remaining??"–"} of ${status.dailyLimit??"–"} requests left today`:"Checking Astro AI status…"}</p>
      </div>
      {tool!=="home"&&<Btn variant="ghost" onClick={()=>setTool("home")}>All tools</Btn>}
      <button type="button" onClick={onClose} aria-label="Close Astro AI"
        className="grid place-items-center w-9 h-9 rounded-full border border-border hover:bg-muted"><X size={16}/></button>
    </div>
    <div className="p-5">
      {unavailable&&<div className="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm mb-4">
        <p className="font-semibold">Astro AI is unavailable right now</p>
        <p className="text-muted2 mt-1">{status?.demo
          ?"This is demo mode, so Astro AI results are not faked."
          :!status?.configured?"Astro AI has not been set up on this deployment yet."
          :"The admin has disabled Astro AI."} You can keep editing your portfolio manually.</p></div>}
      {tool==="home"&&<div>
        <p className="text-sm text-muted2">Hi, I'm Astro AI — your intelligent portfolio companion. I can draft content, polish your writing, review your portfolio and suggest a design.
          Nothing is applied or published without your approval, and I only use facts you provide.</p>
        <div className="grid sm:grid-cols-2 gap-3 mt-4">
          {TOOLS.map(t=><button key={t.id} type="button" disabled={!!unavailable} onClick={()=>setTool(t.id)}
            className="text-left rounded-2xl border border-border p-4 hover:border-accent/60 hover:bg-muted/50 transition disabled:opacity-50">
            <t.Icon size={20} className="text-accent"/><p className="font-semibold mt-2">{t.label}</p>
            <p className="text-xs text-muted2 mt-1">{t.desc}</p></button>)}
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted2 mt-5 mb-2">Try asking</p>
        <div className="flex flex-wrap gap-2">{TOOLS.map(t=>
          <button key={t.id} type="button" disabled={!!unavailable} onClick={()=>setTool(t.id)}
            className="rounded-full border border-border px-3 py-1.5 text-xs hover:bg-muted disabled:opacity-50">“{t.prompt}”</button>)}</div>
      </div>}
      {tool==="generate"&&<GenerateTool data={data} patch={patch} busy={busy} run={run} done={applied}/>}
      {tool==="improve"&&<ImproveTool data={data} patch={patch} busy={busy} run={run} done={applied} seed={improveSeed}/>}
      {tool==="project"&&<ProjectTool data={data} patch={patch} busy={busy} run={run} done={applied}/>}
      {tool==="review"&&<ReviewTool data={data} busy={busy} run={run}/>}
      {tool==="design"&&<DesignTool data={data} patch={patch} busy={busy} run={run} done={applied}/>}
    </div>
   </div>
  </div>;
}

type Run=<T,>(fn:()=>Promise<T>)=>Promise<T|null>;

/* ---------------- A: Generate ---------------- */
function GenerateTool({data,patch,busy,run,done}:{data:PortfolioData;patch:(p:Partial<PortfolioData>)=>void;busy:boolean;run:Run;done:(m:string)=>void}){
  const [form,setForm]=useState({name:data.name,title:data.title,
    education:data.education.map(e=>[e.degree,e.institution].filter(Boolean).join(", ")).join("\n"),
    skills:data.skills.join(", "),experience:data.experience.map(e=>[e.title,e.company].filter(Boolean).join(", ")).join("\n"),
    projects:data.projects.map(p=>p.title).join("\n"),
    certifications:(data.certifications??[]).map(c=>c.name).join("\n"),
    achievements:(data.achievements??[]).map(a=>a.title).join("\n"),
    intro:data.intro,interests:"",style:""});
  const [out,setOut]=useState<GenerateOutput|null>(null);
  const [accepted,setAccepted]=useState<Set<string>>(new Set());
  const set=(k:string,v:string)=>setForm(f=>({...f,[k]:v}));
  const generate=async(section?:string)=>{
    const r=await run(()=>callAi<GenerateOutput>("generate",{...form,...(section?{section}:{})}));
    if(r){if(section&&out)setOut({...out,...pickSection(r.result,section)});else setOut(r.result)}
  };
  const applySection=(key:string)=>{
    if(!out)return;
    if(key==="headline")patch({title:out.headline});
    if(key==="about")patch({about:out.about});
    if(key==="bio")patch({intro:out.bio.slice(0,240)});
    if(key==="skills")patch({skills:[...new Set(out.skillCategories.flatMap(c=>c.skills))]});
    if(key==="projects")patch({projects:data.projects.map(p=>{
      const d=out.projectDescriptions.find(x=>x.title.toLowerCase()===p.title.toLowerCase());
      return d?{...p,description:d.description}:p})});
    if(key==="education")patch({education:data.education.map(e=>{
      const d=out.educationDescriptions.find(x=>x.institution.toLowerCase()===e.institution.toLowerCase());
      return d?{...e,description:d.description}:e})});
    if(key==="experience")patch({experience:data.experience.map(e=>{
      const d=out.experienceDescriptions.find(x=>x.title.toLowerCase()===e.title.toLowerCase());
      return d?{...e,description:d.description}:e})});
    if(key==="achievements")patch({achievements:out.achievements.map(t=>({id:uid(),title:t,description:"",year:""}))});
    if(key==="sectionOrder"&&out.sectionOrder.length)
      patch({appearance:{...data.appearance,sections:[...out.sectionOrder.filter(s=>data.appearance.sections.includes(s)),
        ...data.appearance.sections.filter(s=>!out.sectionOrder.includes(s))]}});
    setAccepted(s=>new Set(s).add(key));
  };
  const sections:{key:string;label:string;body:React.ReactNode;empty:boolean}[]=out?[
    {key:"headline",label:"Professional headline",empty:!out.headline,body:<EditText value={out.headline} onChange={v=>setOut({...out,headline:v})}/>},
    {key:"about",label:"About Me",empty:!out.about,body:<EditText rows={4} value={out.about} onChange={v=>setOut({...out,about:v})}/>},
    {key:"bio",label:"Short biography (hero intro)",empty:!out.bio,body:<EditText rows={2} value={out.bio} onChange={v=>setOut({...out,bio:v})}/>},
    {key:"skills",label:"Skills by category",empty:!out.skillCategories.length,
      body:<div className="space-y-1 text-sm">{out.skillCategories.map(c=><p key={c.category}><b>{c.category}:</b> {c.skills.join(", ")}</p>)}</div>},
    {key:"projects",label:"Project descriptions",empty:!out.projectDescriptions.length,
      body:<div className="space-y-2">{out.projectDescriptions.map((p,i)=><div key={i}><p className="text-sm font-semibold">{p.title}</p>
        <EditText rows={2} value={p.description} onChange={v=>setOut({...out,projectDescriptions:out.projectDescriptions.map((x,j)=>j===i?{...x,description:v}:x)})}/></div>)}</div>},
    {key:"education",label:"Education descriptions",empty:!out.educationDescriptions.length,
      body:<div className="space-y-2">{out.educationDescriptions.map((p,i)=><div key={i}><p className="text-sm font-semibold">{p.institution}</p>
        <EditText rows={2} value={p.description} onChange={v=>setOut({...out,educationDescriptions:out.educationDescriptions.map((x,j)=>j===i?{...x,description:v}:x)})}/></div>)}</div>},
    {key:"experience",label:"Experience descriptions",empty:!out.experienceDescriptions.length,
      body:<div className="space-y-2">{out.experienceDescriptions.map((p,i)=><div key={i}><p className="text-sm font-semibold">{p.title}</p>
        <EditText rows={2} value={p.description} onChange={v=>setOut({...out,experienceDescriptions:out.experienceDescriptions.map((x,j)=>j===i?{...x,description:v}:x)})}/></div>)}</div>},
    {key:"achievements",label:"Achievements",empty:!out.achievements.length,
      body:<ul className="text-sm list-disc pl-5">{out.achievements.map((a,i)=><li key={i}>{a}</li>)}</ul>},
    {key:"sectionOrder",label:"Suggested section order",empty:!out.sectionOrder.length,
      body:<p className="text-sm">{out.sectionOrder.join(" → ")}</p>},
  ]:[];
  return <div className="space-y-4">
    <p className="text-sm text-muted2">Give Astro AI your real facts — it drafts from those only and never invents qualifications.
      Review everything before accepting; nothing is published automatically.</p>
    <div className="grid sm:grid-cols-2 gap-3">
      <Field label="Full name"><input className={inputCls} value={form.name} onChange={e=>set("name",e.target.value)}/></Field>
      <Field label="Professional title"><input className={inputCls} value={form.title} onChange={e=>set("title",e.target.value)}/></Field>
      <Field label="Career interests"><input className={inputCls} value={form.interests} onChange={e=>set("interests",e.target.value)} placeholder="Cybersecurity, web development…"/></Field>
      <Field label="Preferred style"><input className={inputCls} value={form.style} onChange={e=>set("style",e.target.value)} placeholder="Professional, friendly, technical…"/></Field>
    </div>
    {([["intro","Short introduction"],["skills","Skills (comma-separated)"],["education","Education (one per line)"],
       ["experience","Experience (one per line)"],["projects","Projects (one per line)"],
       ["certifications","Certifications (one per line)"],["achievements","Achievements (one per line)"]] as const).map(([k,label])=>
      <Field key={k} label={label}><textarea className={inputCls} rows={2} value={form[k]} onChange={e=>set(k,e.target.value)}/></Field>)}
    <Privacy sent={Object.entries(form).filter(([,v])=>v.trim()).map(([k,v])=>`${k}: ${v}`).join("\n")}/>
    <Btn onClick={()=>void generate()} disabled={busy}>
      {busy?<Loader2 size={15} className="animate-spin"/>:<Wand2 size={15}/>}Generate with Astro AI</Btn>
    {out&&<div className="space-y-3 border-t border-border pt-4">
      <div className="flex items-center gap-2"><AiTag/><span className="text-sm font-semibold">Review before applying</span>
        <span className="flex-1"/><Btn onClick={()=>{sections.filter(s=>!s.empty).forEach(s=>applySection(s.key));
          done("Created with Astro AI — applied to your draft. Review and publish when ready.")}}><Check size={15}/>Accept all</Btn></div>
      {out.missingInfo.length>0&&<p className="text-sm text-muted2">Missing info Astro AI did not invent: {out.missingInfo.join("; ")}</p>}
      {out.contactSuggestions.length>0&&<p className="text-sm text-muted2">Contact suggestions: {out.contactSuggestions.join(" · ")}</p>}
      {sections.filter(s=>!s.empty).map(s=><div key={s.key} className="rounded-2xl border border-border p-4 space-y-2">
        <div className="flex items-center gap-2"><p className="font-semibold text-sm flex-1">{s.label}</p>
          {accepted.has(s.key)&&<span className="text-xs text-emerald-500 font-semibold">Applied</span>}
          <button type="button" disabled={busy} onClick={()=>void generate(s.key)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent disabled:opacity-50">
            <RefreshCw size={12}/>Regenerate</button>
          <Btn variant="ghost" onClick={()=>applySection(s.key)}>Accept</Btn></div>
        {s.body}</div>)}
    </div>}
  </div>;
}
function pickSection(o:GenerateOutput,section:string):Partial<GenerateOutput>{
  const map:Record<string,Partial<GenerateOutput>>={headline:{headline:o.headline},about:{about:o.about},
    bio:{bio:o.bio},skills:{skillCategories:o.skillCategories},projects:{projectDescriptions:o.projectDescriptions},
    education:{educationDescriptions:o.educationDescriptions},experience:{experienceDescriptions:o.experienceDescriptions},
    achievements:{achievements:o.achievements},sectionOrder:{sectionOrder:o.sectionOrder}};
  return map[section]??o;
}
const EditText=({value,onChange,rows=1}:{value:string;onChange:(v:string)=>void;rows?:number})=>
  rows>1?<textarea className={inputCls} rows={rows} value={value} onChange={e=>onChange(e.target.value)}/>
        :<input className={inputCls} value={value} onChange={e=>onChange(e.target.value)}/>;

/* ---------------- B: Writing assistant ---------------- */
function ImproveTool({data,patch,busy,run,done,seed}:{data:PortfolioData;patch:(p:Partial<PortfolioData>)=>void;busy:boolean;run:Run;done:(m:string)=>void;seed:string}){
  const [target,setTarget]=useState<"about"|"intro"|"title">("about");
  const [text,setText]=useState(seed||data.about);
  const [action,setAction]=useState<string>("improve");
  const [result,setResult]=useState("");
  const go=async()=>{
    const r=await run(()=>callAi<{improved:string}>("improve",{text,action,context:target}));
    if(r)setResult(r.result.improved);
  };
  return <div className="space-y-4">
    <div className="grid sm:grid-cols-2 gap-3">
      <Field label="Text field"><select className={inputCls} value={target}
        onChange={e=>{const t=e.target.value as any;setTarget(t);setText((data as any)[t]??"");setResult("")}}>
        <option value="about">Biography</option><option value="intro">Short intro</option>
        <option value="title">Professional headline</option></select></Field>
      <Field label="Action"><select className={inputCls} value={action} onChange={e=>setAction(e.target.value)}>
        {IMPROVE_ACTIONS.map(a=><option key={a} value={a}>{ACTION_LABELS[a]}</option>)}</select></Field>
    </div>
    <Field label="Original"><textarea className={inputCls} rows={5} value={text}
      onChange={e=>setText(e.target.value)} placeholder="I am a student and I know programming and cyber security."/></Field>
    <Privacy sent={text}/>
    <Btn onClick={()=>void go()} disabled={busy||text.trim().length<3}>
      {busy?<Loader2 size={15} className="animate-spin"/>:<Sparkles size={15}/>}{ACTION_LABELS[action]}</Btn>
    {result&&<div className="rounded-2xl border border-border p-4 space-y-3">
      <AiTag/>
      <div className="grid sm:grid-cols-2 gap-3 text-sm">
        <div><p className="font-semibold mb-1">Original</p><p className="text-muted2 whitespace-pre-wrap">{text}</p></div>
        <div><p className="font-semibold mb-1">Improved (editable)</p>
          <textarea className={inputCls} rows={5} value={result} onChange={e=>setResult(e.target.value)}/></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Btn onClick={()=>{patch({[target]:target==="intro"?result.slice(0,240):result} as any);
          done("Improved text applied to your draft.")}}><Check size={15}/>Replace my text</Btn>
        <Btn variant="ghost" disabled={busy} onClick={()=>void go()}><RefreshCw size={15}/>Regenerate</Btn>
        <Btn variant="ghost" onClick={()=>setResult("")}>Reject</Btn>
      </div></div>}
  </div>;
}

/* ---------------- C: Project generator ---------------- */
function ProjectTool({data,patch,busy,run,done}:{data:PortfolioData;patch:(p:Partial<PortfolioData>)=>void;busy:boolean;run:Run;done:(m:string)=>void}){
  const [projectId,setProjectId]=useState(data.projects[0]?.id??"");
  const pr=data.projects.find(p=>p.id===projectId);
  const [form,setForm]=useState({name:"",category:"",technologies:"",what:"",role:"",features:""});
  useEffect(()=>{if(pr)setForm({name:pr.title,category:pr.category??"",technologies:pr.technologies.join(", "),
    what:pr.description,role:pr.role??"",features:""})},[projectId]); // eslint-disable-line
  const [out,setOut]=useState<ProjectOutput|null>(null);
  const set=(k:string,v:string)=>setForm(f=>({...f,[k]:v}));
  const go=async()=>{const r=await run(()=>callAi<ProjectOutput>("generate",{kind:"project",...form}));if(r)setOut(r.result)};
  const apply=()=>{
    if(!out)return;
    const fields={description:out.summary||out.overview,problem:out.objectives,
      solution:out.overview,process:out.process,challenges:out.challenges,
      results:"",lessons:""};
    if(pr)patch({projects:data.projects.map(p=>p.id===pr.id?{...p,...fields,
      technologies:form.technologies.split(",").map(s=>s.trim()).filter(Boolean)}:p)});
    else patch({projects:[...data.projects,{id:uid(),title:form.name,image:"",url:"",repo:"",
      category:form.category,role:form.role,screenshots:[],...fields,
      technologies:form.technologies.split(",").map(s=>s.trim()).filter(Boolean)}]});
    done("Project description applied to your draft.");
  };
  return <div className="space-y-4">
    <Field label="Project"><select className={inputCls} value={projectId} onChange={e=>setProjectId(e.target.value)}>
      <option value="">New project</option>
      {data.projects.map(p=><option key={p.id} value={p.id}>{p.title||"Untitled project"}</option>)}</select></Field>
    <div className="grid sm:grid-cols-2 gap-3">
      <Field label="Project name"><input className={inputCls} value={form.name} onChange={e=>set("name",e.target.value)}/></Field>
      <Field label="Category"><input className={inputCls} value={form.category} onChange={e=>set("category",e.target.value)} placeholder="Web app, Security tool…"/></Field>
      <Field label="Technologies"><input className={inputCls} value={form.technologies} onChange={e=>set("technologies",e.target.value)} placeholder="Next.js, Supabase"/></Field>
      <Field label="Your role"><input className={inputCls} value={form.role} onChange={e=>set("role",e.target.value)} placeholder="Solo developer"/></Field>
    </div>
    <Field label="What does it do?"><textarea className={inputCls} rows={3} value={form.what} onChange={e=>set("what",e.target.value)}/></Field>
    <Field label="Main features / challenges you faced"><textarea className={inputCls} rows={3} value={form.features} onChange={e=>set("features",e.target.value)}/></Field>
    <Privacy sent={Object.entries(form).filter(([,v])=>v.trim()).map(([k,v])=>`${k}: ${v}`).join("\n")}/>
    <Btn onClick={()=>void go()} disabled={busy||!form.name.trim()}>
      {busy?<Loader2 size={15} className="animate-spin"/>:<FolderGit2 size={15}/>}Generate description</Btn>
    {out&&<div className="rounded-2xl border border-border p-4 space-y-3">
      <AiTag/>
      {([["summary","Short summary"],["overview","Overview"],["objectives","Objectives"],
         ["process","Development process"],["challenges","Challenges & solutions"]] as const)
        .filter(([k])=>out[k]).map(([k,label])=>
        <Field key={k} label={label}><textarea className={inputCls} rows={2} value={out[k]}
          onChange={e=>setOut({...out,[k]:e.target.value})}/></Field>)}
      {out.keyFeatures.length>0&&<div><p className="text-sm font-semibold">Key features</p>
        <ul className="text-sm list-disc pl-5 text-muted2">{out.keyFeatures.map((f,i)=><li key={i}>{f}</li>)}</ul></div>}
      <div className="flex flex-wrap gap-2">
        <Btn onClick={apply}><Check size={15}/>Apply to project</Btn>
        <Btn variant="ghost" disabled={busy} onClick={()=>void go()}><RefreshCw size={15}/>Regenerate</Btn>
        <Btn variant="ghost" onClick={()=>setOut(null)}>Reject</Btn>
      </div></div>}
  </div>;
}

/* ---------------- D: Reviewer ---------------- */
function ReviewTool({data,busy,run}:{data:PortfolioData;busy:boolean;run:Run}){
  const [out,setOut]=useState<ReviewOutput|null>(null);
  const payload={name:data.name,title:data.title,intro:data.intro,about:data.about,
    skills:data.skills,education:data.education,experience:data.experience,
    projects:data.projects.map(p=>({title:p.title,description:p.description,technologies:p.technologies,category:p.category})),
    certifications:data.certifications,achievements:data.achievements,template:data.template,
    sections:data.appearance.sections,hidden:data.appearance.hidden};
  const go=async()=>{const r=await run(()=>callAi<ReviewOutput>("review",{portfolio:payload}));if(r)setOut(r.result)};
  const cats:[string,{suggestions:string[]}][]|null=out?[
    ["Content",out.content],["Professionalism",out.professionalism],
    ["Project Presentation",out.projectPresentation],["Structure",out.structure],
    ["Completeness",out.completeness]]:null;
  return <div className="space-y-4">
    <p className="text-sm text-muted2">Astro AI reviews your current draft content and gives practical suggestions —
      no fake scores, no job guarantees. Your email, phone and links are not sent.</p>
    <Privacy sent={JSON.stringify(payload,null,1)}/>
    <Btn onClick={()=>void go()} disabled={busy}>
      {busy?<Loader2 size={15} className="animate-spin"/>:<ClipboardCheck size={15}/>}Astro AI Review</Btn>
    {out&&cats&&<div className="space-y-3 border-t border-border pt-4">
      <div className="flex items-center gap-2"><AiTag/><span className="font-semibold text-sm">Astro AI Review</span></div>
      {out.summary&&<p className="text-sm">{out.summary}</p>}
      {cats.map(([label,c])=><div key={label} className="rounded-2xl border border-border p-4">
        <p className="font-semibold text-sm">{label}</p>
        {c.suggestions.length?<ul className="text-sm list-disc pl-5 mt-1.5 space-y-1 text-muted2">
          {c.suggestions.map((s,i)=><li key={i}>{s}</li>)}</ul>
          :<p className="text-sm text-muted2 mt-1">Looks good — no suggestions.</p>}</div>)}
      <Btn variant="ghost" disabled={busy} onClick={()=>void go()}><RefreshCw size={15}/>Review again</Btn>
    </div>}
  </div>;
}

/* ---------------- E: Design advisor ---------------- */
function DesignTool({data,patch,busy,run,done}:{data:PortfolioData;patch:(p:Partial<PortfolioData>)=>void;busy:boolean;run:Run;done:(m:string)=>void}){
  const [field,setField]=useState<string>(CAREER_FIELDS[0]);
  const [style,setStyle]=useState("");
  const [out,setOut]=useState<DesignOutput|null>(null);
  const go=async()=>{const r=await run(()=>callAi<DesignOutput>("design",
    {field,style,currentTemplate:data.template}));if(r)setOut(r.result)};
  const apply=()=>{
    if(!out)return;
    patch({template:out.templateId as PortfolioData["template"],
      appearance:{...data.appearance,accent:out.palette.primary,secondary:out.palette.secondary,
        background:out.palette.background,font:out.font,
        sections:out.sectionOrder.length?[...out.sectionOrder.filter(s=>data.appearance.sections.includes(s)),
          ...data.appearance.sections.filter(s=>!out.sectionOrder.includes(s))]:data.appearance.sections}});
    done(`Design applied: ${templateMeta(out.templateId).name}. Preview it, then publish when ready.`);
  };
  return <div className="space-y-4">
    <div className="grid sm:grid-cols-2 gap-3">
      <Field label="Career field"><select className={inputCls} value={field} onChange={e=>setField(e.target.value)}>
        {CAREER_FIELDS.map(f=><option key={f} value={f}>{f}</option>)}</select></Field>
      <Field label="Style preference (optional)"><input className={inputCls} value={style}
        onChange={e=>setStyle(e.target.value)} placeholder="Dark, minimal, bold…"/></Field>
    </div>
    <Privacy sent={`field: ${field}\nstyle: ${style}\ncurrent template: ${data.template}`}/>
    <Btn onClick={()=>void go()} disabled={busy}>
      {busy?<Loader2 size={15} className="animate-spin"/>:<Palette size={15}/>}Astro AI Design Advisor</Btn>
    {out&&<div className="rounded-2xl border border-border p-4 space-y-3">
      <div className="flex items-center gap-2"><AiTag/>
        <p className="font-semibold">{templateMeta(out.templateId).name}</p>
        <span className="text-xs text-muted2">{templateMeta(out.templateId).plan==="pro"?"Premium":"Free"} template</span></div>
      {out.templateReason&&<p className="text-sm text-muted2">{out.templateReason}</p>}
      <div className="flex gap-3">{([["Primary",out.palette.primary],["Secondary",out.palette.secondary],
        ["Background",out.palette.background]] as const).map(([label,c])=>
        <span key={label} className="text-xs"><span className="block w-12 h-9 rounded-lg border border-border mb-1"
          style={{background:c}}/>{label}<br/><code>{c}</code></span>)}</div>
      {out.typography&&<p className="text-sm"><b>Typography:</b> {out.typography} ({out.font})</p>}
      {out.visualStyle&&<p className="text-sm"><b>Visual style:</b> {out.visualStyle}</p>}
      {out.sectionOrder.length>0&&<p className="text-sm"><b>Section order:</b> {out.sectionOrder.join(" → ")}</p>}
      {out.layoutSuggestions.length>0&&<ul className="text-sm list-disc pl-5 text-muted2">
        {out.layoutSuggestions.map((s,i)=><li key={i}>{s}</li>)}</ul>}
      <p className="text-xs text-muted2">Nothing changes until you apply. Premium templates still need Pro to publish.</p>
      <div className="flex flex-wrap gap-2">
        <Btn onClick={apply}><Check size={15}/>Apply design</Btn>
        <Btn variant="ghost" disabled={busy} onClick={()=>void go()}><RefreshCw size={15}/>Regenerate</Btn>
        <Btn variant="ghost" onClick={()=>setOut(null)}>Reject</Btn>
      </div></div>}
  </div>;
}
