import type {Plan,PortfolioData,TemplateId} from "@/types";
import {TEMPLATES,resolveTemplateId} from "@/types";
export const RESERVED=["admin","dashboard","login","register","templates","pricing","api","p","onboarding","settings","upgrade","www","astropages"];
export function slugify(s:string){return s.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40)}
export function validateSlug(slug:string):{ok:boolean;error?:string}{
 if(!slug)return{ok:false,error:"Choose a URL slug."};
 if(slug.length<3)return{ok:false,error:"Slug must be at least 3 characters."};
 if(slug.length>40)return{ok:false,error:"Slug must be 40 characters or fewer."};
 if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))return{ok:false,error:"Use lowercase letters, numbers and single hyphens only."};
 if(RESERVED.includes(slug))return{ok:false,error:"That slug is reserved."};
 return{ok:true};
}
export function canUseTemplate(plan:Plan,id:TemplateId){const t=TEMPLATES.find(x=>x.id===resolveTemplateId(id));return !!t&&(t.plan==="free"||plan==="pro")}
export function isProActive(plan:Plan,expiresAt:string|null,now=new Date()){return plan==="pro"&&(!expiresAt||new Date(expiresAt)>now)}
export function completion(d:PortfolioData){const checks=[!!d.name,!!d.title,!!d.intro,!!d.about,!!d.photo,d.skills.length>0,d.education.length>0,d.projects.length>0,!!(d.socials.github||d.socials.linkedin),!!d.slug];return Math.round(checks.filter(Boolean).length/checks.length*100)}
export interface Snapshot{slug:string;data:PortfolioData;publishedAt:string}
export function makeSnapshot(d:PortfolioData,now=new Date()):Snapshot{const v=validateSlug(d.slug);if(!v.ok)throw new Error(v.error);const copy=structuredClone(d);copy.published=true;copy.publishedAt=now.toISOString();return{slug:d.slug,data:copy,publishedAt:now.toISOString()}}
export function safeUrl(u:string){if(!u)return true;try{const x=new URL(u);return x.protocol==="https:"||x.protocol==="http:"||x.protocol==="mailto:"}catch{return false}}

/* --- Section 26/27: theme + template helpers --- */
import type {PortfolioMode,TemplateCategory} from "@/types";
import {templateMeta} from "@/types";
/** Resolve a portfolio's own appearance. The app theme never feeds into
 *  this: "system" means the *visitor's* OS preference. */
export function resolvePortfolioMode(mode:PortfolioMode|undefined,templateId:string,systemDark:boolean):"light"|"dark"{
  if(mode==="light"||mode==="dark")return mode;
  if(mode==="system")return systemDark?"dark":"light";
  return templateMeta(templateId).tone; /* template-default / unset */
}
/** Switching templates changes presentation only — content is preserved. */
export function switchTemplate(d:PortfolioData,id:TemplateId):PortfolioData{
  return {...structuredClone(d),template:id};
}
export interface TemplateFilter{query?:string;category?:"All"|TemplateCategory;plan?:"all"|"free"|"pro";tone?:"all"|"light"|"dark"}
export function filterTemplates<T extends {name:string;category:TemplateCategory;plan:Plan;tone:"light"|"dark"}>(list:T[],f:TemplateFilter):T[]{
  const q=(f.query??"").trim().toLowerCase();
  return list.filter(t=>
    (!q||t.name.toLowerCase().includes(q))&&
    (!f.category||f.category==="All"||t.category===f.category)&&
    (!f.plan||f.plan==="all"||t.plan===f.plan)&&
    (!f.tone||f.tone==="all"||t.tone===f.tone));
}

/* --- User features expansion --- */
import type {Project} from "@/types";
export function projectSlug(pr:Project):string{return pr.slug&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(pr.slug)?pr.slug:(slugify(pr.title)||pr.id)}
export function uniqueProjectSlugs(projects:Project[]):Map<string,string>{
  const seen=new Map<string,number>();const out=new Map<string,string>();
  for(const pr of projects){const base=projectSlug(pr);const n=(seen.get(base)??0)+1;seen.set(base,n);
    out.set(pr.id,n===1?base:`${base}-${n}`)}
  return out;
}
export function findProjectBySlug(projects:Project[],slug:string):Project|undefined{
  const slugs=uniqueProjectSlugs(projects);
  return projects.find(pr=>slugs.get(pr.id)===slug);
}
/** Sections a template does not render as their own block (content is kept,
    just not shown) — used to warn before applying a template switch. */
export const TEMPLATE_UNSUPPORTED:Record<string,string[]> = {
  "photography-gallery":["certifications","achievements"],
  "developer-terminal":["certifications"],
  "editorial-magazine":["certifications"],
};
export function unsupportedSections(d:PortfolioData,templateId:string):string[]{
  const hidden=new Set(d.appearance.hidden);
  const has:Record<string,boolean>={certifications:!!d.certifications?.length,
    achievements:!!d.achievements?.length,experience:d.experience.length>0,
    education:d.education.length>0,skills:d.skills.length>0};
  return (TEMPLATE_UNSUPPORTED[resolveTemplateId(templateId)]??[])
    .filter(s=>has[s]&&!hidden.has(s));
}
export interface ReadinessItem{id:string;label:string;done:boolean;href:string;optional?:boolean}
export function readiness(d:PortfolioData,previewed=false):ReadinessItem[]{
  const contactOk=!!(d.email||d.socials.github||d.socials.linkedin||d.socials.website);
  return [
    {id:"name",label:"Profile name added",done:!!d.name.trim(),href:"/dashboard/portfolios/main/edit?tab=content"},
    {id:"headline",label:"Professional headline added",done:!!d.title.trim(),href:"/dashboard/portfolios/main/edit?tab=content"},
    {id:"bio",label:"Biography added",done:!!d.about.trim(),href:"/dashboard/portfolios/main/edit?tab=content"},
    {id:"project",label:"At least one project added",done:d.projects.length>0,href:"/dashboard/portfolios/main/edit?tab=content&section=projects"},
    {id:"contact",label:"Contact method configured",done:contactOk,href:"/dashboard/portfolios/main/edit?tab=settings"},
    {id:"preview",label:"Portfolio previewed",done:previewed,href:"/dashboard/portfolios/main/edit"},
    {id:"published",label:"Portfolio published",done:d.published&&!!d.slug,href:"/dashboard/publishing"},
    {id:"resume",label:"Résumé created (optional)",done:!!d.resumeUrl,href:"/dashboard/resume",optional:true},
    {id:"certifications",label:"Certifications added (optional)",done:!!d.certifications?.length,href:"/dashboard/portfolios/main/edit?tab=content&section=certifications",optional:true},
    {id:"socials",label:"Social links added (optional)",done:!!(d.socials.github||d.socials.linkedin||d.socials.twitter),href:"/dashboard/portfolios/main/edit?tab=content&section=socials",optional:true},
  ];
}
export function readinessProgress(items:ReadinessItem[]):number{
  const core=items.filter(i=>!i.optional);
  return core.length?Math.round(core.filter(i=>i.done).length/core.length*100):0;
}
/* Contact form validation shared by client + server RPC mirror. */
export interface ContactInput{name:string;email:string;subject:string;message:string;honeypot?:string}
export function validateContact(c:ContactInput):string|null{
  if(c.honeypot)return "Spam check failed.";
  if(c.name.trim().length<2||c.name.length>80)return "Enter your name (2–80 characters).";
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())||c.email.length>160)return "Enter a valid email address.";
  if(c.subject.trim().length<2||c.subject.length>120)return "Enter a subject (2–120 characters).";
  if(c.message.trim().length<10||c.message.length>4000)return "Message must be 10–4000 characters.";
  if(/<[^>]+>/.test(c.message)||/<[^>]+>/.test(c.subject))return "HTML is not allowed in messages.";
  return null;
}
/* Analytics aggregation (pure; demo + tests use the same code as prod RPC shape). */
export type AnalyticsEventType="portfolio_view"|"project_view"|"contact_submit"|"resume_download"|"external_click";
export interface AnalyticsEvent{type:AnalyticsEventType;day:string;project_slug?:string|null;
  referrer?:string|null;device?:string|null;count?:number}
export interface AnalyticsSummary{totals:Record<AnalyticsEventType,number>;
  byDay:{day:string;views:number}[];topProjects:{slug:string;views:number}[];
  sources:{source:string;views:number}[];devices:{device:string;views:number}[];
  previousViews:number;viewsDeltaPct:number|null}
export function aggregateAnalytics(events:AnalyticsEvent[],days:number,now=new Date()):AnalyticsSummary{
  const dayMs=864e5;const start=new Date(now.getTime()-(days-1)*dayMs);
  const startDay=start.toISOString().slice(0,10);
  const prevStart=new Date(now.getTime()-(2*days-1)*dayMs).toISOString().slice(0,10);
  const totals:Record<AnalyticsEventType,number>={portfolio_view:0,project_view:0,contact_submit:0,resume_download:0,external_click:0};
  const dayMap=new Map<string,number>();const proj=new Map<string,number>();
  const src=new Map<string,number>();const dev=new Map<string,number>();
  let previousViews=0;
  for(let i=0;i<days;i++)dayMap.set(new Date(start.getTime()+i*dayMs).toISOString().slice(0,10),0);
  for(const e of events){
    const n=e.count??1;
    if(e.day>=prevStart&&e.day<startDay){if(e.type==="portfolio_view")previousViews+=n;continue}
    if(e.day<startDay)continue;
    if(e.type in totals)totals[e.type]+=n;
    if(e.type==="portfolio_view"){
      dayMap.set(e.day,(dayMap.get(e.day)??0)+n);
      const s=e.referrer||"Direct";src.set(s,(src.get(s)??0)+n);
      const dv=e.device||"Unknown";dev.set(dv,(dev.get(dv)??0)+n);
    }
    if(e.type==="project_view"&&e.project_slug)proj.set(e.project_slug,(proj.get(e.project_slug)??0)+n);
  }
  const views=totals.portfolio_view;
  return{totals,
    byDay:[...dayMap.entries()].map(([day,v])=>({day,views:v})),
    topProjects:[...proj.entries()].map(([slug,v])=>({slug,views:v})).sort((a,b)=>b.views-a.views).slice(0,8),
    sources:[...src.entries()].map(([source,v])=>({source,views:v})).sort((a,b)=>b.views-a.views).slice(0,8),
    devices:[...dev.entries()].map(([device,v])=>({device,views:v})).sort((a,b)=>b.views-a.views),
    previousViews,
    viewsDeltaPct:previousViews===0?null:Math.round((views-previousViews)/previousViews*100)};
}
export function referrerLabel(ref:string|null|undefined,ownHost=""):string{
  if(!ref)return "Direct";
  try{const h=new URL(ref).hostname.replace(/^www\./,"");
    if(ownHost&&h===ownHost.replace(/^www\./,""))return "Direct";
    if(h.includes("google."))return "Google";
    if(h.includes("linkedin."))return "LinkedIn";
    if(h.includes("github."))return "GitHub";
    if(h.includes("instagram."))return "Instagram";
    if(h==="t.co"||h.includes("twitter.")||h==="x.com")return "X / Twitter";
    if(h.includes("facebook."))return "Facebook";
    if(h.includes("youtube."))return "YouTube";
    return h;
  }catch{return "Direct"}
}
export function deviceCategory(ua:string):"Mobile"|"Tablet"|"Desktop"{
  if(/iPad|Tablet/i.test(ua))return "Tablet";
  if(/Mobi|Android|iPhone/i.test(ua))return "Mobile";
  return "Desktop";
}
/* Version restore: returns the draft to save; the live snapshot is untouched
   (callers must not publish as part of restore). */
export function restoreVersion<T extends PortfolioData>(current:T,snapshot:PortfolioData):PortfolioData{
  const restored=structuredClone(snapshot);
  restored.published=current.published;restored.publishedAt=current.publishedAt;
  restored.slug=current.slug;restored.updatedAt=new Date().toISOString();
  return restored;
}
export function duplicateSlug(base:string,taken:string[]):string{
  const root=(slugify(base)||"portfolio")+"-copy";
  if(!taken.includes(root))return root;
  for(let i=2;i<100;i++){const c=`${root}-${i}`;if(!taken.includes(c))return c}
  return root+"-"+Date.now().toString(36);
}
/* QR colour contrast (WCAG relative luminance) — dark modules on light bg. */
function luminance(hex:string):number{
  const m=/^#([0-9a-f]{6})$/i.exec(hex);if(!m)return 0;
  const n=parseInt(m[1],16);
  const f=(c:number)=>{const s=c/255;return s<=0.03928?s/12.92:Math.pow((s+0.055)/1.055,2.4)};
  return 0.2126*f(n>>16&255)+0.7152*f(n>>8&255)+0.0722*f(n&255);
}
export function qrContrastOk(fg:string,bg="#FFFFFF"):boolean{
  const l1=luminance(fg),l2=luminance(bg);
  const ratio=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
  return ratio>=4.5&&l1<l2;
}
export function shareIntro(d:PortfolioData,url:string):string{
  const bits=[d.name,d.title].filter(Boolean).join(" — ");
  return `Hi, I'm ${bits||"sharing my portfolio"}. You can see my work here: ${url}`;
}
