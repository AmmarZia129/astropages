import {handleAi} from "@/lib/ai/handler";
import {generatePrompt,projectPrompt} from "@/lib/ai/prompts";
import {generateInputSchema,generateOutputSchema,projectInputSchema,projectOutputSchema,parseJsonResponse} from "@/lib/ai/validation";
export const runtime="nodejs";export const dynamic="force-dynamic";export const maxDuration=60;
export async function POST(req:Request){
  const clone=req.clone();
  let kind="generate";try{kind=(await clone.json())?.kind??"generate"}catch{}
  if(kind==="project")
    return handleAi(req,{feature:"project",inputSchema:projectInputSchema,
      buildPrompt:i=>projectPrompt(i as any),parse:r=>parseJsonResponse(r,projectOutputSchema)});
  return handleAi(req,{feature:"generate",inputSchema:generateInputSchema,
    buildPrompt:i=>generatePrompt(i as any),parse:r=>parseJsonResponse(r,generateOutputSchema)});
}
