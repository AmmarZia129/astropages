/* Server-only Gemini service. The API key lives in GEMINI_API_KEY (never
   NEXT_PUBLIC_*, never logged, never sent to the browser). */
import {GoogleGenAI} from "@google/genai";
export const DEFAULT_MODEL="gemini-3.5-flash-lite"; /* server-only; admin/env configurable */

export const geminiConfigured=()=>!!process.env.GEMINI_API_KEY;
export const envModel=()=>process.env.GEMINI_MODEL?.trim()||DEFAULT_MODEL;

let client:GoogleGenAI|null=null;
function getClient():GoogleGenAI{
  const apiKey=process.env.GEMINI_API_KEY;
  if(!apiKey)throw Object.assign(new Error("missing_api_key"),{status:401});
  client??=new GoogleGenAI({apiKey});
  return client;
}

/** One structured-JSON generation with a hard timeout. Returns raw model text. */
export async function generateJson(prompt:string,model:string):Promise<string>{
  const ai=getClient();
  const res=await ai.models.generateContent({
    model:model||envModel(),
    contents:prompt,
    config:{
      responseMimeType:"application/json",
      temperature:0.7,
      maxOutputTokens:4096,
      abortSignal:AbortSignal.timeout(45_000),
    },
  });
  const text=res.text??"";
  if(!text.trim())throw new Error("invalid_ai_response");
  return text;
}
