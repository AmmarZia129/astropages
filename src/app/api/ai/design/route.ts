import {handleAi} from "@/lib/ai/handler";
import {designPrompt} from "@/lib/ai/prompts";
import {designInputSchema,designOutputSchema,parseJsonResponse} from "@/lib/ai/validation";
export const runtime="nodejs";export const dynamic="force-dynamic";export const maxDuration=60;
export async function POST(req:Request){
  return handleAi(req,{feature:"design",inputSchema:designInputSchema,
    buildPrompt:i=>designPrompt(i.field,i.style??"",i.currentTemplate??""),parse:r=>parseJsonResponse(r,designOutputSchema)});
}
