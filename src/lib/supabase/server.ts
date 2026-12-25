import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
export const supabaseConfigured=!!(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export async function serverClient(){if(!supabaseConfigured)return null;const store=await cookies();return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>store.getAll(),setAll:(cs:any[])=>{try{cs.forEach(c=>store.set(c.name,c.value,c.options))}catch{}}}})}
