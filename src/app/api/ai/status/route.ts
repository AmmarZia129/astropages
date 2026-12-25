import {NextResponse} from "next/server";
import {serverClient,supabaseConfigured} from "@/lib/supabase/server";
import {geminiConfigured,envModel} from "@/lib/ai/gemini";
export const runtime="nodejs";export const dynamic="force-dynamic";
/* Boolean/config status only — never the key. Used by editor + admin. */
export async function GET(){
  if(!supabaseConfigured)
    return NextResponse.json({configured:false,demo:true,enabled:false,model:envModel(),remaining:null,usedToday:null,dailyLimit:null});
  const sb=await serverClient();
  const {data:{user}}=sb?await sb.auth.getUser():{data:{user:null}};
  if(!sb||!user)return NextResponse.json({configured:geminiConfigured(),demo:false,enabled:false,model:envModel(),remaining:null,usedToday:null,dailyLimit:null});
  const {data,error}=await sb.rpc("ai_my_status");
  if(error)return NextResponse.json({configured:geminiConfigured(),demo:false,enabled:false,model:envModel(),remaining:null,usedToday:null,dailyLimit:null,setupNeeded:true});
  return NextResponse.json({configured:geminiConfigured(),demo:false,...(data as object)});
}
