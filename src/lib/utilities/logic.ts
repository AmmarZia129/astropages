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
