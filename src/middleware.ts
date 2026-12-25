import {NextResponse,type NextRequest} from "next/server";
import {createServerClient} from "@supabase/ssr";
export async function middleware(req:NextRequest){
 const res=NextResponse.next({request:req});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key)return res; // demo mode: client guard handles routing, labelled in UI
 const sb=createServerClient(url,key,{cookies:{getAll:()=>req.cookies.getAll(),setAll:(cs:any[])=>cs.forEach(c=>res.cookies.set(c.name,c.value,c.options))}});
 const {data:{user}}=await sb.auth.getUser();
 if(!user&&(req.nextUrl.pathname.startsWith("/dashboard")||req.nextUrl.pathname.startsWith("/admin")||req.nextUrl.pathname.startsWith("/onboarding"))){
   const to=req.nextUrl.clone();to.pathname="/login";to.searchParams.set("next",req.nextUrl.pathname);return NextResponse.redirect(to);
 }
 return res;
}
export const config={matcher:["/dashboard/:path*","/admin/:path*","/onboarding"]};
