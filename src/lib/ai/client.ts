"use client";
/* Browser-side AI calls. The key never reaches here — server routes only. */
export interface AiStatus{configured:boolean;demo:boolean;enabled:boolean;model:string;
  remaining:number|null;usedToday:number|null;dailyLimit:number|null;setupNeeded?:boolean}
export async function fetchAiStatus():Promise<AiStatus|null>{
  try{const r=await fetch("/api/ai/status");if(!r.ok)return null;return await r.json()}catch{return null}
}
export async function callAi<T>(route:string,body:unknown):Promise<{result:T;remaining:number|null}>{
  const r=await fetch(`/api/ai/${route}`,{method:"POST",
    headers:{"content-type":"application/json"},body:JSON.stringify(body)});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(data?.error||"AI request failed. Please try again.");
  return {result:data.result as T,remaining:data.remaining??null};
}
export const AI_PRIVACY_NOTICE=
  "Only the text shown above is sent to Google Gemini to generate this suggestion. "+
  "Email addresses, phone numbers and secrets are removed first. Content sent through "+
  "Google's free API tier may be used by Google under its applicable data-use terms — "+
  "don't include anything private.";
