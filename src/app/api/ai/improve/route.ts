import {handleAi} from "@/lib/ai/handler";
import {improvePrompt} from "@/lib/ai/prompts";
import {improveInputSchema,improveOutputSchema,parseJsonResponse} from "@/lib/ai/validation";
export const runtime="nodejs";export const dynamic="force-dynamic";export const maxDuration=60;
export async function POST(req:Request){
  return handleAi(req,{feature:"improve",inputSchema:improveInputSchema,
    buildPrompt:i=>improvePrompt(i.text,i.action,i.context??""),parse:r=>parseJsonResponse(r,improveOutputSchema)});
}
