"use client";
/* Browser-side AI calls. The key never reaches here — server routes only. */
export const ASTRO_AI_NAME="Astro AI";
export const ASTRO_AI_TAGLINE="Your intelligent portfolio companion.";
/* No provider/model fields: ordinary users never see backend details. */
export interface AiStatus{configured:boolean;demo:boolean;enabled:boolean;
  remaining:number|null;usedToday:number|null;dailyLimit:number|null;setupNeeded?:boolean}
export async function fetchAiStatus():Promise<AiStatus|null>{
  try{const r=await fetch("/api/ai/status");if(!r.ok)return null;return await r.json()}catch{return null}
}
export async function callAi<T>(route:string,body:unknown):Promise<{result:T;remaining:number|null}>{
  const r=await fetch(`/api/ai/${route}`,{method:"POST",
    headers:{"content-type":"application/json"},body:JSON.stringify(body)});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(data?.error||"Astro AI request failed. Please try again.");
  return {result:data.result as T,remaining:data.remaining??null};
}
export const AI_PRIVACY_NOTICE=
  "Astro AI is AstroPages' branded AI assistant, powered by an external AI provider. "+
  "Only the text shown above is sent to that provider to generate this suggestion. "+
  "Email addresses, phone numbers and secrets are removed first. Content you submit is "+
  "processed by the provider under its data-use terms, which for free-tier processing may "+
  "allow the provider to use submitted content to improve its services — don't include "+
  "anything private.";
