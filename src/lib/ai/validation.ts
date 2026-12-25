/* AI input/output validation + privacy stripping. Pure functions, unit-tested.
   Model output is untrusted text: every response is schema-validated and
   stripped of HTML/scripts before it can reach the UI. */
import {z} from "zod";
import {TEMPLATES} from "@/types";

export const AI_FEATURES=["generate","improve","project","review","design"] as const;
export type AiFeature=typeof AI_FEATURES[number];
/* DEFAULT_MODEL lives in server-only gemini.ts: this module is imported
   by client components, so no provider/model identifiers may appear here. */
export const MAX_INPUT_CHARS=12000;

export const QUOTA_MESSAGE="Astro AI is temporarily unavailable because the current usage limit has been reached. Please try again later. You can continue editing your portfolio manually.";

/* ---------------- privacy: strip secrets / contact details ---------------- */
const EMAIL=/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE=/(?:\+?\d[\d\s().-]{7,}\d)/g;
const SECRET=/(?:api[_-]?key|password|passwd|token|secret|bearer)\s*[:=]\s*\S+/gi;
export function stripPrivate(text:string):string{
  return String(text??"")
    .replace(SECRET,"[removed]")
    .replace(EMAIL,"[email removed]")
    .replace(PHONE,(m)=> (m.replace(/\D/g,"").length>=9 ? "[phone removed]" : m));
}
/** Deep-strip private data from any JSON-ish payload before it leaves the server. */
export function stripPrivateDeep<T>(value:T):T{
  if(typeof value==="string")return stripPrivate(value) as T;
  if(Array.isArray(value))return value.map(v=>stripPrivateDeep(v)) as T;
  if(value&&typeof value==="object"){
    const out:Record<string,unknown>={};
    for(const [k,v] of Object.entries(value as Record<string,unknown>)){
      if(/^(email|phone|address|password|token|secret|api_?key)$/i.test(k))continue;
      out[k]=stripPrivateDeep(v);
    }
    return out as T;
  }
  return value;
}
/** Remove HTML tags / script-ish content from model text. */
export function plainText(text:string):string{
  return String(text??"")
    .replace(/<script[\s\S]*?<\/script>/gi,"")
    .replace(/<[^>]+>/g,"")
    .replace(/javascript:/gi,"")
    .trim();
}
const txt=(max:number)=>z.string().max(max).transform(plainText);
const txtArr=(max:number,n:number)=>z.array(txt(max)).max(n).default([]);

/* ---------------- request schemas ---------------- */
const short=z.string().max(500).default("");
const long=z.string().max(4000).default("");
export const generateInputSchema=z.object({
  name:short,title:short,education:long,skills:long,experience:long,projects:long,
  certifications:long,achievements:long,intro:long,interests:short,style:short,
  section:z.string().max(40).optional(), /* regenerate one section only */
}).refine(v=>Object.values(v).some(x=>typeof x==="string"&&x.trim().length>1),
  {message:"Tell Astro AI a little about yourself first."});

export const IMPROVE_ACTIONS=["improve","grammar","professional","concise","expand","simplify","first-person","third-person"] as const;
export type ImproveAction=typeof IMPROVE_ACTIONS[number];
export const improveInputSchema=z.object({
  text:z.string().trim().min(3,"Write a few words first.").max(4000),
  action:z.enum(IMPROVE_ACTIONS),
  context:z.string().max(120).default(""),
});

export const projectInputSchema=z.object({
  name:z.string().trim().min(1,"Project name is required.").max(120),
  category:short,technologies:z.string().max(500).default(""),
  what:long,role:short,features:long,
});

export const reviewInputSchema=z.object({
  portfolio:z.record(z.string(),z.unknown()),
});
export const CAREER_FIELDS=["Cyber Security","Software Development","Web Development","Graphic Design",
  "UI/UX Design","Data Science","Artificial Intelligence","Business","Student Portfolio","Photography"] as const;
export const designInputSchema=z.object({
  field:z.enum(CAREER_FIELDS),
  style:short,currentTemplate:z.string().max(60).default(""),
});

/* ---------------- response schemas ---------------- */
export const generateOutputSchema=z.object({
  headline:txt(160).default(""),
  about:txt(2000).default(""),
  bio:txt(2000).default(""),
  skillCategories:z.array(z.object({category:txt(60),skills:txtArr(60,30)})).max(10).default([]),
  projectDescriptions:z.array(z.object({title:txt(120),description:txt(1000)})).max(20).default([]),
  educationDescriptions:z.array(z.object({institution:txt(160),description:txt(1000)})).max(10).default([]),
  experienceDescriptions:z.array(z.object({title:txt(160),description:txt(1000)})).max(10).default([]),
  achievements:txtArr(300,15),
  contactSuggestions:txtArr(300,6),
  sectionOrder:txtArr(40,15),
  missingInfo:txtArr(200,10),
});
export type GenerateOutput=z.infer<typeof generateOutputSchema>;

export const improveOutputSchema=z.object({improved:txt(5000)});
export const projectOutputSchema=z.object({
  overview:txt(1500).default(""),objectives:txt(1000).default(""),
  keyFeatures:txtArr(300,12),technologies:txt(600).default(""),
  process:txt(1500).default(""),challenges:txt(1000).default(""),
  summary:txt(600).default(""),
});
export type ProjectOutput=z.infer<typeof projectOutputSchema>;

const reviewCat=z.object({suggestions:txtArr(400,8)});
export const reviewOutputSchema=z.object({
  summary:txt(800).default(""),
  content:reviewCat,professionalism:reviewCat,projectPresentation:reviewCat,
  structure:reviewCat,completeness:reviewCat,
});
export type ReviewOutput=z.infer<typeof reviewOutputSchema>;

export const TEMPLATE_IDS=TEMPLATES.map(t=>t.id) as string[];
const hex=z.string().regex(/^#[0-9a-fA-F]{6}$/).catch("#39D5FF");
export const designOutputSchema=z.object({
  templateId:z.string().refine(id=>TEMPLATE_IDS.includes(id),"Unknown template"),
  templateReason:txt(500).default(""),
  palette:z.object({primary:hex,secondary:hex,background:hex}),
  font:z.enum(["modern","editorial","technical","elegant"]).catch("modern"),
  typography:txt(400).default(""),
  sectionOrder:txtArr(40,15),
  visualStyle:txt(600).default(""),
  layoutSuggestions:txtArr(300,8),
});
export type DesignOutput=z.infer<typeof designOutputSchema>;

/** Parse model text (may be fenced) into JSON, then validate. Throws AiError-ish. */
export function parseJsonResponse<T>(raw:string,schema:z.ZodType<T>):T{
  const cleaned=String(raw??"").replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"").trim();
  let parsed:unknown;
  try{parsed=JSON.parse(cleaned)}catch{
    const m=cleaned.match(/\{[\s\S]*\}/);
    if(!m)throw new Error("invalid_ai_response");
    try{parsed=JSON.parse(m[0])}catch{throw new Error("invalid_ai_response")}
  }
  const r=schema.safeParse(parsed);
  if(!r.success)throw new Error("invalid_ai_response");
  return r.data;
}

/* ---------------- error mapping (never leak internals) ---------------- */
export interface AiFailure{status:number;code:string;message:string}
export function mapGeminiError(err:unknown):AiFailure{
  const msg=String((err as any)?.message??err??"");
  const status=Number((err as any)?.status??(err as any)?.code??0);
  if(msg==="invalid_ai_response")
    return {status:502,code:"invalid_response",message:"Astro AI returned an unexpected response. Please try again."};
  if(status===429||/quota|rate.?limit|resource_exhausted/i.test(msg))
    return {status:429,code:"quota",message:QUOTA_MESSAGE};
  if(status===400&&/api.?key/i.test(msg)||status===401||status===403)
    return {status:503,code:"not_configured",message:"Astro AI is not configured correctly on the server. Please contact the site admin — manual editing still works."};
  if(status===404||/model.*(not found|unavailable|unsupported)/i.test(msg))
    return {status:503,code:"model_unavailable",message:"Astro AI is unavailable right now. Please try again later — manual editing still works."};
  if(/abort|timeout|timed out/i.test(msg))
    return {status:504,code:"timeout",message:"Astro AI took too long to respond. Please try again."};
  if(/fetch|network|econn|enotfound/i.test(msg))
    return {status:502,code:"network",message:"Could not reach Astro AI. Check your connection and try again."};
  return {status:502,code:"ai_error",message:"Something went wrong with the Astro AI request. Please try again — manual editing still works."};
}

/* ---------------- usage limit logic (mirrors SQL RPC) ---------------- */
export function limitDecision(opts:{enabled:boolean;userToday:number;userLimit:number;
  globalToday:number;globalLimit:number}):{ok:true}|{ok:false;status:number;code:string;message:string}{
  if(!opts.enabled)return {ok:false,status:503,code:"disabled",
    message:"Astro AI is currently disabled by the admin. You can continue editing manually."};
  if(opts.globalLimit>0&&opts.globalToday>=opts.globalLimit)
    return {ok:false,status:429,code:"global_limit",message:QUOTA_MESSAGE};
  if(opts.userLimit>0&&opts.userToday>=opts.userLimit)
    return {ok:false,status:429,code:"user_limit",
      message:`You've used your ${opts.userLimit} Astro AI requests for today. They reset tomorrow — manual editing still works.`};
  return {ok:true};
}
