import {handleAi} from "@/lib/ai/handler";
import {reviewPrompt} from "@/lib/ai/prompts";
import {reviewInputSchema,reviewOutputSchema,parseJsonResponse} from "@/lib/ai/validation";
export const runtime="nodejs";export const dynamic="force-dynamic";export const maxDuration=60;
export async function POST(req:Request){
  return handleAi(req,{feature:"review",inputSchema:reviewInputSchema,
    buildPrompt:i=>reviewPrompt(i.portfolio),parse:r=>parseJsonResponse(r,reviewOutputSchema)});
}
