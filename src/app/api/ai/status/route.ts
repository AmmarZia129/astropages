import {NextResponse} from "next/server";
import {serverClient,supabaseConfigured} from "@/lib/supabase/server";
import {geminiConfigured} from "@/lib/ai/gemini";
export const runtime="nodejs";export const dynamic="force-dynamic";
/* Astro AI status for ordinary users: booleans + own usage only.
   Provider/model identifiers are server-side/admin-only and never returned here. */
const base={remaining:null,usedToday:null,dailyLimit:null};
export async function GET(){
  if(!supabaseConfigured)
    return NextResponse.json({configured:false,demo:true,enabled:false,...base});
  const sb=await serverClient();
  const {data:{user}}=sb?await sb.auth.getUser():{data:{user:null}};
  if(!sb||!user)return NextResponse.json({configured:geminiConfigured(),demo:false,enabled:false,...base});
  const {data,error}=await sb.rpc("ai_my_status");
  if(error)return NextResponse.json({configured:geminiConfigured(),demo:false,enabled:false,...base,setupNeeded:true});
  const {model:_model,model_id:_modelId,...safe}=(data??{}) as Record<string,unknown>;
  return NextResponse.json({configured:geminiConfigured(),demo:false,...safe});
}
