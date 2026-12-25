/* Shared AI route handler: auth -> reserve usage (atomic RPC) -> Gemini ->
   validate -> record outcome. All errors are safe, friendly JSON. */
import {NextResponse} from "next/server";
import type {z} from "zod";
import {serverClient,supabaseConfigured} from "@/lib/supabase/server";
import {generateJson,geminiConfigured,envModel} from "./gemini";
import {mapGeminiError,stripPrivateDeep,MAX_INPUT_CHARS,QUOTA_MESSAGE,type AiFeature} from "./validation";

export const aiError=(status:number,code:string,message:string,extra:object={})=>
  NextResponse.json({error:message,code,...extra},{status});

export async function handleAi<TIn,TOut>(req:Request,opts:{
  feature:AiFeature;
  inputSchema:z.ZodType<TIn>;
  buildPrompt:(input:TIn)=>string;
  parse:(raw:string)=>TOut;
}):Promise<NextResponse>{
  if(!supabaseConfigured)
    return aiError(503,"demo_mode","Astro AI is unavailable in demo mode — manual editing still works.");
  const sb=await serverClient();
  if(!sb)return aiError(503,"demo_mode","Astro AI is not configured on this deployment.");
  const {data:{user},error:authError}=await sb.auth.getUser();
  if(authError||!user)return aiError(401,"unauthenticated","Sign in to use Astro AI.");

  let body:unknown;
  try{body=await req.json()}catch{return aiError(400,"bad_request","Invalid request.")}
  if(JSON.stringify(body).length>MAX_INPUT_CHARS)
    return aiError(413,"too_long","That input is too long for Astro AI. Shorten it and try again.");
  const parsed=opts.inputSchema.safeParse(body);
  if(!parsed.success)
    return aiError(400,"invalid_input",parsed.error.issues[0]?.message??"Check the form and try again.");
  const input=stripPrivateDeep(parsed.data);

  if(!geminiConfigured())
    return aiError(503,"not_configured","Astro AI is not set up yet. Manual editing still works.");

  /* Atomic reservation: checks enabled + user/global daily limits and inserts
     a 'pending' usage row in one transaction, so parallel requests cannot
     bypass the limit. Returns {ok, usage_id, model_id, remaining} or raises. */
  const {data:reserve,error:reserveError}=await sb.rpc("ai_reserve_request",{p_feature:opts.feature});
  if(reserveError){
    const m=reserveError.message||"";
    if(/ai_disabled/i.test(m))return aiError(503,"disabled","Astro AI is currently disabled by the admin. You can continue editing manually.");
    if(/global_limit/i.test(m))return aiError(429,"global_limit",QUOTA_MESSAGE);
    if(/user_limit/i.test(m)){
      const limit=/user_limit:(\d+)/.exec(m)?.[1];
      return aiError(429,"user_limit",`You've used your ${limit??""} Astro AI requests for today. They reset tomorrow — manual editing still works.`);
    }
    if(/suspended/i.test(m))return aiError(403,"suspended","Your account is suspended.");
    return aiError(503,"usage_unavailable","Astro AI usage tracking is unavailable. Manual editing still works.");
  }
  const usageId=(reserve as any)?.usage_id as string|undefined;
  const model=((reserve as any)?.model_id as string)||envModel();
  const finish=async(status:string)=>{
    if(usageId)await sb.rpc("ai_finish_request",{p_usage_id:usageId,p_status:status}).then(()=>{},()=>{});
  };

  try{
    const raw=await generateJson(opts.buildPrompt(input),model);
    const result=opts.parse(raw);
    await finish("success");
    return NextResponse.json({result,model,remaining:(reserve as any)?.remaining??null});
  }catch(err){
    const failure=mapGeminiError(err);
    await finish(failure.code==="quota"?"rate_limited":"failed");
    return aiError(failure.status,failure.code,failure.message);
  }
}
