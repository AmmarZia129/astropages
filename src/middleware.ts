import {NextResponse,type NextRequest} from "next/server";
import {createServerClient} from "@supabase/ssr";
/* Server-side gates:
   - /dashboard, /admin, /onboarding require a session (else /login).
   - Maintenance mode (platform_settings) blocks everyone except admins
     and the /login + /admin + /maintenance routes themselves.
   Demo mode (no Supabase keys): client guards handle routing, labelled in UI. */
export async function middleware(req:NextRequest){
 const res=NextResponse.next({request:req});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key)return res;
 const sb=createServerClient(url,key,{cookies:{getAll:()=>req.cookies.getAll(),setAll:(cs:any[])=>cs.forEach(c=>res.cookies.set(c.name,c.value,c.options))}});
 const path=req.nextUrl.pathname;
 const {data:{user}}=await sb.auth.getUser();
 if(!user&&(path.startsWith("/dashboard")||path.startsWith("/admin")||path.startsWith("/onboarding"))){
   const to=req.nextUrl.clone();to.pathname="/login";to.searchParams.set("next",path);
   return NextResponse.redirect(to);
 }
 const exempt=path.startsWith("/admin")||path.startsWith("/login")||path.startsWith("/maintenance")||path.startsWith("/api");
 if(!exempt){
   try{
     const {data}=await sb.from("platform_settings").select("value").eq("key","platform").maybeSingle();
     if(data?.value?.maintenance_mode){
       let isAdmin=false;
       if(user){
         const {data:prof}=await sb.from("profiles").select("role").eq("id",user.id).maybeSingle();
         isAdmin=prof?.role==="admin";
       }
       if(!isAdmin){
         const to=req.nextUrl.clone();to.pathname="/maintenance";to.search="";
         return NextResponse.rewrite(to);
       }
     }
   }catch{/* settings unavailable (pre-migration): never block the site */}
 }
 return res;
}
export const config={matcher:["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"]};
